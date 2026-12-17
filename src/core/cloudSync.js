const path = require('path');
const fs = require('fs');
const config = require('../config/env');
const dbModule = require('./database');

const DB_SNAPSHOT_OBJECT = 'db_snapshot.json';

const MIME_MAP = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/mp4',
  '.ogg': 'video/ogg',
  '.json': 'application/json'
};

const status = {
  enabled: false,
  connected: false,
  mode: 'local',
  mediaBucket: config.supabase.mediaBucket,
  dbBucket: config.supabase.dbBucket,
  lastSyncAt: null,
  lastError: null,
  restoredRows: 0
};

let _dirty = false;
let _debounceTimer = null;
let _inflight = null;
let _rerunNeeded = false;
let _suppressListener = false;

function isConfigured() {
  return Boolean(config.supabase.url && config.supabase.serviceRoleKey);
}

function getHeaders(extra = {}) {
  return {
    apikey: config.supabase.serviceRoleKey,
    Authorization: `Bearer ${config.supabase.serviceRoleKey}`,
    ...extra
  };
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function ensureSingleBucket(name, isPublic, fileSizeLimit) {
  const endpoint = `${config.supabase.url}/storage/v1/bucket`;
  const payload = { id: name, name, public: Boolean(isPublic) };
  if (fileSizeLimit) payload.file_size_limit = fileSizeLimit;

  const res = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: getHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload)
  });

  if (res.ok || res.status === 409) return true;
  const txt = await res.text().catch(() => '');
  if (/already exists|duplicate/i.test(txt)) return true;
  throw new Error(`Supabase bucket "${name}" error (${res.status}): ${txt.slice(0, 180)}`);
}

async function ensureBuckets() {
  await ensureSingleBucket(config.supabase.mediaBucket, true, 52428800);
  await ensureSingleBucket(config.supabase.dbBucket, false, 52428800);
}

function getAllUserTables() {
  return dbModule
    .all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name ASC`)
    .map((r) => r.name);
}

function dumpSnapshot() {
  const tables = {};
  let totalRows = 0;
  for (const tbl of getAllUserTables()) {
    const rows = dbModule.all(`SELECT * FROM "${tbl}"`);
    tables[tbl] = rows;
    totalRows += rows.length;
  }
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    totalRows,
    tables
  };
}

function restoreSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object' || !snapshot.tables || typeof snapshot.tables !== 'object') {
    return 0;
  }
  const existingTables = new Set(getAllUserTables());
  let restoredCount = 0;

  _suppressListener = true;
  try {
    dbModule.db.exec('PRAGMA foreign_keys = OFF;');
    dbModule.db.exec('BEGIN IMMEDIATE;');
    try {
      for (const [tbl, rows] of Object.entries(snapshot.tables)) {
        if (!existingTables.has(tbl) || !Array.isArray(rows)) continue;
        const validCols = dbModule.all(`PRAGMA table_info("${tbl}")`).map((c) => c.name);
        const validColSet = new Set(validCols);

        // Keep newly added default settings keys if an older snapshot didn't have them
        if (tbl !== 'settings') {
          dbModule.db.exec(`DELETE FROM "${tbl}"`);
        }

        for (const row of rows) {
          if (!row || typeof row !== 'object') continue;
          const cols = Object.keys(row).filter((k) => validColSet.has(k));
          if (cols.length === 0) continue;
          const placeholders = cols.map(() => '?').join(', ');
          const quotedCols = cols.map((c) => `"${c}"`).join(', ');
          const verb = tbl === 'settings' ? 'INSERT OR REPLACE' : 'INSERT';
          const stmt = dbModule.db.prepare(`${verb} INTO "${tbl}" (${quotedCols}) VALUES (${placeholders})`);
          stmt.run(...cols.map((c) => row[c] === undefined ? null : row[c]));
          restoredCount++;
        }
      }
      dbModule.db.exec('COMMIT;');
    } catch (err) {
      try { dbModule.db.exec('ROLLBACK;'); } catch (_) {}
      throw err;
    }
  } finally {
    try { dbModule.db.exec('PRAGMA foreign_keys = ON;'); } catch (_) {}
    _suppressListener = false;
  }
  return restoredCount;
}

async function uploadSnapshotToCloud() {
  const snapshot = dumpSnapshot();
  const endpoint = `${config.supabase.url}/storage/v1/object/${encodeURIComponent(config.supabase.dbBucket)}/${DB_SNAPSHOT_OBJECT}`;
  const res = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: getHeaders({
        'Content-Type': 'application/json',
        'x-upsert': 'true',
        'cache-control': 'no-store'
      }),
      body: JSON.stringify(snapshot)
    },
    20000
  );
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Không thể lưu DB lên Supabase (${res.status}): ${txt.slice(0, 180)}`);
  }
  status.connected = true;
  status.lastSyncAt = snapshot.updatedAt;
  status.lastError = null;
  return snapshot;
}

async function runSyncLoop() {
  if (!isConfigured()) return;
  if (_inflight) {
    _rerunNeeded = true;
    return _inflight;
  }

  _inflight = (async () => {
    do {
      _rerunNeeded = false;
      _dirty = false;
      try {
        await uploadSnapshotToCloud();
      } catch (err) {
        status.lastError = err.message;
        console.error('[cloudSync] Sync failed:', err.message);
      }
    } while (_rerunNeeded || _dirty);
  })().finally(() => {
    _inflight = null;
  });

  return _inflight;
}

function scheduleSync(delayMs = 250) {
  if (_suppressListener || !isConfigured()) return;
  _dirty = true;
  clearTimeout(_debounceTimer);
  _debounceTimer = setTimeout(() => {
    runSyncLoop().catch(() => {});
  }, delayMs);
}

async function flushNow(timeoutMs = 3500) {
  if (!isConfigured()) return false;
  clearTimeout(_debounceTimer);
  if (!_dirty && !_inflight) return true;
  try {
    await Promise.race([
      runSyncLoop(),
      new Promise((resolve) => setTimeout(resolve, timeoutMs))
    ]);
    return !status.lastError;
  } catch (_) {
    return false;
  }
}

async function initAndRestore() {
  if (!isConfigured()) {
    status.enabled = false;
    status.connected = false;
    status.mode = 'local';
    return { ...status };
  }

  status.enabled = true;
  status.mode = 'supabase';

  try {
    await ensureBuckets();
    const downloadUrl = `${config.supabase.url}/storage/v1/object/authenticated/${encodeURIComponent(config.supabase.dbBucket)}/${DB_SNAPSHOT_OBJECT}?t=${Date.now()}`;
    const res = await fetchWithTimeout(downloadUrl, {
      method: 'GET',
      headers: getHeaders({ 'cache-control': 'no-store' })
    }, 20000);

    if (res.ok) {
      const snapshot = await res.json();
      const restored = restoreSnapshot(snapshot);
      const normalizedRows = typeof dbModule.normalizeAdministrativeUnitsInDb === 'function'
        ? dbModule.normalizeAdministrativeUnitsInDb()
        : 0;
      if (normalizedRows > 0) {
        try { await uploadSnapshotToCloud(); } catch (_) {}
      }
      status.connected = true;
      status.restoredRows = restored;
      status.lastSyncAt = snapshot.updatedAt || new Date().toISOString();
      status.lastError = null;
      console.log(`[cloudSync] Restored ${restored} rows from Supabase Cloud (${status.lastSyncAt})`);
    } else if (res.status === 400 || res.status === 404) {
      // First deployment with Supabase enabled: seed Supabase with current database
      await uploadSnapshotToCloud();
      console.log('[cloudSync] Initialized fresh Supabase Cloud database snapshot.');
    } else {
      const txt = await res.text().catch(() => '');
      throw new Error(`Supabase restore HTTP ${res.status}: ${txt.slice(0, 180)}`);
    }
  } catch (err) {
    status.connected = false;
    status.lastError = err.message;
    console.error('[cloudSync] Init error (falling back to local SQLite):', err.message);
  }

  dbModule.setWriteListener(() => scheduleSync(250));
  return { ...status };
}

async function uploadMediaFile(file) {
  if (!file || !file.path) {
    throw new Error('Không tìm thấy tệp tải lên.');
  }
  const filename = file.filename || path.basename(file.path);
  const ext = path.extname(filename).toLowerCase();
  const contentType = file.mimetype || MIME_MAP[ext] || 'application/octet-stream';

  const buffer = fs.readFileSync(file.path);
  const endpoint = `${config.supabase.url}/storage/v1/object/${encodeURIComponent(config.supabase.mediaBucket)}/media/${encodeURIComponent(filename)}`;

  const res = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: getHeaders({
        'Content-Type': contentType,
        'x-upsert': 'true',
        'cache-control': '31536000'
      }),
      body: buffer
    },
    120000
  );

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    if (res.status === 413 || /maximum allowed size|payload too large/i.test(txt)) {
      throw new Error('Tệp vượt quá giới hạn 50MB của gói Supabase Free. Hãy nén nhỏ hơn 50MB hoặc dán link YouTube / Google Drive!');
    }
    throw new Error(`Lỗi đẩy file lên Supabase Storage (${res.status}): ${txt.slice(0, 180)}`);
  }

  // Clean up ephemeral temp file once safely stored in Supabase Cloud
  try {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
  } catch (_) {}

  const publicUrl = `${config.supabase.url}/storage/v1/object/public/${encodeURIComponent(config.supabase.mediaBucket)}/media/${encodeURIComponent(filename)}`;
  return { filename, url: publicUrl };
}

async function listCloudMediaFiles() {
  if (!isConfigured()) return [];
  try {
    const endpoint = `${config.supabase.url}/storage/v1/object/list/${encodeURIComponent(config.supabase.mediaBucket)}`;
    const res = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: getHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        prefix: 'media',
        limit: 200,
        offset: 0,
        sortBy: { column: 'created_at', order: 'desc' }
      })
    }, 10000);
    if (!res.ok) return [];
    const items = await res.json();
    if (!Array.isArray(items)) return [];

    return items
      .filter((it) => it && it.name && !it.name.endsWith('/'))
      .map((it) => {
        const ext = path.extname(it.name).toLowerCase();
        const isVideo = ['.mp4', '.webm', '.mov', '.m4v', '.ogg'].includes(ext);
        const mtime = it.updated_at || it.created_at ? new Date(it.updated_at || it.created_at).getTime() : Date.now();
        return {
          name: it.name,
          url: `${config.supabase.url}/storage/v1/object/public/${encodeURIComponent(config.supabase.mediaBucket)}/media/${encodeURIComponent(it.name)}`,
          size: Number(it.metadata?.size || 0),
          mtime,
          isVideo,
          source: 'supabase'
        };
      });
  } catch (_) {
    return [];
  }
}

async function deleteCloudMediaFile(filename) {
  if (!isConfigured() || !filename) return;
  const endpoint = `${config.supabase.url}/storage/v1/object/${encodeURIComponent(config.supabase.mediaBucket)}`;
  await fetchWithTimeout(endpoint, {
    method: 'DELETE',
    headers: getHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ prefixes: [`media/${filename}`] })
  }, 10000);
}

function getStatus() {
  return {
    ...status,
    enabled: isConfigured(),
    dbPath: dbModule.DB_PATH
  };
}

module.exports = {
  isConfigured,
  getStatus,
  initAndRestore,
  scheduleSync,
  flushNow,
  dumpSnapshot,
  restoreSnapshot,
  uploadMediaFile,
  listCloudMediaFiles,
  deleteCloudMediaFile
};
