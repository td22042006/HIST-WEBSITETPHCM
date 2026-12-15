/**
 * admin.js — Helpers dùng chung cho Admin Portal LECO-LINK (tham khảo Bình Lợi)
 */
'use strict';

window.showAdminToast = function (message, type = 'success') {
  let container = document.getElementById('adminToastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'adminToastContainer';
    container.style.cssText = 'position:fixed;top:24px;right:24px;z-index:99999;display:flex;flex-direction:column;gap:10px;max-width:380px;width:calc(100% - 48px);pointer-events:none;';
    document.body.appendChild(container);
  }

  const isErr = type === 'error';
  const toast = document.createElement('div');
  toast.style.cssText = `
    pointer-events:auto;
    background:${isErr ? 'linear-gradient(135deg,#ef4444,#dc2626)' : 'linear-gradient(135deg,#10b981,#059669)'};
    color:#fff;padding:14px 18px;border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,0.2);
    display:flex;align-items:center;gap:10px;font-size:0.9rem;font-weight:600;
    transform:translateY(-16px) scale(0.96);opacity:0;transition:all 0.3s ease;
  `;
  const icon = isErr ? '<i class="bi bi-exclamation-triangle-fill fs-5"></i>' : '<i class="bi bi-check-circle-fill fs-5"></i>';
  toast.innerHTML = `${icon}<div class="flex-grow-1">${message}</div><button type="button" class="btn-close btn-close-white ms-auto" style="font-size:0.7rem;"></button>`;
  toast.querySelector('.btn-close').onclick = () => toast.remove();
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0) scale(1)';
  });

  setTimeout(() => {
    if (toast.parentNode) {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-16px) scale(0.96)';
      setTimeout(() => toast.remove(), 300);
    }
  }, 3200);
};

let _confirmCb = null;
window.showAdminConfirm = function (message, onConfirm, title = 'Xác nhận thao tác') {
  const titleEl = document.getElementById('adminConfirmTitle');
  const msgEl = document.getElementById('adminConfirmMessage');
  const modalEl = document.getElementById('adminConfirmModal');
  if (!modalEl) {
    if (confirm(message) && typeof onConfirm === 'function') onConfirm();
    return;
  }
  if (titleEl) titleEl.textContent = title;
  if (msgEl) msgEl.textContent = message;
  _confirmCb = onConfirm;
  bootstrap.Modal.getOrCreateInstance(modalEl).show();
};

document.addEventListener('DOMContentLoaded', () => {
  const confirmBtn = document.getElementById('btnAdminConfirmSubmit');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      const modalEl = document.getElementById('adminConfirmModal');
      bootstrap.Modal.getInstance(modalEl)?.hide();
      if (typeof _confirmCb === 'function') {
        const cb = _confirmCb;
        _confirmCb = null;
        cb();
      }
    });
  }
});

// Nén ảnh JPEG phía client giữ nguyên PNG/SVG/WebP trong suốt (tham khảo Bình Lợi)
window.compressImage = function (file, maxWidth = 1600, quality = 0.85) {
  return new Promise((resolve) => {
    const isTransparent = /image\/(png|svg\+xml|webp)/i.test(file.type) || /\.(png|svg|webp)$/i.test(file.name);
    if (!file.type.startsWith('image/') || isTransparent) {
      resolve(file);
      return;
    }
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          if (blob && blob.size < file.size) {
            resolve(new File([blob], file.name, { type: 'image/jpeg', lastModified: Date.now() }));
          } else {
            resolve(file);
          }
        }, 'image/jpeg', quality);
      };
      img.onerror = () => resolve(file);
    };
    reader.onerror = () => resolve(file);
  });
};

window.uploadAdminImage = async function (input, targetInputId, previewImgId, onDone) {
  if (!input.files || !input.files[0]) return;
  const file = await window.compressImage(input.files[0]);
  const formData = new FormData();
  formData.append('image', file);

  const btn = input.previousElementSibling;
  const oldHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Đang tải...';
  }

  try {
    const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Lỗi tải ảnh');

    if (targetInputId) {
      const inputEl = document.getElementById(targetInputId);
      if (inputEl) inputEl.value = data.url;
    }
    if (previewImgId) {
      const prevEl = document.getElementById(previewImgId);
      if (prevEl) prevEl.src = data.url;
    }
    if (typeof onDone === 'function') onDone(data.url);
    window.showAdminToast('Tải ảnh lên thành công! Hãy bấm nút Lưu để áp dụng lên web.', 'success');
  } catch (err) {
    window.showAdminToast(err.message || 'Không thể tải ảnh lên', 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = oldHtml;
    }
    input.value = '';
  }
};

window.uploadAdminFormWithProgress = function (url, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.timeout = 180000; // 3 minutes for large video files

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.min(99, Math.round((ev.loaded / ev.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch (_) {
        if (xhr.status === 413) {
          return reject(new Error('Tệp quá dung lượng cho phép của máy chủ. Hãy nén nhỏ hơn hoặc dán link YouTube / Google Drive!'));
        }
        if (xhr.status >= 500) {
          return reject(new Error(`Máy chủ đang khởi động lại hoặc quá tải (${xhr.status}). Vui lòng thử lại sau 15 giây!`));
        }
        return reject(new Error(`Phản hồi không hợp lệ từ máy chủ (HTTP ${xhr.status}).`));
      }
      if (xhr.status === 401) {
        return reject(new Error('Phiên đăng nhập Admin đã hết hạn. Vui lòng tải lại trang và đăng nhập lại!'));
      }
      if (xhr.status < 200 || xhr.status >= 300 || !data.success) {
        return reject(new Error(data.message || `Tải lên thất bại (HTTP ${xhr.status}).`));
      }
      if (typeof onProgress === 'function') onProgress(100);
      resolve(data);
    };

    xhr.onerror = () => reject(new Error('Mất kết nối mạng khi đang tải tệp lên. Vui lòng kiểm tra mạng hoặc dán link YouTube / Google Drive!'));
    xhr.ontimeout = () => reject(new Error('Tải tệp lên quá lâu (quá 3 phút). Hãy nén video nhẹ hơn hoặc dán link YouTube / Google Drive!'));
    xhr.send(formData);
  });
};

window.uploadAdminVideo = async function (input, targetInputId, onDone) {
  if (!input.files || !input.files[0]) return;
  const formData = new FormData();
  formData.append('video', input.files[0]);

  const btn = input.previousElementSibling;
  const oldHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Đang tải 0%...';
  }

  try {
    const data = await window.uploadAdminFormWithProgress('/api/admin/upload-video', formData, (pct) => {
      if (btn) btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>Đang tải ${pct}%...`;
    });

    if (targetInputId) {
      const inputEl = document.getElementById(targetInputId);
      if (inputEl) inputEl.value = data.url;
    }
    if (typeof onDone === 'function') onDone(data.url);
    window.showAdminToast('Tải video thành công! Bấm Lưu Tất Cả để hiển thị trên Trang chủ.', 'success');
  } catch (err) {
    window.showAdminToast(err.message || 'Không thể tải video lên', 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = oldHtml;
    }
    input.value = '';
  }
};

window.postAdminJson = async function (url, payload) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Thao tác thất bại');
  }
  return data;
};
