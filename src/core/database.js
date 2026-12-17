const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/env');

const ROOT_DIR = path.join(__dirname, '..', '..');
const DB_PATH = config.dbPath
  ? path.resolve(config.dbPath)
  : (config.dataDir
    ? path.join(path.resolve(config.dataDir), 'data_app.sqlite')
    : path.join(ROOT_DIR, 'data_app.sqlite'));
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

let _writeListener = null;
function setWriteListener(fn) {
  _writeListener = typeof fn === 'function' ? fn : null;
}

function notifyWrite() {
  if (_writeListener) {
    try { _writeListener(); } catch (_) {}
  }
}

function run(sql, params = []) {
  const stmt = db.prepare(sql);
  const res = stmt.run(...params);
  notifyWrite();
  return res;
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  return stmt.all(...params);
}

function get(sql, params = []) {
  const stmt = db.prepare(sql);
  return stmt.get(...params);
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key_name TEXT PRIMARY KEY,
      key_value TEXT
    );

    CREATE TABLE IF NOT EXISTS ocop_products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      origin TEXT NOT NULL,
      stars INTEGER DEFAULT 5,
      badge TEXT DEFAULT 'OCOP 5★',
      image TEXT,
      fallback_image TEXT,
      description TEXT,
      highlights_json TEXT DEFAULT '[]',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS localities (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      area TEXT NOT NULL,
      category TEXT DEFAULT 'Di sản & Đô thị',
      duration TEXT DEFAULT '1 ngày',
      highlight_label TEXT DEFAULT '',
      image TEXT,
      fallback_image TEXT,
      description TEXT,
      story TEXT DEFAULT '',
      gallery_json TEXT DEFAULT '[]',
      open_hours TEXT DEFAULT 'Cả ngày',
      cost TEXT DEFAULT 'Miễn phí',
      best_time TEXT DEFAULT 'Sáng sớm / Hoàng hôn',
      checkin_tip TEXT DEFAULT 'Mang trang phục thoải mái, đừng quên mũ và kem chống nắng.',
      google_maps_url TEXT DEFAULT '',
      external_url TEXT DEFAULT '',
      spots_json TEXT DEFAULT '[]',
      lat REAL DEFAULT 10.7769,
      lng REAL DEFAULT 106.7009,
      pin_title TEXT,
      pin_tag TEXT,
      pin_desc TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS news_articles (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'TIN TỨC',
      published_date TEXT DEFAULT '2026-11-17',
      day_badge TEXT DEFAULT '17',
      month_badge TEXT DEFAULT 'TH11',
      image TEXT,
      excerpt TEXT,
      content TEXT,
      is_featured INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT DEFAULT 'Du khách',
      stars INTEGER DEFAULT 5,
      text TEXT NOT NULL,
      avatar TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'admin',
      avatar TEXT DEFAULT '',
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS partners (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      partner_type TEXT DEFAULT 'Đơn vị đồng hành',
      logo TEXT DEFAULT '',
      website TEXT DEFAULT '',
      description TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS city_support_messages (
      id TEXT PRIMARY KEY,
      session_key TEXT NOT NULL,
      visitor_name TEXT DEFAULT 'Du khách',
      visitor_contact TEXT DEFAULT '',
      sender_role TEXT DEFAULT 'visitor',
      message TEXT NOT NULL,
      is_read INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS city_itineraries (
      id TEXT PRIMARY KEY,
      owner_key TEXT NOT NULL,
      owner_name TEXT DEFAULT 'Du khách',
      title TEXT NOT NULL,
      prompt TEXT NOT NULL,
      mode TEXT DEFAULT 'tours-ocop',
      days REAL DEFAULT 1,
      people INTEGER DEFAULT 2,
      budget_target INTEGER DEFAULT 1500000,
      budget_estimated INTEGER DEFAULT 0,
      plan_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function migrateSchema() {
  // Safe migration: add new columns to localities, users & news_articles if they don't exist
  const cols = [
    "ALTER TABLE localities ADD COLUMN story TEXT DEFAULT ''",
    "ALTER TABLE localities ADD COLUMN gallery_json TEXT DEFAULT '[]'",
    "ALTER TABLE localities ADD COLUMN open_hours TEXT DEFAULT 'Cả ngày'",
    "ALTER TABLE localities ADD COLUMN cost TEXT DEFAULT 'Miễn phí'",
    "ALTER TABLE localities ADD COLUMN best_time TEXT DEFAULT 'Sáng sớm / Hoàng hôn'",
    "ALTER TABLE localities ADD COLUMN checkin_tip TEXT DEFAULT 'Mang trang phục thoải mái, đừng quên mũ và kem chống nắng.'",
    "ALTER TABLE localities ADD COLUMN google_maps_url TEXT DEFAULT ''",
    "ALTER TABLE localities ADD COLUMN external_url TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN locality_id TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN merchant_status TEXT DEFAULT 'none'",
    "ALTER TABLE users ADD COLUMN shop_name TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN shop_phone TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN shop_category TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN shop_desc TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN merchant_note TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN phone TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN dob TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN id_card TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN shop_address TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN business_license_image TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN shop_photos_json TEXT DEFAULT '[]'",
    "ALTER TABLE users ADD COLUMN merchant_feedback TEXT DEFAULT ''",
    "ALTER TABLE news_articles ADD COLUMN locality_id TEXT DEFAULT ''",
    "ALTER TABLE news_articles ADD COLUMN spot_slug TEXT DEFAULT ''"
  ];
  for (const sql of cols) {
    try { db.exec(sql); } catch (e) { /* column already exists - safe to ignore */ }
  }

  // Populate rich story content for existing localities (only if story is empty)
  const localityRichData = [
    {
      id: 'quan-1',
      story: `Phường Bến Thành là trái tim đập nhịp sống của Thành phố Hồ Chí Minh - nơi lịch sử 300 năm Sài Gòn kết tinh vào từng con phố, mái ngói và góc vỉa hè.

Bước chân xuống Phố đi bộ Nguyễn Huệ vào buổi chiều tà, bạn sẽ cảm nhận làn gió sông Sài Gòn mang theo hơi thở của một thành phố không bao giờ ngủ. Dinh Độc Lập hiện ra uy nghiêm giữa vòm cây xanh mát, lưu giữ ký ức về những tháng ngày lịch sử trọng đại nhất của dân tộc.

Chợ Bến Thành - biểu tượng 100 năm tuổi - vẫn rộn ràng tiếng mặc cả, hương thơm đặc sản và sắc màu hàng thủ công từ khắp vùng đất phương Nam. Nhà thờ Đức Bà và Bưu điện Thành phố là hai kiệt tác kiến trúc Pháp vẫn đứng vững sau bao biến cố, nhắc nhở về giao thoa văn hóa độc đáo của vùng đất này.

Về đêm, khu trung tâm bừng sáng như một bức tranh sống động: âm nhạc đường phố, ẩm thực đêm, ánh đèn neon và tiếng cười của du khách bốn phương hòa quyện thành bản nhạc đô thị riêng có của TP.HCM.`,
      open_hours: '24/7 - Phố đi bộ: 19:00-23:00 T6-CN',
      cost: 'Miễn phí tham quan phố đi bộ\nDinh Độc Lập: 40.000đ/người',
      best_time: 'Chiều tà (17:00-19:00) & Đêm (20:00-22:00)',
      checkin_tip: 'Đi bộ từ Nhà thờ Đức Bà → Bưu điện → Phố Nguyễn Huệ → Bến Bạch Đằng để có hành trình đẹp nhất. Thuê xe đạp điện nếu muốn khám phá nhiều điểm hơn.',
      google_maps_url: 'https://www.google.com/maps/dir/?api=1&destination=10.7769,106.7009',
      gallery_json: JSON.stringify([
        'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=900&q=80',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=600',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Ch%E1%BB%A3_B%E1%BA%BFn_Th%C3%A0nh,_2015.jpg?width=600'
      ])
    },
    {
      id: 'can-gio',
      story: `Cần Giờ - Lá phổi xanh kỳ diệu phía Đông Nam Thành phố Hồ Chí Minh - là nơi thiên nhiên hoang sơ và lịch sử hào hùng giao thoa một cách kỳ diệu.

Rừng ngập mặn Cần Giờ được UNESCO công nhận là Khu Dự trữ Sinh quyển Thế giới vào năm 2000, với diện tích hơn 75.000 ha, là hệ sinh thái rừng ngập mặn được phục hồi thành công nhất thế giới sau chiến tranh. Hành trình xuồng gỗ len lỏi qua những kênh rạch phủ bóng đước sẽ đưa bạn vào thế giới của chim chóc, khỉ, cá sấu và vô số loài sinh vật biển.

Đảo Khỉ - điểm đến không thể bỏ qua - là nơi sinh sống của hàng ngàn con khỉ hoang dã, mang đến trải nghiệm giao tiếp với thiên nhiên thú vị bậc nhất vùng đất Nam Bộ.

Chiến khu Rừng Sác huyền thoại nhắc nhớ về những người lính đặc công gan dạ từng chiến đấu giữa đầm lầy, bảo vệ từng mét rừng thiêng liêng. Hải sản Cần Giờ - tôm, cua, ghẹ, nghêu - tươi ngon đến mức chỉ cần hấp sơ với gừng sả đã thành món ngon khó quên.`,
      open_hours: '7:00-17:30 hàng ngày (khu du lịch)',
      cost: 'Vé Đảo Khỉ: 120.000đ/người\nVám Sát: 80.000đ/người\nHải sản: 200.000-500.000đ/người',
      best_time: 'Tháng 11 - tháng 4 (mùa khô, nước trong)',
      checkin_tip: 'Đặt xe sớm từ TP.HCM (phà Bình Khánh khởi hành từ 5:00). Mang thuốc chống muỗi, áo dài tay và giày kín khi vào rừng. Thưởng thức cơm hải sản tại chợ Hàng Dương để tiết kiệm chi phí.',
      google_maps_url: 'https://www.google.com/maps/dir/?api=1&destination=10.4114,106.9547',
      gallery_json: JSON.stringify([
        '/images/destinations/can-gio.jpg',
        'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Honey_from_jar.jpg?width=400'
      ])
    },
    {
      id: 'cu-chi',
      story: `Củ Chi - vùng Đất Thép Thành Đồng - là nơi ý chí kiên cường của con người Việt Nam được khắc ghi sâu đậm nhất trong lòng đất.

Hệ thống địa đạo Củ Chi dài hơn 250 km nằm sâu trong lòng đất như một thành phố thu nhỏ: có phòng họp, bệnh xá, bếp Hoàng Cầm, kho vũ khí và hàng nghìn ô chiến đấu. Chỉ cần bước xuống những đường hầm chật hẹp này, bạn sẽ hiểu được ý chí phi thường của những người dân Củ Chi năm xưa.

Rời khỏi không gian lịch sử, Củ Chi ngày nay còn là vựa nông sản xanh của thành phố. Làng nghề bánh tráng Phú Hòa Đông - nơi nghề tráng bánh đã tồn tại hơn 100 năm - vẫn giữ cách thức thủ công truyền thống: bột gạo, nước và bàn tay khéo léo của người thợ. Mỗi chiếc bánh tráng mỏng như tờ giấy, dẻo và thơm hương gạo mới, là sản phẩm OCOP 5 sao đặc trưng của vùng đất này.

Các nông trại sinh thái Củ Chi mở cửa đón khách tham quan mô hình canh tác VietGAP, trải nghiệm hái rau sạch và học cách làm nông nghiệp công nghệ cao.`,
      open_hours: '7:30-17:00 hàng ngày',
      cost: 'Vé địa đạo: 90.000-110.000đ/người\nLàng nghề: Miễn phí tham quan',
      best_time: 'Sáng sớm (7:30-10:00) để tránh nắng',
      checkin_tip: 'Mặc quần áo tối màu, gọn nhẹ khi vào địa đạo. Kết hợp thăm làng bánh tráng buổi sáng sớm để xem thợ tráng bánh. Đừng quên mua bánh tráng Củ Chi làm quà - ngon và rẻ hơn nhiều so với trong thành phố.',
      google_maps_url: 'https://www.google.com/maps/dir/?api=1&destination=11.1424,106.4626',
      gallery_json: JSON.stringify([
        'https://commons.wikimedia.org/wiki/Special:FilePath/Cu_Chi_Tunnel_Entry_(1).jpg?width=700',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Vietnamese_%22banh_trang_tron%22.JPG?width=500',
        'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=500&q=80'
      ])
    },
    {
      id: 'quan-4',
      story: `Phường Khánh Hội - mảnh đất giàu bản sắc bên bờ sông Sài Gòn - lưu giữ trong mình hai linh hồn đối lập nhưng bổ sung cho nhau: lịch sử thiêng liêng và ẩm thực bình dân phong phú bậc nhất Thành phố.

Bến Nhà Rồng - nơi ngày 5 tháng 6 năm 1911, người thanh niên Nguyễn Tất Thành bắt đầu hành trình 30 năm tìm đường cứu nước - nay là Bảo tàng Hồ Chí Minh Chi nhánh TP.HCM. Đứng bên mạn thuyền cũ nhìn ra dòng sông Sài Gòn lộng gió, cảm giác kính phục và tự hào dân tộc dâng lên mãnh liệt.

Rời Bến Nhà Rồng, chỉ cần bước vài bước là lạc vào thế giới ẩm thực đường phố của Phố Vĩnh Khánh - "thiên đường hải sản nướng" về đêm, nơi mực, nghêu, ghẹ, ốc hương được nướng trực tiếp trên than hồng, tỏa hương thơm khắp phố. Hàng chục quán nhậu vỉa hè chen chúc, bia sủi bọt, tiếng cười rôm rả - đây là Sài Gòn chân thực và đáng yêu nhất.

Cầu Mống - cây cầu sắt Pháp hơn 100 năm tuổi - giờ là điểm check-in lãng mạn bậc nhất ven sông, đặc biệt vào buổi hoàng hôn khi ánh đèn vàng phản chiếu trên mặt nước.`,
      open_hours: 'Bảo tàng: 7:30-11:30, 13:30-17:00 (Thứ 2 nghỉ)\nPhố ẩm thực: 17:00-24:00',
      cost: 'Bảo tàng: Miễn phí\nĂn uống: 100.000-300.000đ/người',
      best_time: 'Chiều tối (17:00-21:00) cho ẩm thực & sông',
      checkin_tip: 'Đi Grab hoặc xe buýt sông từ Bến Bạch Đằng sang Bến Nhà Rồng (10 phút, 15.000đ). Bắt đầu bằng Bảo tàng buổi chiều, rồi đi bộ qua Cầu Mống, kết thúc bằng bữa tối hải sản nướng Vĩnh Khánh.',
      google_maps_url: 'https://www.google.com/maps/dir/?api=1&destination=10.7682,106.7068',
      gallery_json: JSON.stringify([
        '/images/destinations/ben-nha-rong.jpg',
        'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=600&q=80',
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80'
      ])
    },
    {
      id: 'binh-chanh',
      story: `Xã Bình Lợi - vùng sinh thái xanh mướt phía Tây Thành phố Hồ Chí Minh - là nơi nhịp sống chậm rãi, thiên nhiên bình yên và truyền thống làng nghề vẫn còn hiện diện giữa vùng đô thị hoá nhanh chóng.

Làng Mai Vàng Bình Lợi nổi tiếng khắp Nam Bộ với những vườn mai cổ thụ hàng chục năm tuổi, cành nhánh uốn lượn nghệ thuật, nụ hoa vàng rực rỡ mỗi dịp Tết đến xuân về. Nghề trồng mai ở đây không chỉ là mưu sinh - đó là nghệ thuật, là tình yêu được trao truyền qua nhiều thế hệ.

Chùa Thanh Tâm ẩn mình trong cây xanh, là chốn bình yên để tĩnh tâm và chiêm ngưỡng kiến trúc Phật giáo truyền thống Nam Bộ. Công viên văn hóa Láng Le - Bàu Cò là điểm sinh thái nước ngọt với hàng chục loài chim quý, lý tưởng cho những ai yêu thiên nhiên và nhiếp ảnh.

Trải nghiệm đặc biệt nhất tại Xã Bình Lợi là các workshop trồng mai, làm đèn lồng và nấu ăn theo công thức gia truyền - những hoạt động du lịch cộng đồng được dàn dựng bởi chính những người dân bản địa, giúp du khách thực sự "chạm" vào văn hóa địa phương.`,
      open_hours: 'Làng mai: 6:00-18:00\nChùa Thanh Tâm: 6:00-17:00\nCông viên Láng Le: 6:00-18:00',
      cost: 'Vào cửa: Miễn phí - 30.000đ\nWorkshop: 150.000-300.000đ/người',
      best_time: 'Tháng 11 - tháng 2 (mùa mai nở)\nSáng sớm để ngắm chim tại Láng Le',
      checkin_tip: 'Thuê xe máy hoặc xe đạp điện để khám phá các vườn mai rải rác. Đặt trước workshop nếu muốn trải nghiệm làm vườn mai cùng nghệ nhân. Mang theo áo mưa vì vùng này hay có mưa chiều.',
      google_maps_url: 'https://www.google.com/maps/dir/?api=1&destination=10.7536,106.5055',
      gallery_json: JSON.stringify([
        'https://commons.wikimedia.org/wiki/Special:FilePath/Hoa_mai.jpg?width=700',
        'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=600&q=80',
        'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=600&q=80'
      ])
    },
    {
      id: 'thu-duc',
      story: `Phường Thủ Đức - không gian đô thị sáng tạo phía Đông Thành phố Hồ Chí Minh - là nơi tương lai được kiến tạo ngay trong hiện tại, nơi văn hóa truyền thống và sáng tạo đương đại song hành độc đáo.

Bờ sông Sài Gòn đoạn Thủ Thiêm đang trở thành không gian công cộng đẹp nhất thành phố: công viên dải ven sông với view trực tiếp ra khu đô thị Thủ Thiêm lung linh ánh đèn về đêm, cầu Ba Son và cầu Thủ Thiêm 2 thanh thoát bắc qua dòng sông - tất cả tạo nên bức tranh đô thị hiện đại tráng lệ.

Bảo tàng Áo Dài - bảo tàng tư nhân đầu tiên về áo dài Việt Nam - là điểm đến không thể bỏ qua cho bất kỳ ai muốn hiểu hành trình tiến hóa của trang phục truyền thống qua hàng trăm năm lịch sử. Bộ sưu tập hàng nghìn chiếc áo dài từ thời Chúa Nguyễn đến hiện đại được trưng bày trong không gian vườn nhiệt đới thơ mộng.

Khu du lịch Suối Tiên - thiên đường giải trí lớn nhất Nam Bộ - kết hợp công viên nước, vườn thú, khu vực văn hóa tín ngưỡng và ẩm thực trong một không gian rộng hàng trăm hecta, lý tưởng cho gia đình có trẻ nhỏ.`,
      open_hours: 'Bảo tàng Áo Dài: 8:00-17:00 (T2 nghỉ)\nSuối Tiên: 8:00-17:30\nCông viên ven sông: Cả ngày',
      cost: 'Bảo tàng Áo Dài: 100.000đ/người\nSuối Tiên: 320.000-360.000đ/người\nCông viên ven sông: Miễn phí',
      best_time: 'Chiều mát (15:00-18:00) dạo bờ sông\nCuối tuần cho Suối Tiên',
      checkin_tip: 'Kết hợp Bảo tàng Áo Dài buổi sáng với dạo bờ sông Thủ Thiêm buổi chiều tối để có trải nghiệm trọn vẹn. Metro Bến Thành-Suối Tiên đã hoạt động - đây là cách di chuyển tiện nhất và thú vị nhất.',
      google_maps_url: 'https://www.google.com/maps/dir/?api=1&destination=10.8494,106.7537',
      gallery_json: JSON.stringify([
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=600&q=80',
        '/images/hero/hcmc-skyline.jpg'
      ])
    }
  ];

  const updateStmt = db.prepare(`
    UPDATE localities SET
      story = ?, gallery_json = ?, open_hours = ?, cost = ?,
      best_time = ?, checkin_tip = ?, google_maps_url = ?
    WHERE id = ? AND (story IS NULL OR story = '')
  `);
  for (const d of localityRichData) {
    try {
      updateStmt.run(d.story, d.gallery_json, d.open_hours, d.cost, d.best_time, d.checkin_tip, d.google_maps_url, d.id);
    } catch (e) { /* ignore */ }
  }

  // Ensure Bình Lợi / Bình Chánh links directly to dulichbinhloi.com by default
  try {
    db.prepare(`UPDATE localities SET external_url = 'https://dulichbinhloi.com' WHERE id = 'binh-chanh' AND (external_url IS NULL OR external_url = '')`).run();
  } catch (e) { /* ignore */ }

  // Backfill news article locality links for direct navigation (Feedback 5)
  const newsLocLinks = [
    { id: 'he-sinh-thai-du-lich-leco-link', locality_id: 'quan-1', spot_slug: '' },
    { id: 'nha-tho-tan-dinh-sac-hong', locality_id: 'quan-1', spot_slug: 'nha-tho-duc-ba' },
    { id: 'bao-tang-my-thuat-tphcm', locality_id: 'quan-1', spot_slug: 'dinh-doc-lap' },
    { id: 'ocop-binh-loi-can-gio', locality_id: 'can-gio', spot_slug: 'rung-ngap-man' }
  ];
  for (const nl of newsLocLinks) {
    try {
      db.prepare(`UPDATE news_articles SET locality_id = ?, spot_slug = ? WHERE id = ? AND (locality_id IS NULL OR locality_id = '')`).run(nl.locality_id, nl.spot_slug, nl.id);
    } catch (e) { /* ignore */ }
  }

  // Upgrade empty or old default SVG brand_logo to official LECO-LINK PNG wordmark (Feedback 8)
  try {
    db.prepare(`UPDATE settings SET key_value = '/images/leco-link-logo.png' WHERE key_name = 'brand_logo' AND (key_value IS NULL OR key_value = '' OR key_value = '/images/leco-link-logo.svg')`).run();
    db.prepare(`UPDATE settings SET key_value = 'https://facebook.com/lecolink.hcmc' WHERE key_name = 'social_facebook' AND (key_value IS NULL OR key_value = '')`).run();
    db.prepare(`UPDATE settings SET key_value = 'https://instagram.com/lecolink.hcmc' WHERE key_name = 'social_instagram' AND (key_value IS NULL OR key_value = '')`).run();
    db.prepare(`UPDATE settings SET key_value = 'https://youtube.com/@lecolinkhcmc' WHERE key_name = 'social_youtube' AND (key_value IS NULL OR key_value = '')`).run();
  } catch (e) { /* ignore */ }
}

function seedDefaults() {
  // 1. Default Settings
  const defaultSettings = {
    brand_name: 'LECO-LINK',
    brand_subtext: 'Local Ecosystem Link',
    brand_logo: '/images/leco-link-logo.png',
    google_site_verification: '',
    hero_title_line1: 'LECO-LINK:',
    hero_title_highlight: 'LOCAL ECOSYSTEM LINK',
    hero_title_line1_en: 'LECO-LINK:',
    hero_title_highlight_en: 'LOCAL ECOSYSTEM LINK',
    hero_desc: 'Điểm đến năng động bậc nhất Việt Nam - nơi giao thoa di sản 300 năm, văn hóa sông nước, sinh thái rừng biển và tinh hoa sản phẩm OCOP địa phương.',
    hero_desc_en: 'Vietnam’s most vibrant metropolis - blending 300 years of heritage, riverfront culture, mangrove eco-reserves, and authentic local OCOP crafts.',
    hero_bg_image: '',
    hero_bg_opacity: '0.18',
    hero_bg_blur: '3',
    hero_video_url: '',
    hero_video_poster: '/images/destinations/can-gio.jpg',
    page_bg_image: '',
    page_bg_opacity: '0.10',
    page_bg_blur: '4',
    hero_metric_1_num: '168',
    hero_metric_1_label: 'Phường, Xã & Đặc Khu',
    hero_metric_2_num: '120+',
    hero_metric_2_label: 'Sản phẩm OCOP 4-5★',
    hero_metric_3_num: '500+',
    hero_metric_3_label: 'Điểm văn hóa - sinh thái',
    search_placeholder: 'Tìm Phường Bến Thành, Xã Cần Giờ, Xã Củ Chi, mật ong OCOP...',
    bento_dest_desc: 'Kết nối 168 phường, xã và đặc khu - kiểm duyệt chính thống cùng địa phương, làng nghề và HTX.',
    cat_loc_sub: '168 Phường, Xã & Đặc Khu',
    eco_desc: 'Khám phá theo nhịp điệu riêng của bạn - quét QR Check-in tích điểm Hộ chiếu Du khách, mua sắm đặc sản trực tiếp từ HTX & hộ kinh doanh chuẩn OCOP tại 168 phường, xã và đặc khu.',
    map_heading_prefix: 'Kết Nối',
    map_heading_highlight: '168 Phường, Xã & Đặc Khu',
    info_item1_title: 'Giới Thiệu Hệ Sinh Thái LECO-LINK',
    info_item1_desc: 'Nền tảng thông tin trực quan tổng hợp di sản, lễ hội, ẩm thực và bản đồ hành trình du lịch Thành phố Hồ Chí Minh theo mô hình chuẩn hóa địa phương.',
    info_item2_title: 'Kết Nối Sản Phẩm OCOP 4-5 Sao',
    info_item2_desc: 'Quảng bá trực tiếp đặc sản Xã Cần Giờ, Xã Củ Chi, Xã Bình Lợi và các làng nghề truyền thống giúp du khách tìm hiểu nguồn gốc và trải nghiệm bản địa.',
    info_item3_title: 'Bản Đồ & Hành Trình 168 Phường, Xã & Đặc Khu',
    info_item3_desc: 'Trải nghiệm trọn vẹn từ trung tâm đô thị hiện đại đến vùng sinh thái, biển đảo qua bản đồ số thực tế phân vùng từng phường, xã, đặc khu.',
    mosaic_1_image: '/images/hero/hcmc-skyline.jpg',
    mosaic_1_caption: 'TP. Hồ Chí Minh',
    mosaic_2_image: '/images/destinations/ben-nha-rong.jpg',
    mosaic_2_caption: 'Bến Nhà Rồng',
    mosaic_3_image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=600',
    mosaic_3_caption: 'Dinh Độc Lập',
    mosaic_4_image: '/images/destinations/can-gio.jpg',
    mosaic_4_caption: 'Rừng Cần Giờ',
    bento_video_url: '/videos/leco-link-bento.mp4',
    bento_video_poster: '/images/destinations/can-gio.jpg',
    city_photo_image: '/images/hero/hcmc-skyline.jpg',
    city_photo_caption: 'Toàn cảnh TP. Hồ Chí Minh & Sông Sài Gòn',
    city_photo_badge: '300+ năm lịch sử',
    news_eyebrow: 'TIN TỨC',
    news_title: 'Nhịp sống & Trải nghiệm',
    news_subtitle: 'Khám phá Thành phố qua những góc nhìn bản địa, cẩm nang thực tế và câu chuyện du lịch sống động từng khoảnh khắc.',
    reviews_cover_image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ch%E1%BB%A3_B%E1%BA%BFn_Th%C3%A0nh,_2015.jpg?width=600',
    reviews_rating_score: '4.9 / 5',
    reviews_rating_count: '1,250+ đánh giá',
    footer_brand: 'LECO-LINK: LOCAL ECOSYSTEM LINK',
    footer_copyright: '© 2026 LECO-LINK TP.HCM - Hệ sinh thái Du lịch & OCOP Địa phương',
    about_title: 'Về Hệ Sinh Thái LECO-LINK TP.HCM',
    about_short: 'LECO-LINK (Local Ecosystem Link) là nền tảng số kết nối du lịch bản địa, sản phẩm OCOP 4-5 sao, hợp tác xã và hộ kinh doanh tại 168 phường, xã và đặc khu TP.HCM.',
    about_content: 'LECO-LINK được xây dựng với sứ mệnh số hóa và lan tỏa giá trị văn hóa, di sản, sinh thái cùng các sản phẩm OCOP đặc trưng của Thành phố Hồ Chí Minh.\n\nThông qua mô hình liên kết đa tầng giữa Cổng Thành phố, các trang địa phương chuyên biệt và mạng lưới Hợp tác xã (HTX), Doanh nghiệp vừa & nhỏ (SMEs), Hộ kinh doanh (HKD), LECO-LINK giúp du khách dễ dàng khám phá hành trình chuẩn bản địa, đặt mua đặc sản chính gốc và kết nối trực tiếp với cộng đồng địa phương.',
    contact_hotline: '1900 6868',
    contact_email: 'hotro@lecolink.vn',
    contact_address: '140 Nguyễn Đình Chiểu, Phường Xuân Hòa, TP. Hồ Chí Minh',
    contact_hours: 'Hỗ trợ trực tuyến 24/7 • Văn phòng: 08:00 - 17:30 (T2-T7)',
    social_facebook: 'https://facebook.com/lecolink.hcmc',
    social_instagram: 'https://instagram.com/lecolink.hcmc',
    social_youtube: 'https://youtube.com/@lecolinkhcmc',
    social_zalo: 'https://zalo.me/19006868'
  };

  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key_name, key_value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }
  // Ensure default Bento showcase video is wired if key was left empty
  run(`UPDATE settings SET key_value = '/videos/leco-link-bento.mp4' WHERE key_name = 'bento_video_url' AND (key_value IS NULL OR TRIM(key_value) = '')`);

  // 2. Default Admin User
  const existingUsers = get('SELECT COUNT(*) as total FROM users');
  if (!existingUsers || existingUsers.total === 0) {
    const hashed = bcrypt.hashSync(config.defaultAdmin.password, 10);
    run(
      `INSERT INTO users (id, full_name, email, password, role, is_active) VALUES (?, ?, ?, ?, 'admin', 1)`,
      [uuidv4(), config.defaultAdmin.fullName, config.defaultAdmin.email.toLowerCase(), hashed]
    );
  }

  // 3. Default OCOP Products
  const ocopCount = get('SELECT COUNT(*) as total FROM ocop_products');
  if (!ocopCount || ocopCount.total === 0) {
    const ocopSeed = [
      {
        id: 'mat-ong-can-gio',
        name: 'Mật ong rừng Cần Giờ',
        origin: 'Xã Cần Giờ',
        stars: 5,
        badge: 'OCOP 5★',
        image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Honey_from_jar.jpg?width=500',
        fallback_image: 'https://commons.wikimedia.org/wiki/Special:FilePath/HoneyComb.jpg?width=500',
        description: 'Mật ong thiên nhiên thu hoạch từ rừng ngập mặn Cần Giờ - khu dự trữ sinh quyển thế giới, hương vị thanh khiết và giàu khoáng chất tự nhiên.',
        highlights: ['Chuẩn OCOP 5 sao', 'Khai thác bền vững', '100% nguyên chất'],
        sort_order: 1
      },
      {
        id: 'rau-vietgap-cu-chi',
        name: 'Rau sạch VietGAP',
        origin: 'Xã Củ Chi',
        stars: 4,
        badge: 'OCOP 4★',
        image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80',
        fallback_image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80',
        description: 'Nông sản xanh đạt tiêu chuẩn VietGAP tại vùng đất nông nghiệp công nghệ cao Củ Chi, phục vụ chuỗi ẩm thực sạch của Thành phố.',
        highlights: ['Chuẩn VietGAP', 'Nông nghiệp công nghệ cao', 'Truy xuất nguồn gốc'],
        sort_order: 2
      },
      {
        id: 'ca-phe-rang-xay',
        name: 'Cà phê rang xay',
        origin: 'Phường Bến Thành & Phường Thủ Đức',
        stars: 5,
        badge: 'OCOP 5★',
        image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=400&q=80',
        fallback_image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=400&q=80',
        description: 'Dòng cà phê đặc sản mang đậm văn hóa cà phê sữa đá Sài Gòn, rang mộc giữ trọn hương thơm nồng nàn.',
        highlights: ['Rang mộc thủ công', 'Đặc sản quà tặng', 'Hương vị Sài Gòn'],
        sort_order: 3
      },
      {
        id: 'kho-ca-dua-can-gio',
        name: 'Khô cá dứa Cần Giờ',
        origin: 'Xã Cần Giờ',
        stars: 4,
        badge: 'OCOP 4★',
        image: 'https://images.unsplash.com/photo-1534604973900-c43ab4c2e0ab?auto=format&fit=crop&w=400&q=80',
        fallback_image: 'https://images.unsplash.com/photo-1534604973900-c43ab4c2e0ab?auto=format&fit=crop&w=400&q=80',
        description: 'Đặc sản trứ danh vùng cửa biển Cần Giờ với thịt cá dẻo thơm, ít mặn, được đóng gói hút chân không đạt chuẩn an toàn thực phẩm.',
        highlights: ['Đặc sản cửa biển', 'Đóng gói hút chân không', 'Chuẩn OCOP 4 sao'],
        sort_order: 4
      },
      {
        id: 'thu-cong-my-nghe',
        name: 'Thủ công mỹ nghệ',
        origin: 'Xã Bình Lợi & Phường Chợ Lớn',
        stars: 4,
        badge: 'OCOP 4★',
        image: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=400&q=80',
        fallback_image: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=400&q=80',
        description: 'Sản phẩm mây tre đan, nhang trầm và gốm thủ công tinh xảo từ các làng nghề truyền thống lâu đời tại TP.HCM.',
        highlights: ['Làng nghề truyền thống', 'Thân thiện môi trường', 'Quà lưu niệm văn hóa'],
        sort_order: 5
      },
      {
        id: 'banh-trang-cu-chi',
        name: 'Bánh tráng Củ Chi',
        origin: 'Xã Củ Chi',
        stars: 5,
        badge: 'OCOP 5★',
        image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Vietnamese_%22banh_trang_tron%22.JPG?width=500',
        fallback_image: 'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=400&q=80',
        description: 'Nghề tráng bánh truyền thống hơn 100 năm tuổi tại Phú Hòa Đông - Củ Chi, bánh mỏng dai, thơm vị gạo mới.',
        highlights: ['Di sản làng nghề', 'Không chất bảo quản', 'OCOP tiêu biểu'],
        sort_order: 6
      }
    ];

    const stmt = db.prepare(`
      INSERT INTO ocop_products (id, name, origin, stars, badge, image, fallback_image, description, highlights_json, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const o of ocopSeed) {
      stmt.run(o.id, o.name, o.origin, o.stars, o.badge, o.image, o.fallback_image, o.description, JSON.stringify(o.highlights), o.sort_order);
    }
  }

  // 4. Default Localities (with real GPS coordinates for Leaflet map!)
  const locCount = get('SELECT COUNT(*) as total FROM localities');
  if (!locCount || locCount.total === 0) {
    const locSeed = [
      {
        id: 'quan-1',
        name: 'Phường Bến Thành',
        area: 'Trung tâm Thành phố',
        category: 'Di sản & Đô thị',
        duration: '1 - 2 ngày • 25+ điểm đến',
        highlight_label: 'Miễn phí tham quan phố đi bộ',
        image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=700&q=80',
        fallback_image: '/images/hero/hcmc-skyline.jpg',
        description: 'Trái tim năng động của TP.HCM với Dinh Độc Lập, Nhà thờ Đức Bà, Bưu điện Thành phố, Chợ Bến Thành và Phố đi bộ Nguyễn Huệ.',
        spots: ['Dinh Độc Lập', 'Chợ Bến Thành', 'Phố đi bộ Nguyễn Huệ', 'Nhà hát Thành phố'],
        lat: 10.7769,
        lng: 106.7009,
        pin_title: 'Phường Bến Thành',
        pin_tag: 'Trung tâm Di sản',
        pin_desc: 'Dinh Độc Lập, Nhà thờ Đức Bà, Chợ Bến Thành, Phố đi bộ Nguyễn Huệ.',
        sort_order: 1
      },
      {
        id: 'can-gio',
        name: 'Xã Cần Giờ',
        area: 'Xã Cần Giờ',
        category: 'Du lịch Sinh thái',
        duration: '1 ngày • 12+ điểm sinh thái',
        highlight_label: 'Khu dự trữ sinh quyển',
        image: '/images/destinations/can-gio.jpg',
        fallback_image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=700&q=80',
        description: 'Lá phổi xanh phía Đông Nam TP.HCM nổi bật với rừng đước bạt ngàn, Đảo Khỉ, chiến khu Rừng Sác và các sản phẩm OCOP biển rừng.',
        spots: ['Khu du lịch Vàm Sát', 'Đảo Khỉ Cần Giờ', 'Chợ Hàng Dương', 'Lăng Ông Thủy Tướng'],
        lat: 10.4114,
        lng: 106.9547,
        pin_title: 'Xã Cần Giờ',
        pin_tag: 'Sinh quyển Thế giới',
        pin_desc: 'Rừng ngập mặn Vàm Sát, Đảo Khỉ, mật ong rừng và khô cá dứa OCOP.',
        sort_order: 2
      },
      {
        id: 'cu-chi',
        name: 'Xã Củ Chi',
        area: 'Xã Củ Chi',
        category: 'Lịch sử & Làng nghề',
        duration: 'Nửa ngày - 1 ngày',
        highlight_label: 'Di tích Quốc gia đặc biệt',
        image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cu_Chi_Tunnel_Entry_(1).jpg?width=700',
        fallback_image: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=700&q=80',
        description: 'Khám phá hệ thống địa đạo huyền thoại dài hơn 250 km cùng làng nghề bánh tráng truyền thống và nông trại xanh Củ Chi.',
        spots: ['Địa đạo Bến Dược', 'Địa đạo Bến Đình', 'Làng bánh tráng Phú Hòa Đông', 'Nông trại sinh thái'],
        lat: 11.1424,
        lng: 106.4626,
        pin_title: 'Xã Củ Chi',
        pin_tag: 'Di tích & OCOP',
        pin_desc: 'Địa đạo Củ Chi, làng nghề bánh tráng 100 năm và nông sản VietGAP.',
        sort_order: 3
      },
      {
        id: 'quan-4',
        name: 'Phường Khánh Hội',
        area: 'Phường Khánh Hội',
        category: 'Văn hóa & Ẩm thực',
        duration: '3 - 4 giờ • Ven sông Sài Gòn',
        highlight_label: 'Bảo tàng Hồ Chí Minh',
        image: '/images/destinations/ben-nha-rong.jpg',
        fallback_image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=700&q=80',
        description: 'Địa danh lịch sử thiêng liêng bên dòng sông Sài Gòn gắn liền với hành trình tìm đường cứu nước, kết hợp thiên đường ẩm thực đường phố.',
        spots: ['Bến Nhà Rồng', 'Phố ẩm thực Vĩnh Khánh', 'Cầu Mống', 'Công viên ven sông'],
        lat: 10.7682,
        lng: 106.7068,
        pin_title: 'Phường Khánh Hội',
        pin_tag: 'Di sản & Ẩm thực',
        pin_desc: 'Bến Nhà Rồng bên sông Sài Gòn và phố ẩm thực Vĩnh Khánh.',
        sort_order: 4
      },
      {
        id: 'binh-chanh',
        name: 'Xã Bình Lợi',
        area: 'Xã Bình Lợi',
        category: 'Làng nghề & Sinh thái',
        duration: '1 ngày • Miền Tây giữa Sài Gòn',
        highlight_label: 'Mô hình du lịch cộng đồng',
        image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Hoa_mai.jpg?width=700',
        fallback_image: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=700&q=80',
        description: 'Vùng sinh thái thanh bình với Làng Mai Vàng Bình Lợi, Chùa Thanh Tâm, Công viên văn hóa Láng Le và các workshop trải nghiệm bản địa.',
        spots: ['Làng Mai Vàng Bình Lợi', 'Chùa Thanh Tâm', 'Công viên Láng Le', 'Vườn dừa Bonsai'],
        lat: 10.7536,
        lng: 106.5055,
        pin_title: 'Xã Bình Lợi',
        pin_tag: 'Sinh thái & Làng nghề',
        pin_desc: 'Làng Mai Vàng Bình Lợi, Chùa Thanh Tâm, Công viên văn hóa Láng Le.',
        external_url: 'https://dulichbinhloi.com',
        sort_order: 5
      },
      {
        id: 'thu-duc',
        name: 'Phường Thủ Đức',
        area: 'Phường Thủ Đức',
        category: 'Văn hóa & Sáng tạo',
        duration: '1 ngày • Phía Đông Thành phố',
        highlight_label: 'Công viên bờ sông & Bảo tàng',
        image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80',
        fallback_image: '/images/hero/hcmc-skyline.jpg',
        description: 'Không gian đô thị sáng tạo bên sông Sài Gòn với công viên bờ sông Thủ Thiêm, Bảo tàng Áo Dài và Khu du lịch văn hóa Suối Tiên.',
        spots: ['Công viên Bờ sông Sài Gòn', 'Bảo tàng Áo Dài', 'Khu du lịch Suối Tiên', 'Chùa Bửu Long'],
        lat: 10.8494,
        lng: 106.7537,
        pin_title: 'Phường Thủ Đức',
        pin_tag: 'Đô thị Sáng tạo',
        pin_desc: 'Bảo tàng Áo Dài, Công viên bờ sông Sài Gòn, Khu du lịch Suối Tiên.',
        sort_order: 6
      }
    ];

    const stmt = db.prepare(`
      INSERT INTO localities (id, name, area, category, duration, highlight_label, image, fallback_image, description, spots_json, lat, lng, pin_title, pin_tag, pin_desc, external_url, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const l of locSeed) {
      stmt.run(l.id, l.name, l.area, l.category, l.duration, l.highlight_label, l.image, l.fallback_image, l.description, JSON.stringify(l.spots), l.lat, l.lng, l.pin_title, l.pin_tag, l.pin_desc, l.external_url || '', l.sort_order);
    }
  }

  // 5. Default News Articles (Feedback 3)
  const newsCount = get('SELECT COUNT(*) as total FROM news_articles');
  if (!newsCount || newsCount.total === 0) {
    const newsSeed = [
      {
        id: 'he-sinh-thai-du-lich-leco-link',
        title: 'THÀNH PHỐ HỒ CHÍ MINH: KHÁM PHÁ HỆ SINH THÁI DU LỊCH ĐA TRẢI NGHIỆM CÙNG LECO-LINK',
        category: 'TIN TỨC',
        published_date: '2026-11-17',
        day_badge: '17',
        month_badge: 'TH11',
        image: '/images/hero/hcmc-skyline.jpg',
        excerpt: 'LECO-LINK kết nối các điểm đến di sản nội đô, vùng sinh thái Cần Giờ - Bình Lợi và hệ thống sản phẩm OCOP đặc trưng của TP.HCM.',
        content: 'Hệ sinh thái du lịch TP.HCM mang đến những hành trình đa sắc màu: từ di sản kiến trúc 300 năm ở Phường Bến Thành, ẩm thực đường phố Phường Khánh Hội - Chợ Lớn đến trải nghiệm sinh thái xanh tại Xã Cần Giờ, Xã Củ Chi và Xã Bình Lợi.\n\nThông qua LECO-LINK (Local Ecosystem Link), du khách và cộng đồng có thể dễ dàng tra cứu điểm đến chuẩn bản địa, khám phá đặc sản OCOP 4-5 sao và theo dõi các sự kiện văn hóa nổi bật trong thành phố.',
        is_featured: 1,
        sort_order: 1
      },
      {
        id: 'nha-tho-tan-dinh-sac-hong',
        title: 'Nhà thờ Tân Định - Khám phá nhà thờ màu hồng nổi tiếng tại Thành phố Hồ Chí Minh',
        category: 'TIN TỨC',
        published_date: '2026-11-06',
        day_badge: '06',
        month_badge: 'TH11',
        image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Tan_Dinh_Church_2022.jpg?width=700',
        excerpt: 'Công trình kiến trúc Gothic - Romanesque hơn 140 năm tuổi nổi bật với gam màu hồng đặc trưng tại Phường Tân Định.',
        content: 'Tọa lạc trên đường Hai Bà Trưng, Nhà thờ Tân Định là một trong những công trình tôn giáo lâu đời và thu hút nhiều du khách quốc tế nhất tại Thành phố Hồ Chí Minh.\n\nKhánh thành từ năm 1876 và được khoác lên lớp sơn hồng từ năm 1957, công trình gây ấn tượng với tháp chuông cao vút, hàng cột vòm Gothic thanh thoát và không gian nội thất trang nghiêm.',
        is_featured: 1,
        sort_order: 2
      },
      {
        id: 'bao-tang-my-thuat-tphcm',
        title: 'Bảo tàng Mỹ thuật TP.HCM: Khám phá Dinh chú Hỏa và những kho báu nghệ thuật',
        category: 'TIN TỨC',
        published_date: '2026-11-06',
        day_badge: '06',
        month_badge: 'TH11',
        image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ho_Chi_Minh_City_Museum_of_Fine_Arts_2018.jpg?width=700',
        excerpt: 'Ngôi biệt thự cổ giao thoa kiến trúc Á - Âu tại trung tâm Phường Bến Thành, lưu giữ hàng nghìn tác phẩm hội họa và điêu khắc quý giá.',
        content: 'Bảo tàng Mỹ thuật Thành phố Hồ Chí Minh được xây dựng vào đầu thế kỷ 20 với lối kiến trúc Art Deco kết hợp hài hòa nét chạm khắc phương Đông.\n\nĐây là điểm dừng chân không thể bỏ qua cho người yêu nghệ thuật, nhiếp ảnh và lịch sử đô thị Sài Gòn - Gia Định.',
        is_featured: 1,
        sort_order: 3
      },
      {
        id: 'ocop-binh-loi-can-gio',
        title: 'Kết nối đặc sản OCOP Cần Giờ & Làng Mai Bình Lợi vào hành trình du lịch xanh',
        category: 'TIN TỨC',
        published_date: '2026-10-28',
        day_badge: '28',
        month_badge: 'TH10',
        image: '/images/destinations/can-gio.jpg',
        excerpt: 'Mật ong rừng ngập mặn, khô cá dứa và các sản phẩm thủ công làng nghề đang trở thành cầu nối văn hóa giữa người dân địa phương và du khách.',
        content: 'Chương trình Mỗi xã một sản phẩm (OCOP) tại TP.HCM không chỉ nâng tầm chất lượng nông sản và thủ công mỹ nghệ bản địa mà còn gắn kết chặt chẽ với mô hình du lịch cộng đồng.\n\nDu khách đến Bình Lợi hay Cần Giờ đều có thể trực tiếp tham quan quy trình sản xuất, trải nghiệm workshop và mang về những món quà đậm chất địa phương.',
        is_featured: 0,
        sort_order: 4
      }
    ];

    const stmt = db.prepare(`
      INSERT INTO news_articles (id, title, category, published_date, day_badge, month_badge, image, excerpt, content, is_featured, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const n of newsSeed) {
      stmt.run(n.id, n.title, n.category, n.published_date, n.day_badge, n.month_badge, n.image, n.excerpt, n.content, n.is_featured, n.sort_order);
    }
  }

  // 6. Default Reviews
  const reviewCount = get('SELECT COUNT(*) as total FROM reviews');
  if (!reviewCount || reviewCount.total === 0) {
    const revSeed = [
      {
        id: uuidv4(),
        name: 'Nguyễn Thị Lan',
        city: 'Du khách từ Hà Nội',
        stars: 5,
        text: 'Thành phố Hồ Chí Minh thật sự sôi động và ấm áp! Từ trung tâm Phường Bến Thành hiện đại đến Xã Bình Lợi, Xã Củ Chi - thông tin trên hệ thống rất rõ ràng và dễ tra cứu.',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80',
        sort_order: 1
      },
      {
        id: uuidv4(),
        name: 'Trần Minh Tuấn',
        city: 'Du khách từ Đà Nẵng',
        stars: 5,
        text: 'Chuyến đi rừng ngập mặn Cần Giờ vượt ngoài mong đợi. Nhờ bản đồ địa phương và mục OCOP trên website mà gia đình tôi mua được mật ong rừng và khô cá dứa chính gốc.',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
        sort_order: 2
      },
      {
        id: uuidv4(),
        name: 'Lê Hương Giang',
        city: 'Du khách từ Cần Thơ',
        stars: 5,
        text: 'Giao diện trang web rất trực quan, màu sắc hài hòa và có bản đồ thực tế từng khu vực ở TP.HCM. Chỉ mất vài phút là tôi đã lên xong lịch trình cuối tuần cho cả nhóm bạn.',
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&q=80',
        sort_order: 3
      }
    ];
    const stmt = db.prepare(`
      INSERT INTO reviews (id, name, city, stars, text, avatar, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const r of revSeed) {
      stmt.run(r.id, r.name, r.city, r.stars, r.text, r.avatar, r.sort_order);
    }
  }

  // 7. Default Partners / Sponsors / HTX / HKD / Enterprises (Feedback 7a)
  const partnerCount = get('SELECT COUNT(*) as total FROM partners');
  if (!partnerCount || partnerCount.total === 0) {
    const partnerSeed = [
      { id: 'pt-so-du-lich', name: 'Sở Du lịch TP.HCM', partner_type: 'Đơn vị đồng hành', logo: '', website: 'https://visithcmc.vn', description: 'Cơ quan đồng hành xúc tiến du lịch địa phương', sort_order: 1 },
      { id: 'pt-ocop-hcmc', name: 'Hội đồng OCOP TP.HCM', partner_type: 'Đơn vị bảo trợ', logo: '', website: '/ocop', description: 'Chứng nhận & kết nối đặc sản OCOP 4-5 sao', sort_order: 2 },
      { id: 'pt-htx-can-gio', name: 'HTX Nông nghiệp & Thủy sản Cần Giờ', partner_type: 'Hợp tác xã (HTX)', logo: '', website: '/dia-phuong/can-gio', description: 'Mật ong rừng ngập mặn, khô cá dứa & tổ yến OCOP', sort_order: 3 },
      { id: 'pt-htx-binh-loi', name: 'HTX Hoa Mai Vàng Bình Lợi', partner_type: 'Hợp tác xã (HTX)', logo: '', website: 'https://dulichbinhloi.com', description: 'Làng nghề mai vàng & du lịch cộng đồng Xã Bình Lợi', sort_order: 4 },
      { id: 'pt-lang-banh-trang', name: 'Làng Nghề Bánh Tráng Phú Hòa Đông', partner_type: 'Hộ kinh doanh (HKD)', logo: '', website: '/dia-phuong/cu-chi', description: 'Di sản làng nghề truyền thống hơn 100 năm Củ Chi', sort_order: 5 },
      { id: 'pt-saigon-coffee', name: 'Saigon Heritage Roastery', partner_type: 'Doanh nghiệp SME', logo: '', website: '/dia-phuong/quan-1/shop', description: 'Cà phê đặc sản & workshop văn hóa cà phê Sài Gòn', sort_order: 6 },
      { id: 'pt-eco-vamsat', name: 'KDL Sinh thái Vàm Sát', partner_type: 'Nhà tài trợ', logo: '', website: '/dia-phuong/can-gio', description: 'Khu dự trữ sinh quyển thế giới UNESCO Cần Giờ', sort_order: 7 },
      { id: 'pt-thu-duc-craft', name: 'Lụa & Thủ công Mỹ nghệ Thủ Đức', partner_type: 'Doanh nghiệp SME', logo: '', website: '/dia-phuong/thu-duc/shop', description: 'Tinh hoa áo dài, lụa vẽ tay & quà tặng ngoại giao', sort_order: 8 }
    ];
    const pStmt = db.prepare(`
      INSERT INTO partners (id, name, partner_type, logo, website, description, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const p of partnerSeed) {
      pStmt.run(p.id, p.name, p.partner_type, p.logo, p.website, p.description, p.sort_order);
    }
  }
}

function normalizeShortDashesInDb() {
  const clean = (sql) => {
    try { db.exec(sql); } catch (_) {}
  };
  clean(`UPDATE settings SET key_value = REPLACE(REPLACE(key_value, '—', '-'), '–', '-') WHERE key_value LIKE '%—%' OR key_value LIKE '%–%'`);
  clean(`UPDATE ocop_products SET name = REPLACE(REPLACE(name, '—', '-'), '–', '-'), origin = REPLACE(REPLACE(origin, '—', '-'), '–', '-'), badge = REPLACE(REPLACE(badge, '—', '-'), '–', '-'), description = REPLACE(REPLACE(description, '—', '-'), '–', '-'), highlights_json = REPLACE(REPLACE(highlights_json, '—', '-'), '–', '-')`);
  clean(`UPDATE localities SET name = REPLACE(REPLACE(name, '—', '-'), '–', '-'), area = REPLACE(REPLACE(area, '—', '-'), '–', '-'), duration = REPLACE(REPLACE(duration, '—', '-'), '–', '-'), description = REPLACE(REPLACE(description, '—', '-'), '–', '-'), story = REPLACE(REPLACE(story, '—', '-'), '–', '-'), open_hours = REPLACE(REPLACE(open_hours, '—', '-'), '–', '-'), cost = REPLACE(REPLACE(cost, '—', '-'), '–', '-'), best_time = REPLACE(REPLACE(best_time, '—', '-'), '–', '-'), checkin_tip = REPLACE(REPLACE(checkin_tip, '—', '-'), '–', '-'), pin_title = REPLACE(REPLACE(pin_title, '—', '-'), '–', '-'), pin_desc = REPLACE(REPLACE(pin_desc, '—', '-'), '–', '-')`);
  clean(`UPDATE news_articles SET title = REPLACE(REPLACE(title, '—', '-'), '–', '-'), excerpt = REPLACE(REPLACE(excerpt, '—', '-'), '–', '-'), content = REPLACE(REPLACE(content, '—', '-'), '–', '-')`);
  clean(`UPDATE reviews SET text = REPLACE(REPLACE(text, '—', '-'), '–', '-'), city = REPLACE(REPLACE(city, '—', '-'), '–', '-')`);
  clean(`UPDATE partners SET name = REPLACE(REPLACE(name, '—', '-'), '–', '-'), description = REPLACE(REPLACE(description, '—', '-'), '–', '-')`);
}

function normalizeAdministrativeUnitsInDb() {
  let changed = 0;
  const apply = (sql, params = []) => {
    try {
      const info = db.prepare(sql).run(...params);
      changed += info.changes || 0;
    } catch (_) {}
  };

  // Settings (including already-saved Supabase snapshots from before 168-unit transition)
  apply(`UPDATE settings SET key_value = '168' WHERE key_name = 'hero_metric_1_num' AND TRIM(key_value) = '22'`);
  apply(`UPDATE settings SET key_value = 'Phường, Xã & Đặc Khu' WHERE key_name = 'hero_metric_1_label' AND key_value IN ('Quận/Huyện & Thủ Đức', 'Quận/Huyện & TP. Thủ Đức')`);
  apply(`UPDATE settings SET key_value = REPLACE(REPLACE(key_value, '22 quận/huyện & TP. Thủ Đức', '168 phường, xã và đặc khu TP.HCM'), 'tại 168 phường, xã và đặc khu nha', 'tại 168 phường, xã và đặc khu TP.HCM.') WHERE key_name = 'about_short' AND (key_value LIKE '%22 quận/huyện%' OR key_value LIKE '%đặc khu nha%')`);
  apply(`UPDATE settings SET key_value = REPLACE(REPLACE(key_value, 'Phường Võ Thị Sáu, Quận 3', 'Phường Xuân Hòa'), ', Quận 3,', ', Phường Xuân Hòa,') WHERE key_name = 'contact_address' AND key_value LIKE '%Quận 3%'`);

  // Legacy text pairs across content tables (order matters: longer phrases first)
  const textPairs = [
    ['tại Cần Giờ, Củ Chi và Làng Mai Bình Lợi', 'tại Xã Cần Giờ, Xã Củ Chi và Xã Bình Lợi'],
    ['Quận 1 & TP. Thủ Đức', 'Phường Bến Thành & Phường Thủ Đức'],
    ['Bình Chánh & Quận 5', 'Xã Bình Lợi & Phường Chợ Lớn'],
    ['giữa lòng Quận 3', 'tại Phường Tân Định'],
    ['Bình Chánh (Bình Lợi)', 'Xã Bình Lợi'],
    ['Huyện Cần Giờ', 'Xã Cần Giờ'],
    ['Huyện Củ Chi', 'Xã Củ Chi'],
    ['tại Bình Chánh', 'tại Xã Bình Lợi'],
    ['TP. Thủ Đức', 'Phường Thủ Đức'],
    ['Quận 1', 'Phường Bến Thành'],
    ['Quận 4', 'Phường Khánh Hội'],
    ['Quận 3', 'Phường Xuân Hòa']
  ];

  for (const [oldStr, newStr] of textPairs) {
    apply(`UPDATE ocop_products SET origin = REPLACE(origin, ?, ?), description = REPLACE(description, ?, ?) WHERE origin LIKE ? OR description LIKE ?`, [oldStr, newStr, oldStr, newStr, `%${oldStr}%`, `%${oldStr}%`]);
    apply(`UPDATE localities SET name = REPLACE(name, ?, ?), area = REPLACE(area, ?, ?), description = REPLACE(description, ?, ?), story = REPLACE(story, ?, ?), pin_title = REPLACE(pin_title, ?, ?), pin_desc = REPLACE(pin_desc, ?, ?) WHERE name LIKE ? OR area LIKE ? OR description LIKE ? OR story LIKE ? OR pin_title LIKE ? OR pin_desc LIKE ?`, [oldStr, newStr, oldStr, newStr, oldStr, newStr, oldStr, newStr, oldStr, newStr, oldStr, newStr, `%${oldStr}%`, `%${oldStr}%`, `%${oldStr}%`, `%${oldStr}%`, `%${oldStr}%`, `%${oldStr}%`]);
    apply(`UPDATE news_articles SET title = REPLACE(title, ?, ?), excerpt = REPLACE(excerpt, ?, ?), content = REPLACE(content, ?, ?) WHERE title LIKE ? OR excerpt LIKE ? OR content LIKE ?`, [oldStr, newStr, oldStr, newStr, oldStr, newStr, `%${oldStr}%`, `%${oldStr}%`, `%${oldStr}%`]);
    apply(`UPDATE reviews SET text = REPLACE(text, ?, ?), city = REPLACE(city, ?, ?) WHERE text LIKE ? OR city LIKE ?`, [oldStr, newStr, oldStr, newStr, `%${oldStr}%`, `%${oldStr}%`]);
    apply(`UPDATE partners SET description = REPLACE(description, ?, ?) WHERE description LIKE ?`, [oldStr, newStr, `%${oldStr}%`]);
    apply(`UPDATE locality_spots SET description = REPLACE(description, ?, ?), story = REPLACE(story, ?, ?), checkin_tip = REPLACE(checkin_tip, ?, ?) WHERE description LIKE ? OR story LIKE ? OR checkin_tip LIKE ?`, [oldStr, newStr, oldStr, newStr, oldStr, newStr, `%${oldStr}%`, `%${oldStr}%`, `%${oldStr}%`]);
    apply(`UPDATE locality_posters SET title = REPLACE(title, ?, ?) WHERE title LIKE ?`, [oldStr, newStr, `%${oldStr}%`]);
    apply(`UPDATE locality_reviews SET content = REPLACE(content, ?, ?) WHERE content LIKE ?`, [oldStr, newStr, `%${oldStr}%`]);
    apply(`UPDATE locality_shops SET title = REPLACE(title, ?, ?), description = REPLACE(description, ?, ?) WHERE title LIKE ? OR description LIKE ?`, [oldStr, newStr, oldStr, newStr, `%${oldStr}%`, `%${oldStr}%`]);
    apply(`UPDATE locality_events SET title = REPLACE(title, ?, ?), description = REPLACE(description, ?, ?), location = REPLACE(location, ?, ?) WHERE title LIKE ? OR description LIKE ? OR location LIKE ?`, [oldStr, newStr, oldStr, newStr, oldStr, newStr, `%${oldStr}%`, `%${oldStr}%`, `%${oldStr}%`]);
  }

  apply(`UPDATE localities SET area = 'Xã Bình Lợi' WHERE id = 'binh-chanh' AND TRIM(area) = 'Bình Chánh'`);
  apply(`UPDATE ocop_products SET origin = 'Xã Hòa Hiệp' WHERE origin = 'xã Hòa Hiệp'`);
  return changed;
}

initSchema();
migrateSchema();
seedDefaults();
migrateSchema();
normalizeShortDashesInDb();
normalizeAdministrativeUnitsInDb();

function getSettingsMap() {
  const rows = all('SELECT key_name, key_value FROM settings');
  const map = {};
  for (const row of rows) {
    map[row.key_name] = row.key_value;
  }
  return map;
}

function getPublicSiteData() {
  const settings = getSettingsMap();
  const ocopRows = all('SELECT * FROM ocop_products WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC');
  const locRows = all('SELECT * FROM localities WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC');
  const newsRows = all('SELECT * FROM news_articles WHERE is_active = 1 ORDER BY sort_order ASC, published_date DESC');
  const reviewRows = all('SELECT * FROM reviews WHERE is_active = 1 ORDER BY sort_order ASC, created_at DESC');
  const partnerRows = all('SELECT * FROM partners WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC');

  const safeJsonParse = (str, fallback = []) => {
    try {
      const parsed = JSON.parse(str);
      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  };

  const ocopProducts = ocopRows.map((o) => ({
    ...o,
    fallbackImage: o.fallback_image || o.image,
    highlights: safeJsonParse(o.highlights_json, [])
  }));

  const localities = locRows.map((l) => ({
    ...l,
    fallbackImage: l.fallback_image || l.image,
    highlightLabel: l.highlight_label,
    externalUrl: l.external_url || '',
    spots: safeJsonParse(l.spots_json, [])
  }));

  return {
    settings,
    ocopProducts,
    localities,
    newsArticles: newsRows,
    reviews: reviewRows,
    partners: partnerRows
  };
}

function getCitySupportMessages(sessionKey) {
  return all('SELECT * FROM city_support_messages WHERE session_key = ? ORDER BY created_at ASC', [sessionKey]);
}

function addCitySupportMessage({ sessionKey, visitorName, visitorContact, senderRole, message }) {
  const id = uuidv4();
  run(
    `INSERT INTO city_support_messages (id, session_key, visitor_name, visitor_contact, sender_role, message, is_read)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, sessionKey, visitorName || 'Du khách', visitorContact || '', senderRole || 'visitor', message, senderRole === 'admin' ? 1 : 0]
  );
  return get('SELECT * FROM city_support_messages WHERE id = ?', [id]);
}

function getAllCitySupportThreads() {
  const keys = all(`
    SELECT session_key,
           MAX(CASE WHEN sender_role = 'visitor' THEN visitor_name END) as visitor_name,
           MAX(CASE WHEN sender_role = 'visitor' THEN visitor_contact END) as visitor_contact,
           MAX(created_at) as last_at,
           SUM(CASE WHEN sender_role = 'visitor' AND is_read = 0 THEN 1 ELSE 0 END) as unread_count
    FROM city_support_messages
    GROUP BY session_key
    ORDER BY last_at DESC
  `);
  return keys.map((k) => ({
    ...k,
    visitor_name: k.visitor_name || 'Du khách',
    messages: getCitySupportMessages(k.session_key)
  }));
}

function saveCityItinerary({ ownerKey, ownerName, title, prompt, mode, days, people, budgetTarget, budgetEstimated, plan }) {
  const id = uuidv4();
  run(
    `INSERT INTO city_itineraries (id, owner_key, owner_name, title, prompt, mode, days, people, budget_target, budget_estimated, plan_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerKey,
      ownerName || 'Du khách',
      title || 'Hành trình TP.HCM',
      prompt || '',
      mode || 'tours-ocop',
      Number(days) || 1,
      Number(people) || 2,
      Number(budgetTarget) || 1500000,
      Number(budgetEstimated) || 0,
      JSON.stringify(plan || {})
    ]
  );
  return get('SELECT * FROM city_itineraries WHERE id = ?', [id]);
}

function getCityItineraries(ownerKey) {
  const rows = all('SELECT * FROM city_itineraries WHERE owner_key = ? ORDER BY created_at DESC LIMIT 20', [ownerKey]);
  return rows.map((r) => {
    let plan = {};
    try { plan = JSON.parse(r.plan_json || '{}'); } catch (_) { plan = {}; }
    return { ...r, plan };
  });
}

function updateCityItinerary({ id, ownerKey, title, budgetTarget, budgetEstimated, plan }) {
  run(
    `UPDATE city_itineraries
     SET title = ?, budget_target = ?, budget_estimated = ?, plan_json = ?
     WHERE id = ? AND owner_key = ?`,
    [
      title || 'Hành trình TP.HCM',
      Number(budgetTarget) || 1500000,
      Number(budgetEstimated) || 0,
      JSON.stringify(plan || {}),
      id,
      ownerKey
    ]
  );
  const row = get('SELECT * FROM city_itineraries WHERE id = ? AND owner_key = ?', [id, ownerKey]);
  if (!row) return null;
  return { ...row, plan };
}

function deleteCityItinerary(id, ownerKey) {
  return run('DELETE FROM city_itineraries WHERE id = ? AND owner_key = ?', [id, ownerKey]);
}

module.exports = {
  db,
  DB_PATH,
  run,
  all,
  get,
  setWriteListener,
  notifyWrite,
  getSettingsMap,
  normalizeAdministrativeUnitsInDb,
  getPublicSiteData,
  getCitySupportMessages,
  addCitySupportMessage,
  getAllCitySupportThreads,
  saveCityItinerary,
  updateCityItinerary,
  getCityItineraries,
  deleteCityItinerary
};
