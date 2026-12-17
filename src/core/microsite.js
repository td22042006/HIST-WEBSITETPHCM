/**
 * Microsite Database Layer (Full Bình Lợi Feature Parity)
 * Supports per-locality: Posters, Spots, Shops/Workshops, Bookings, Events,
 * Community Reviews (likes/comments/images), Spot Interactions (like/save),
 * Personalized Journeys & Onboarding, QR Check-ins, Visitor Accounts/Passport & Chat.
 */
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const dbModule = require('./database');
const { db, run, all, get } = dbModule;

// ─── Schema ───────────────────────────────────────────────────────
function initMicrositeSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS locality_spots (
      id TEXT PRIMARY KEY,
      locality_id TEXT NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      type TEXT DEFAULT 'culture',
      cover_image TEXT,
      description TEXT,
      short_desc TEXT DEFAULT '',
      story TEXT DEFAULT '',
      highlight TEXT DEFAULT '',
      gallery_json TEXT DEFAULT '[]',
      open_hours TEXT DEFAULT 'Cả ngày',
      cost TEXT DEFAULT 'Miễn phí',
      best_time TEXT DEFAULT 'Sáng sớm / Hoàng hôn',
      checkin_tip TEXT DEFAULT 'Mang trang phục thoải mái để trải nghiệm trọn vẹn.',
      points INTEGER DEFAULT 50,
      likes_base INTEGER DEFAULT 18,
      lat REAL DEFAULT 0,
      lng REAL DEFAULT 0,
      google_maps_url TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(locality_id, slug)
    );

    CREATE TABLE IF NOT EXISTS locality_posters (
      id TEXT PRIMARY KEY,
      locality_id TEXT NOT NULL,
      title TEXT DEFAULT '',
      image_url TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS locality_shops (
      id TEXT PRIMARY KEY,
      locality_id TEXT NOT NULL,
      spot_id TEXT DEFAULT '',
      destination_name TEXT DEFAULT '',
      destination_slug TEXT DEFAULT '',
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      price INTEGER DEFAULT 0,
      duration TEXT DEFAULT 'Chuẩn địa phương',
      image TEXT DEFAULT '',
      max_participants INTEGER DEFAULT 20,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS locality_shop_bookings (
      id TEXT PRIMARY KEY,
      locality_id TEXT NOT NULL,
      shop_id TEXT NOT NULL,
      visitor_key TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      quantity INTEGER DEFAULT 1,
      booking_date TEXT DEFAULT '',
      note TEXT DEFAULT '',
      status TEXT DEFAULT 'confirmed',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS locality_events (
      id TEXT PRIMARY KEY,
      locality_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      image TEXT DEFAULT '',
      location TEXT DEFAULT '',
      event_date TEXT NOT NULL,
      is_featured INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS locality_reviews (
      id TEXT PRIMARY KEY,
      locality_id TEXT NOT NULL,
      spot_id TEXT,
      visitor_key TEXT DEFAULT '',
      full_name TEXT NOT NULL,
      avatar TEXT,
      rating INTEGER DEFAULT 5,
      content TEXT NOT NULL,
      images_json TEXT DEFAULT '[]',
      likes_count INTEGER DEFAULT 0,
      comments_count INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS locality_review_likes (
      id TEXT PRIMARY KEY,
      review_id TEXT NOT NULL,
      visitor_key TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(review_id, visitor_key)
    );

    CREATE TABLE IF NOT EXISTS locality_review_comments (
      id TEXT PRIMARY KEY,
      review_id TEXT NOT NULL,
      visitor_key TEXT DEFAULT '',
      full_name TEXT NOT NULL,
      avatar TEXT DEFAULT '',
      content TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS locality_spot_interactions (
      id TEXT PRIMARY KEY,
      spot_id TEXT NOT NULL,
      visitor_key TEXT NOT NULL,
      liked INTEGER DEFAULT 0,
      saved INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(spot_id, visitor_key)
    );

    CREATE TABLE IF NOT EXISTS locality_journeys (
      id TEXT PRIMARY KEY,
      locality_id TEXT NOT NULL,
      visitor_key TEXT NOT NULL,
      title TEXT NOT NULL,
      vibe TEXT DEFAULT 'explore',
      duration TEXT DEFAULT '1 ngày',
      pace TEXT DEFAULT 'balanced',
      stops_json TEXT DEFAULT '[]',
      is_locked INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS locality_checkins (
      id TEXT PRIMARY KEY,
      locality_id TEXT NOT NULL,
      spot_id TEXT NOT NULL,
      visitor_key TEXT NOT NULL,
      full_name TEXT DEFAULT 'Du khách',
      points INTEGER DEFAULT 50,
      lat REAL DEFAULT 0,
      lng REAL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(locality_id, spot_id, visitor_key)
    );

    CREATE TABLE IF NOT EXISTS locality_visitors (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT DEFAULT '',
      password TEXT NOT NULL,
      avatar TEXT DEFAULT '',
      xp INTEGER DEFAULT 120,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS locality_chat_messages (
      id TEXT PRIMARY KEY,
      locality_id TEXT NOT NULL,
      visitor_key TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      sender_role TEXT DEFAULT 'visitor',
      message TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function migrateColumns() {
  const cols = [
    "ALTER TABLE locality_spots ADD COLUMN short_desc TEXT DEFAULT ''",
    "ALTER TABLE locality_spots ADD COLUMN highlight TEXT DEFAULT ''",
    "ALTER TABLE locality_spots ADD COLUMN best_time TEXT DEFAULT 'Sáng sớm / Hoàng hôn'",
    "ALTER TABLE locality_spots ADD COLUMN checkin_tip TEXT DEFAULT 'Mang trang phục thoải mái để trải nghiệm trọn vẹn.'",
    "ALTER TABLE locality_spots ADD COLUMN points INTEGER DEFAULT 50",
    "ALTER TABLE locality_spots ADD COLUMN likes_base INTEGER DEFAULT 18",
    "ALTER TABLE locality_reviews ADD COLUMN visitor_key TEXT DEFAULT ''",
    "ALTER TABLE locality_shops ADD COLUMN merchant_id TEXT DEFAULT ''",
    "ALTER TABLE locality_shops ADD COLUMN approval_status TEXT DEFAULT 'approved'",
    "ALTER TABLE locality_visitors ADD COLUMN google_id TEXT DEFAULT ''",
    "ALTER TABLE locality_review_comments ADD COLUMN is_admin_reply INTEGER DEFAULT 0",
    "ALTER TABLE locality_chat_messages ADD COLUMN msg_type TEXT DEFAULT 'chat'",
    "ALTER TABLE locality_chat_messages ADD COLUMN review_id TEXT DEFAULT ''"
  ];
  for (const sql of cols) {
    try { db.exec(sql); } catch (e) { /* exists */ }
  }
  try {
    db.exec(`UPDATE locality_reviews SET visitor_key = 'visitor-' || substr(id, 1, 8) WHERE visitor_key IS NULL OR visitor_key = ''`);
  } catch (e) { /* ignore */ }
}

// ─── Seed Spots, Posters, Reviews ─────────────────────────────────
function seedBaseMicrositeData() {
  const spotCount = get('SELECT COUNT(*) as total FROM locality_spots');
  if (!spotCount || spotCount.total === 0) {
    const spots = [
      { locality_id: 'quan-1', name: 'Nhà thờ Đức Bà', slug: 'nha-tho-duc-ba', type: 'temple',
        cover_image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=900&q=80',
        description: 'Kiệt tác kiến trúc Roman Gothic giữa lòng Sài Gòn, biểu tượng tâm linh hơn 140 năm.',
        highlight: 'Hai tháp chuông cao 58m xây bằng gạch đỏ Marseille không tô trát, giữ nguyên sắc hồng rực dưới nắng Sài Gòn.',
        story: 'Nhà thờ Chính tòa Đức Bà Sài Gòn được xây dựng từ năm 1877 đến 1880 theo thiết kế của kiến trúc sư J. Bourad. Toàn bộ vật liệu xây dựng được vận chuyển từ Pháp sang - từ gạch đỏ Marseille đến kính màu và chuông đồng.\n\nHai tháp chuông cao 58m vươn lên bầu trời, trở thành điểm mốc không thể nhầm lẫn của trung tâm thành phố.',
        open_hours: '8:00-11:00, 14:00-16:00 (Thứ 2-Thứ 7)', cost: 'Miễn phí', best_time: 'Sáng sớm (7:00-9:00)',
        checkin_tip: 'Ghé thăm vào sáng sớm để tránh đông, kết hợp chụp ảnh cùng Bưu điện Trung tâm đối diện.',
        points: 60, lat: 10.7798, lng: 106.6991, sort_order: 1 },
      { locality_id: 'quan-1', name: 'Dinh Độc Lập', slug: 'dinh-doc-lap', type: 'culture',
        cover_image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=1000',
        description: 'Di tích lịch sử quốc gia đặc biệt - nơi chứng kiến thời khắc thống nhất đất nước.',
        highlight: 'Kiến trúc Á Đông kết hợp hiện đại của KTS Ngô Viết Thụ với 100 phòng chức năng và hầm chỉ huy nguyên bản.',
        story: 'Dinh Độc Lập (nay là Dinh Thống Nhất) được thiết kế bởi kiến trúc sư Ngô Viết Thụ và khánh thành năm 1966. Sáng 30/4/1975, thời khắc lịch sử thống nhất đất nước đã diễn ra ngay tại cổng chính tòa dinh thự này.',
        open_hours: '7:30-11:00, 13:00-16:00 hàng ngày', cost: '40.000đ/người lớn • 20.000đ/trẻ em', best_time: 'Buổi sáng (8:00-10:30)',
        checkin_tip: 'Mua vé sớm và ghé thăm khu triển lãm chuyên đề ở tòa nhà bên cạnh.',
        points: 80, lat: 10.7770, lng: 106.6953, sort_order: 2 },
      { locality_id: 'quan-1', name: 'Chợ Bến Thành', slug: 'cho-ben-thanh', type: 'craft',
        cover_image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ch%E1%BB%A3_B%E1%BA%BFn_Th%C3%A0nh,_2015.jpg?width=900',
        description: 'Biểu tượng thương mại 100 năm tuổi - thiên đường ẩm thực và thủ công mỹ nghệ.',
        highlight: 'Cửa Nam với tháp đồng hồ biểu tượng và khu ẩm thực hơn 100 món đặc sản ba miền.',
        story: 'Chợ Bến Thành được xây dựng năm 1914, là ngôi chợ nổi tiếng nhất Sài Gòn với hơn 1.500 sạp hàng đặc sản, thủ công mỹ nghệ và khu ẩm thực truyền thống.',
        open_hours: '6:00-18:00 (Chợ đêm: 18:00-24:00)', cost: 'Miễn phí vào cổng • Ẩm thực từ 35.000đ', best_time: 'Trưa hoặc Chợ đêm (19:00-21:30)',
        checkin_tip: 'Chụp ảnh góc Cửa Nam tháp đồng hồ và thưởng thức chè, bánh bèo tại khu ăn uống.',
        points: 50, lat: 10.7725, lng: 106.6980, sort_order: 3 },
      { locality_id: 'quan-1', name: 'Phố đi bộ Nguyễn Huệ', slug: 'pho-di-bo-nguyen-hue', type: 'culture',
        cover_image: 'https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?auto=format&fit=crop&w=800&q=80',
        description: 'Đại lộ bộ hành sôi động nhất Sài Gòn - trung tâm văn hóa và giải trí đêm.',
        highlight: 'Không gian nhạc nước, chung cư 42 Nguyễn Huệ cà phê nghệ thuật và tầm nhìn ra Bến Bạch Đằng.',
        story: 'Phố đi bộ Nguyễn Huệ dài 670m trải dài từ UBND TP.HCM đến bến Bạch Đằng, là không gian sinh hoạt văn hóa cộng đồng rực rỡ sắc màu mỗi buổi tối.',
        open_hours: 'Cả ngày (nhộn nhịp nhất 18:30-23:00)', cost: 'Miễn phí', best_time: 'Hoàng hôn & Buổi tối (17:30-22:00)',
        checkin_tip: 'Kết hợp đi bộ ra Công viên Bến Bạch Đằng đón gió sông Sài Gòn.',
        points: 50, lat: 10.7740, lng: 106.7030, sort_order: 4 },

      { locality_id: 'can-gio', name: 'Rừng ngập mặn Cần Giờ', slug: 'rung-ngap-man', type: 'nature',
        cover_image: '/images/destinations/can-gio.jpg',
        description: 'Khu Dự trữ Sinh quyển UNESCO - lá phổi xanh 75.000 ha phía Đông Nam thành phố.',
        highlight: 'Hệ sinh thái rừng ngập mặn phục hồi đẹp nhất thế giới với tour xuồng len lỏi rạch đước.',
        story: 'Rừng ngập mặn Cần Giờ được UNESCO công nhận là Khu Dự trữ Sinh quyển Thế giới năm 2000 với diện tích hơn 75.000 ha, nơi sinh sống của hàng trăm loài chim và thủy sinh.',
        open_hours: '7:00-17:00 hàng ngày', cost: '80.000đ/người • Xuồng: 200.000đ/chuyến', best_time: 'Sáng sớm (7:00-10:00)',
        checkin_tip: 'Mang thuốc chống muỗi, mũ rộng vành và áo dài tay thoáng mát.',
        points: 80, lat: 10.4114, lng: 106.9547, sort_order: 1 },
      { locality_id: 'can-gio', name: 'Đảo Khỉ', slug: 'dao-khi', type: 'nature',
        cover_image: 'https://images.unsplash.com/photo-1540573133985-87b6da6d54a9?auto=format&fit=crop&w=800&q=80',
        description: 'Hòn đảo thiên nhiên nơi hơn 1.500 chú khỉ đuôi dài sống tự do giữa rừng.',
        highlight: 'Trải nghiệm đi bộ dưới tán đước xanh mát cùng đàn khỉ hoang dã và khu bảo tồn cá sấu.',
        story: 'Đảo Khỉ là nơi sinh sống của hơn 1.500 cá thể khỉ đuôi dài hoang dã giữa rừng đước Cần Giờ.',
        open_hours: '7:00-17:00 hàng ngày', cost: '120.000đ/người lớn • 60.000đ/trẻ em', best_time: '8:30-11:00 sáng',
        checkin_tip: 'Giữ chặt kính, mũ và điện thoại khi đi qua khu vực khỉ tập trung đông.',
        points: 60, lat: 10.4200, lng: 106.9450, sort_order: 2 },
      { locality_id: 'can-gio', name: 'Biển 30/4', slug: 'bien-30-4', type: 'nature',
        cover_image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
        description: 'Bãi biển duy nhất của TP.HCM - điểm nghỉ dưỡng cuối tuần bình yên bên hàng dương.',
        highlight: 'Bờ cát mịn dài hàng cây số kết hợp chợ hải sản Hàng Dương tươi sống ngay cạnh bãi.',
        story: 'Biển 30/4 nằm tại thị trấn Cần Thạnh, sở hữu nét đẹp hoang sơ cùng hàng dương rì rào gió biển và ẩm thực hải sản phong phú.',
        open_hours: '5:00-22:00 hàng ngày', cost: 'Miễn phí', best_time: 'Bình minh (5:30) hoặc Chiều mát (16:00)',
        checkin_tip: 'Ghé chợ Hàng Dương chọn hải sản tươi và nhờ chế biến tại chỗ.',
        points: 50, lat: 10.3900, lng: 106.9550, sort_order: 3 },
      { locality_id: 'can-gio', name: 'Chiến khu Rừng Sác', slug: 'chien-khu-rung-sac', type: 'culture',
        cover_image: 'https://images.unsplash.com/photo-1476362555312-ab9e108a0b7e?auto=format&fit=crop&w=800&q=80',
        description: 'Di tích lịch sử huyền thoại - căn cứ đặc công Rừng Sác giữa đầm lầy.',
        highlight: 'Khu tái hiện đời sống chiến đấu anh dũng của Đoàn 10 Đặc công Rừng Sác trên vùng sình lầy.',
        story: 'Chiến khu Rừng Sác là căn cứ lịch sử của Đoàn 10 Đặc công Rừng Sác giữa vùng ngập mặn chiến lược phía Nam.',
        open_hours: '7:30-16:30 hàng ngày', cost: '50.000đ/người', best_time: 'Buổi sáng',
        checkin_tip: 'Đi cano vào Chiến khu Rừng Sác để cảm nhận trọn vẹn địa hình sông nước hiểm trở.',
        points: 70, lat: 10.4300, lng: 106.9400, sort_order: 4 },

      { locality_id: 'cu-chi', name: 'Địa đạo Củ Chi', slug: 'dia-dao-cu-chi', type: 'culture',
        cover_image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cu_Chi_Tunnel_Entry_(1).jpg?width=900',
        description: 'Hệ thống địa đạo 250km - thành phố ngầm huyền thoại của Đất Thép Thành Đồng.',
        highlight: 'Trải nghiệm chui hầm địa đạo 3 tầng, bếp Hoàng Cầm không khói và thưởng thức khoai mì muối mè.',
        story: 'Hệ thống địa đạo Củ Chi dài hơn 250 km nằm sâu trong lòng đất với đầy đủ công năng chiến đấu và sinh hoạt kỳ vĩ.',
        open_hours: '7:00-17:00 hàng ngày', cost: '110.000đ/người lớn • 20.000đ/trẻ em', best_time: 'Sáng sớm (7:30-10:30)',
        checkin_tip: 'Mặc trang phục gọn nhẹ, tối màu và đi giày thể thao khi xuống đường hầm.',
        points: 90, lat: 11.1424, lng: 106.4626, sort_order: 1 },
      { locality_id: 'cu-chi', name: 'Làng bánh tráng Phú Hòa Đông', slug: 'lang-banh-trang', type: 'craft',
        cover_image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
        description: 'Làng nghề truyền thống hơn 100 năm - cái nôi của bánh tráng OCOP Củ Chi.',
        highlight: 'Xem nghệ nhân tráng bánh thủ công bằng khuôn vải trên bếp trấu và tự tay phơi bánh trên vỉ tre.',
        story: 'Làng nghề bánh tráng Phú Hòa Đông lưu giữ hơn 100 năm nghề tráng bánh gạo thủ công phơi nắng tự nhiên.',
        open_hours: '6:00-17:00 hàng ngày', cost: 'Miễn phí tham quan • Workshop 80.000đ', best_time: 'Sáng sớm (6:30-9:30)',
        checkin_tip: 'Đến trước 9h sáng để bắt trọn khoảnh khắc giàn phơi bánh tráng trải dài dưới nắng mai.',
        points: 60, lat: 11.0800, lng: 106.5100, sort_order: 2 },
      { locality_id: 'cu-chi', name: 'Đền Bến Dược', slug: 'den-ben-duoc', type: 'temple',
        cover_image: 'https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=800&q=80',
        description: 'Đền tưởng niệm liệt sĩ Bến Dược - không gian tâm linh thiêng liêng Đất Thép.',
        highlight: 'Ngọn tháp 9 tầng vươn cao cùng danh sách gần 45.000 anh hùng liệt sĩ khắc trang trọng trên đá hoa cương.',
        story: 'Đền Bến Dược là công trình tưởng niệm quy mô lớn nhất TP.HCM nằm bên bờ sông Sài Gòn ngay cạnh Địa đạo Củ Chi.',
        open_hours: '7:00-17:00 hàng ngày', cost: 'Miễn phí', best_time: 'Buổi sáng',
        checkin_tip: 'Giữ không gian trang nghiêm và mặc trang phục lịch sự khi dâng hương.',
        points: 60, lat: 11.1400, lng: 106.4650, sort_order: 3 },

      { locality_id: 'quan-4', name: 'Bến Nhà Rồng', slug: 'ben-nha-rong', type: 'culture',
        cover_image: '/images/destinations/ben-nha-rong.jpg',
        description: 'Bảo tàng Hồ Chí Minh - nơi Bác Hồ ra đi tìm đường cứu nước ngày 5/6/1911.',
        highlight: 'Kiến trúc cổ 1863 mang dấu ấn Lưỡng Long Chầu Nguyệt bên ngã ba sông Sài Gòn.',
        story: 'Bến Nhà Rồng là nơi ngày 5/6/1911, người thanh niên Nguyễn Tất Thành lên tàu rời bến cảng Sài Gòn bắt đầu hành trình cứu nước.',
        open_hours: '7:30-11:30, 13:30-17:00 (Thứ 2 nghỉ)', cost: 'Miễn phí / 20.000đ', best_time: 'Sáng (8:00-10:30)',
        checkin_tip: 'Kết hợp đi Waterbus từ Bến Bạch Đằng sang Phường Khánh Hội để ngắm toàn cảnh tòa nhà từ mặt sông.',
        points: 80, lat: 10.7682, lng: 106.7068, sort_order: 1 },
      { locality_id: 'quan-4', name: 'Phố ẩm thực Vĩnh Khánh', slug: 'pho-vinh-khanh', type: 'craft',
        cover_image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Thiên đường ốc và hải sản nướng về đêm - biểu tượng ẩm thực đường phố Phường Khánh Hội.',
        highlight: 'Con phố dài gần 1km sáng rực bếp than hồng với hàng trăm món ốc, sò, cua ghẹ đậm chất Sài Gòn.',
        story: 'Phố Vĩnh Khánh nổi tiếng là thủ phủ ốc và hải sản nướng vỉa hè sôi động nhất Sài Gòn về đêm.',
        open_hours: '17:00-24:00 hàng ngày', cost: '100.000đ-250.000đ/người', best_time: 'Buổi tối (18:30-22:00)',
        checkin_tip: 'Đi nhóm 3-4 người để thưởng thức đa dạng món ốc hương, sò điệp nướng mỡ hành, phá lấu.',
        points: 50, lat: 10.7620, lng: 106.7050, sort_order: 2 },
      { locality_id: 'quan-4', name: 'Cầu Mống', slug: 'cau-mong', type: 'culture',
        cover_image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80',
        description: 'Cây cầu sắt Pháp hơn 130 năm tuổi - điểm ngắm hoàng hôn lãng mạn ven kênh Bến Nghé.',
        highlight: 'Kết cấu vòm cầu thép xanh ngọc cổ điển từ năm 1893, dành riêng cho người đi bộ dạo mát.',
        story: 'Cầu Mống xây dựng năm 1893 bắc qua kênh Bến Nghé nối liền Phường Bến Thành và Phường Khánh Hội, là điểm hẹn hoàng hôn yêu thích của người dân.',
        open_hours: 'Cả ngày', cost: 'Miễn phí', best_time: 'Hoàng hôn (17:15-18:45)',
        checkin_tip: 'Đứng giữa vòm cầu chụp ngược sáng tòa Bitexco lúc mặt trời lặn cực đẹp.',
        points: 50, lat: 10.7710, lng: 106.7040, sort_order: 3 },

      { locality_id: 'thu-duc', name: 'Bảo tàng Áo Dài', slug: 'bao-tang-ao-dai', type: 'culture',
        cover_image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=800&q=80',
        description: 'Không gian di sản tôn vinh tà áo dài Việt giữa khu vườn sông nước yên bình.',
        highlight: 'Hơn 500 mẫu áo dài lịch sử qua các thời kỳ cùng nhà rường cổ, hồ sen và cầu gỗ Nam Bộ.',
        story: 'Bảo tàng Áo Dài tọa lạc giữa cù lao xanh Long Phước, trưng bày hàng trăm bộ áo dài truyền thống và cách tân gắn liền lịch sử dân tộc.',
        open_hours: '8:30-17:30 hàng ngày', cost: '50.000đ-100.000đ/người', best_time: 'Sáng (8:30-11:00)',
        checkin_tip: 'Thuê áo dài tại cổng để chụp bộ ảnh giữa vườn sen và cầu gỗ.',
        points: 70, lat: 10.8300, lng: 106.7700, sort_order: 1 },
      { locality_id: 'thu-duc', name: 'Khu du lịch Suối Tiên', slug: 'suoi-tien', type: 'nature',
        cover_image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
        description: 'Công viên văn hóa giải trí hàng đầu Nam Bộ gắn liền truyền thuyết dân tộc.',
        highlight: 'Biển Tiên Đồng Ngọc Nữ, Suối Tiên Farm công nghệ cao và kết nối trực tiếp tuyến Metro số 1.',
        story: 'Khu du lịch Văn hóa Suối Tiên kết hợp kiến trúc huyền thoại Việt Nam cùng công viên giải trí và nông trại sinh thái.',
        open_hours: '8:00-17:30 hàng ngày', cost: '150.000đ-320.000đ/người', best_time: 'Cả ngày cuối tuần',
        checkin_tip: 'Di chuyển bằng tuyến Metro số 1 dừng ngay ga Đại học Quốc gia - cổng Suối Tiên.',
        points: 60, lat: 10.8650, lng: 106.8000, sort_order: 2 },
      { locality_id: 'thu-duc', name: 'Công viên Bờ sông Thủ Thiêm', slug: 'bo-song-thu-thiem', type: 'nature',
        cover_image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        description: 'Không gian công cộng xanh ven sông - nơi ngắm skyline trung tâm Thành phố và cầu Ba Son tuyệt đẹp.',
        highlight: 'Cánh đồng hoa hướng dương rực rỡ ven sông, cầu đi bộ và tổ hợp cafe acoustic buổi tối.',
        story: 'Công viên Bờ sông Sài Gòn đoạn Thủ Thiêm là điểm hẹn thư giãn đầy sức sống của Phường Thủ Đức nhìn sang trung tâm Phường Bến Thành.',
        open_hours: 'Cả ngày', cost: 'Miễn phí', best_time: 'Chiều muộn & Tối (16:30-21:30)',
        checkin_tip: 'Mang máy ảnh hoặc điện thoại chụp toàn cảnh cầu Ba Son rực sáng từ 18:30.',
        points: 50, lat: 10.7860, lng: 106.7220, sort_order: 3 },
    ];

    const spotStmt = db.prepare(`
      INSERT INTO locality_spots (id, locality_id, name, slug, type, cover_image, description, short_desc, story, highlight, open_hours, cost, best_time, checkin_tip, points, lat, lng, sort_order, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const s of spots) {
      spotStmt.run(uuidv4(), s.locality_id, s.name, s.slug, s.type, s.cover_image, s.description, s.description, s.story || '', s.highlight || '', s.open_hours || '', s.cost || '', s.best_time || '', s.checkin_tip || '', s.points || 50, s.lat || 0, s.lng || 0, s.sort_order || 0);
    }
  }

  // Always ensure Bình Lợi / Bình Chánh signature spots exist with full detail pages
  const binhLoiSpots = [
    {
      locality_id: 'binh-chanh', name: 'Làng Mai Vàng Bình Lợi', slug: 'lang-mai-vang-binh-loi', type: 'craft',
      cover_image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Hoa_mai.jpg?width=900',
      description: 'Thủ phủ mai vàng hơn 600 ha thanh bình giữa ngoại thành TP.HCM - trải nghiệm nhà vườn cùng nghệ nhân bản địa.',
      highlight: 'Vườn mai vàng trải dài ngút ngàn cùng các workshop chăm sóc mai, uống trà vườn và check-in sắc xuân rực rỡ.',
      story: 'Làng nghề trồng mai vàng Xã Bình Lợi là thủ phủ mai vàng lớn nhất TP.HCM với hàng trăm hộ nghệ nhân gắn bó hơn 20 năm, cung ứng mai đẹp đi khắp cả nước mỗi dịp Tết.',
      open_hours: '07:00 - 17:30 hàng ngày', cost: 'Miễn phí tham quan • Trải nghiệm nhà vườn: 60.000đ/người', best_time: 'Sáng sớm (7:00-10:00) hoặc Chiều mát',
      checkin_tip: 'Ghé trò chuyện cùng các nghệ nhân HTX Hoa Mai Vàng Bình Lợi và trải nghiệm thưởng trà ngay tại vườn.',
      points: 80, lat: 10.7536, lng: 106.5055, sort_order: 1
    },
    {
      locality_id: 'binh-chanh', name: 'Chùa Thanh Tâm (Phật Cô Đơn)', slug: 'chua-thanh-tam', type: 'temple',
      cover_image: 'https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=900&q=80',
      description: 'Ngôi cổ tự uy nghiêm với bảo tượng Phật Thích Ca cao lớn giữa khuôn viên xanh mát thanh bình tại Bình Lợi.',
      highlight: 'Bảo tượng Đức Phật Thích Ca uy nghiêm ngoài trời, khuôn viên thiền tịnh rộng lớn và không gian tâm linh đặc biệt linh thiêng.',
      story: 'Chùa Thanh Tâm (quen gọi là Chùa Phật Cô Đơn) tọa lạc tại Xã Bình Lợi, nổi tiếng với bức tượng Phật Thích Ca cao hơn 7m vẫn đứng vững vẹn nguyên qua bao thăng trầm lịch sử.',
      open_hours: '06:00 - 18:00 hàng ngày', cost: 'Miễn phí', best_time: 'Buổi sáng thanh tịnh (6:30-10:00)',
      checkin_tip: 'Mặc trang phục lịch sự, kín đáo; dạo quanh khuôn viên xanh mát và kết hợp ghé Làng Mai Bình Lợi cách đó chỉ vài phút.',
      points: 70, lat: 10.7428, lng: 106.5194, sort_order: 2
    },
    {
      locality_id: 'binh-chanh', name: 'Làng Nhang Lê Minh Xuân', slug: 'lang-nhang-le-minh-xuan', type: 'craft',
      cover_image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80',
      description: 'Làng nghề se nhang truyền thống hơn 90 năm tuổi rực rỡ sắc đỏ vàng dưới nắng ngoại thành.',
      highlight: 'Hàng nghìn bó chân nhang đỏ rực phơi nắng cùng workshop tự tay se nhang thảo mộc thơm dịu cùng nghệ nhân.',
      story: 'Làng nghề se nhang Xã Bình Lợi tồn tại gần một thế kỷ, lưu giữ bí quyết pha bột thảo mộc tự nhiên và là điểm check-in văn hóa làng nghề độc đáo bậc nhất TP.HCM.',
      open_hours: '07:30 - 16:30 hàng ngày', cost: 'Tham quan miễn phí • Workshop se nhang: 50.000đ/người', best_time: 'Sáng nắng đẹp (8:00-11:00)',
      checkin_tip: 'Chọn ngày nắng để chiêm ngưỡng sân phơi nhang rực rỡ và mua nhang trầm thảo mộc chuẩn OCOP tại xưởng.',
      points: 70, lat: 10.7312, lng: 106.5131, sort_order: 3
    },
    {
      locality_id: 'binh-chanh', name: 'Công viên Văn hóa Láng Le - Bàu Cò', slug: 'lang-le-bau-co', type: 'nature',
      cover_image: '/images/destinations/can-gio.jpg',
      description: 'Khu sinh thái xanh rợp bóng cây với hồ nước, di tích lịch sử và ẩm thực đồng quê chuẩn vị miền Tây giữa TP.HCM.',
      highlight: 'Hồ nước trong xanh, đường dạo bộ rợp bóng cây cổ thụ và khu di tích lịch sử Láng Le - Bàu Cò.',
      story: 'Công viên Văn hóa Láng Le - Bàu Cò là lá phổi xanh phía Tây TP.HCM gắn liền chiến thắng lịch sử năm 1948, lý tưởng cho dã ngoại cuối tuần và thưởng thức ẩm thực dân dã.',
      open_hours: '07:00 - 18:00 hàng ngày', cost: 'Miễn phí vào cổng • Ẩm thực vườn: 120.000đ/người', best_time: 'Trưa mát hoặc Chiều (11:00-16:30)',
      checkin_tip: 'Rất hợp làm điểm dừng nghỉ trưa sau buổi sáng tham quan Chùa Thanh Tâm và Làng Mai Bình Lợi.',
      points: 60, lat: 10.7395, lng: 106.5262, sort_order: 4
    }
  ];
  const blStmt = db.prepare(`
    INSERT OR IGNORE INTO locality_spots (id, locality_id, name, slug, type, cover_image, description, short_desc, story, highlight, open_hours, cost, best_time, checkin_tip, points, lat, lng, sort_order, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  for (const s of binhLoiSpots) {
    blStmt.run(uuidv4(), s.locality_id, s.name, s.slug, s.type, s.cover_image, s.description, s.description, s.story, s.highlight, s.open_hours, s.cost, s.best_time, s.checkin_tip, s.points, s.lat, s.lng, s.sort_order);
  }

  const posterCount = get('SELECT COUNT(*) as total FROM locality_posters');
  if (!posterCount || posterCount.total === 0) {
    const posters = [
      { locality_id: 'quan-1', title: 'Phường Bến Thành - Trái tim Sài Gòn', image_url: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1600&q=80', sort_order: 1 },
      { locality_id: 'quan-1', title: 'Di sản kiến trúc & Lịch sử Sài Gòn', image_url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=1200', sort_order: 2 },
      { locality_id: 'can-gio', title: 'Xã Cần Giờ - Lá phổi xanh', image_url: 'https://images.unsplash.com/photo-1476362555312-ab9e108a0b7e?auto=format&fit=crop&w=1600&q=80', sort_order: 1 },
      { locality_id: 'can-gio', title: 'Rừng ngập mặn UNESCO', image_url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80', sort_order: 2 },
      { locality_id: 'cu-chi', title: 'Xã Củ Chi - Đất Thép Thành Đồng', image_url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cu_Chi_Tunnel_Entry_(1).jpg?width=1200', sort_order: 1 },
      { locality_id: 'cu-chi', title: 'Làng nghề truyền thống', image_url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1600&q=80', sort_order: 2 },
      { locality_id: 'quan-4', title: 'Phường Khánh Hội - Lịch sử & Ẩm thực', image_url: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1600&q=80', sort_order: 1 },
      { locality_id: 'thu-duc', title: 'Phường Thủ Đức - Đô thị sáng tạo', image_url: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1600&q=80', sort_order: 1 },
      { locality_id: 'thu-duc', title: 'Skyline hiện đại bên sông Sài Gòn', image_url: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1600&q=80', sort_order: 2 },
    ];
    const pStmt = db.prepare(`INSERT INTO locality_posters (id, locality_id, title, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)`);
    for (const p of posters) pStmt.run(uuidv4(), p.locality_id, p.title, p.image_url, p.sort_order);
  }

  const revCount = get('SELECT COUNT(*) as total FROM locality_reviews');
  if (!revCount || revCount.total === 0) {
    const reviews = [
      { locality_id: 'quan-1', full_name: 'Nguyễn Minh Anh', rating: 5, content: 'Phường Bến Thành về đêm thật sự lung linh! Phố đi bộ Nguyễn Huệ đông vui, nhạc nước rất đẹp. Chợ Bến Thành mua được nhiều quà lưu niệm giá tốt.', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80', images: ['https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=800&q=80'] },
      { locality_id: 'quan-1', full_name: 'Trần Hữu Phúc', rating: 5, content: 'Lần đầu vào Dinh Độc Lập, cảm giác xúc động lắm. Lịch sử hào hùng được lưu giữ rất tốt. Rất đáng trải nghiệm!', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80', images: ['https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=800'] },
      { locality_id: 'can-gio', full_name: 'Lê Thu Hương', rating: 5, content: 'Rừng ngập mặn Cần Giờ đẹp không tưởng! Đi xuồng len lỏi qua các kênh rạch, nghe tiếng chim chóc, cảm giác chữa lành vô cùng.', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&q=80', images: ['/images/destinations/can-gio.jpg'] },
      { locality_id: 'can-gio', full_name: 'Phạm Quốc Bảo', rating: 5, content: 'Đảo Khỉ rất thú vị cho gia đình có trẻ nhỏ. Biển 30/4 tắm mát, hải sản chợ Hàng Dương tươi rói!', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80', images: ['https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80'] },
      { locality_id: 'cu-chi', full_name: 'Võ Thị Thanh Mai', rating: 5, content: 'Chui địa đạo xong mới thấm hết sự phi thường của cha ông. Làng bánh tráng Phú Hòa Đông rất thân thiện và mộc mạc.', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80', images: ['https://commons.wikimedia.org/wiki/Special:FilePath/Cu_Chi_Tunnel_Entry_(1).jpg?width=800'] },
      { locality_id: 'quan-4', full_name: 'Huỳnh Thanh Tâm', rating: 5, content: 'Sáng thăm Bến Nhà Rồng, chiều ngắm hoàng hôn Cầu Mống rồi tối ăn hải sản nướng Vĩnh Khánh - lịch trình Phường Khánh Hội quá tuyệt!', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&q=80', images: ['/images/destinations/ben-nha-rong.jpg'] },
      { locality_id: 'thu-duc', full_name: 'Ngô Gia Hân', rating: 5, content: 'Bảo tàng Áo Dài quá thơ mộng, chiều sang Công viên Bờ sông Thủ Thiêm ngắm skyline Sài Gòn cực chill!', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80', images: ['https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=800&q=80'] },
    ];
    const rStmt = db.prepare(`INSERT INTO locality_reviews (id, locality_id, full_name, avatar, rating, content, images_json, likes_count, comments_count, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`);
    for (const r of reviews) rStmt.run(uuidv4(), r.locality_id, r.full_name, r.avatar, r.rating, r.content, JSON.stringify(r.images || []), Math.floor(Math.random() * 25) + 12, Math.floor(Math.random() * 5) + 1);
  }
}

// ─── Seed Shops & Events for all 5 localities ─────────────────────
function seedShopsAndEvents() {
  const shopCount = get('SELECT COUNT(*) as total FROM locality_shops');
  if (!shopCount || shopCount.total === 0) {
    const shops = [
      { locality_id: 'quan-1', destination_name: 'Chợ Bến Thành', destination_slug: 'cho-ben-thanh', title: 'Cà Phê Phin Truyền Thống Sài Gòn (Hộp Quà 250g)', description: 'Cà phê rang xay đậm vị phương Nam, tặng kèm phin nhôm chuẩn gu Sài Gòn xưa.', price: 185000, duration: 'Hộp quà 250g', image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=700&q=80', sort_order: 1 },
      { locality_id: 'quan-1', destination_name: 'Dinh Độc Lập', destination_slug: 'dinh-doc-lap', title: 'Tour Đi Bộ Di Sản Sài Gòn 300 Năm (Cùng HDV)', description: 'Hành trình 3 tiếng qua Nhà thờ Đức Bà, Bưu điện, Dinh Độc Lập và Phố Nguyễn Huệ.', price: 390000, duration: '3 giờ trải nghiệm', image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=700', sort_order: 2 },
      { locality_id: 'quan-1', destination_name: 'Chợ Bến Thành', destination_slug: 'cho-ben-thanh', title: 'Tranh Sơn Mài & Thủ Công Mỹ Nghệ Sài Gòn', description: 'Sản phẩm thủ công vẽ tay họa tiết Bến Thành & Nhà thờ Đức Bà tinh xảo.', price: 650000, duration: 'Khung 30x40cm', image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ch%E1%BB%A3_B%E1%BA%BFn_Th%C3%A0nh,_2015.jpg?width=700', sort_order: 3 },
      { locality_id: 'quan-1', destination_name: 'Phố đi bộ Nguyễn Huệ', destination_slug: 'pho-di-bo-nguyen-hue', title: 'Workshop Pha Chế Cà Phê Trứng & Cà Phê Muối', description: 'Tự tay pha chế ly cà phê đặc sản Sài Gòn cùng Barista bản địa tại Phường Bến Thành.', price: 250000, duration: '90 phút', image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=700&q=80', sort_order: 4 },

      { locality_id: 'can-gio', destination_name: 'Rừng ngập mặn Cần Giờ', destination_slug: 'rung-ngap-man', title: 'Mật Ong Rừng Ngập Mặn Cần Giờ Nguyên Chất (OCOP 4★)', description: 'Mật ong hoa đước, hoa mắm khai thác tự nhiên trong vùng đệm Khu Dự trữ Sinh quyển.', price: 320000, duration: 'Chai 500ml', image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Honey_from_jar.jpg?width=700', sort_order: 1 },
      { locality_id: 'can-gio', destination_name: 'Biển 30/4', destination_slug: 'bien-30-4', title: 'Khô Cá Dứa Một Nắng Cần Giờ Chính Gốc', description: 'Cá dứa thiên nhiên phơi 1 nắng gắt vùng biển Cần Giờ, thịt béo thơm, đóng gói hút chân không.', price: 540000, duration: 'Túi 1kg', image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=700&q=80', sort_order: 2 },
      { locality_id: 'can-gio', destination_name: 'Rừng ngập mặn Cần Giờ', destination_slug: 'rung-ngap-man', title: 'Tổ Yến Tinh Chế Cần Giờ Cao Cấp (OCOP 5★)', description: 'Yến sào nguyên chất vùng biển đảo Cần Giờ, giữ trọn vi chất tự nhiên.', price: 1850000, duration: 'Hộp 50g', image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=700&q=80', sort_order: 3 },
      { locality_id: 'can-gio', destination_name: 'Chiến khu Rừng Sác', destination_slug: 'chien-khu-rung-sac', title: 'Combo Cano Thăm Chiến Khu Rừng Sác & Đảo Khỉ', description: 'Trải nghiệm đi cano rẽ sóng xuyên rừng ngập mặn cùng hướng dẫn viên địa phương.', price: 450000, duration: 'Nửa ngày', image: '/images/destinations/can-gio.jpg', sort_order: 4 },

      { locality_id: 'cu-chi', destination_name: 'Làng bánh tráng Phú Hòa Đông', destination_slug: 'lang-banh-trang', title: 'Bánh Tráng Phú Hòa Đông Củ Chi (OCOP 5★)', description: 'Bánh tráng dẻo truyền thống phơi sương tự nhiên từ gạo tẻ đặc sản Củ Chi.', price: 85000, duration: 'Combo 5 xấp', image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Vietnamese_%22banh_trang_tron%22.JPG?width=700', sort_order: 1 },
      { locality_id: 'cu-chi', destination_name: 'Làng bánh tráng Phú Hòa Đông', destination_slug: 'lang-banh-trang', title: 'Workshop Trải Nghiệm Tráng Bánh Cùng Nghệ Nhân', description: 'Trực tiếp tráng bánh trên khuôn vải, phơi bánh và thưởng thức đặc sản bò tơ Củ Chi.', price: 195000, duration: '2 giờ', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=700&q=80', sort_order: 2 },
      { locality_id: 'cu-chi', destination_name: 'Địa đạo Củ Chi', destination_slug: 'dia-dao-cu-chi', title: 'Set Quà Khoai Mì Muối Mè & Trà Thảo Mộc Đất Thép', description: 'Hương vị dân dã gắn liền với vùng căn cứ địa đạo huyền thoại.', price: 120000, duration: 'Set 2 người', image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80', sort_order: 3 },
      { locality_id: 'cu-chi', destination_name: 'Địa đạo Củ Chi', destination_slug: 'dia-dao-cu-chi', title: 'Vé Trải Nghiệm Nông Trại Xanh & Địa Đạo Cả Ngày', description: 'Kết hợp tham quan lịch sử buổi sáng và hái rau sạch VietGAP buổi chiều.', price: 350000, duration: '1 ngày', image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cu_Chi_Tunnel_Entry_(1).jpg?width=700', sort_order: 4 },

      { locality_id: 'quan-4', destination_name: 'Phố ẩm thực Vĩnh Khánh', destination_slug: 'pho-vinh-khanh', title: 'Food Tour Đêm Phố Ốc Vĩnh Khánh (5 Món Đỉnh)', description: 'Trải nghiệm 5 quán ốc - hải sản nổi tiếng nhất Phường Khánh Hội cùng thổ địa sành ăn.', price: 320000, duration: '2.5 giờ tối', image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80', sort_order: 1 },
      { locality_id: 'quan-4', destination_name: 'Bến Nhà Rồng', destination_slug: 'ben-nha-rong', title: 'Sách Ảnh & Mô Hình Bến Nhà Rồng Lưu Niệm', description: 'Ấn phẩm ký sự lịch sử Bến Nhà Rồng - Sài Gòn xưa in màu sắc nét.', price: 240000, duration: 'Ấn phẩm lưu niệm', image: '/images/destinations/ben-nha-rong.jpg', sort_order: 2 },
      { locality_id: 'quan-4', destination_name: 'Phố ẩm thực Vĩnh Khánh', destination_slug: 'pho-vinh-khanh', title: 'Muối Ớt Xanh & Sốt Chấm Hải Sản Gia Truyền Khánh Hội', description: 'Công thức nước chấm đặc trưng tạo nên thương hiệu phố ẩm thực Vĩnh Khánh.', price: 75000, duration: 'Combo 2 chai', image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=700&q=80', sort_order: 3 },
      { locality_id: 'quan-4', destination_name: 'Cầu Mống', destination_slug: 'cau-mong', title: 'Vé Waterbus Sông Sài Gòn & Ngắm Hoàng Hôn Cầu Mống', description: 'Trải nghiệm du ngoạn sông Sài Gòn kết thúc bằng check-in Cầu Mống lên đèn.', price: 150000, duration: '2 giờ chiều', image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=700&q=80', sort_order: 4 },

      { locality_id: 'thu-duc', destination_name: 'Bảo tàng Áo Dài', destination_slug: 'bao-tang-ao-dai', title: 'Thuê Áo Dài Truyền Thống & Chụp Ảnh Vườn Sen', description: 'Trọn bộ áo dài lụa thiết kế kèm phụ kiện nón lá trong khuôn viên Bảo tàng Áo Dài.', price: 220000, duration: 'Cả buổi', image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=700&q=80', sort_order: 1 },
      { locality_id: 'thu-duc', destination_name: 'Bảo tàng Áo Dài', destination_slug: 'bao-tang-ao-dai', title: 'Khăn Lụa Vẽ Hoa Sen Thủ Công Phường Thủ Đức', description: 'Lụa tơ tằm mềm mịn vẽ tay họa tiết sen, phù hợp làm quà tặng ngoại giao.', price: 480000, duration: 'Hộp quà cao cấp', image: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=700&q=80', sort_order: 2 },
      { locality_id: 'thu-duc', destination_name: 'Khu du lịch Suối Tiên', destination_slug: 'suoi-tien', title: 'Combo Vé Trọn Gói Công Viên & Suối Tiên Farm', description: 'Vào cổng, tham quan vườn nho mẫu đơn - sung Mỹ hái tại vườn và Biển Tiên Đồng.', price: 360000, duration: '1 ngày', image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=700&q=80', sort_order: 3 },
      { locality_id: 'thu-duc', destination_name: 'Công viên Bờ sông Thủ Thiêm', destination_slug: 'bo-song-thu-thiem', title: 'Trà Sen & Bánh Mứt Thủ Công Ven Sông', description: 'Thưởng trà chiều phong vị Việt nhìn ngắm toàn cảnh thành phố bên bờ Thủ Thiêm.', price: 165000, duration: 'Set 2 khách', image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80', sort_order: 4 },
    ];
    const sStmt = db.prepare(`INSERT INTO locality_shops (id, locality_id, destination_name, destination_slug, title, description, price, duration, image, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`);
    for (const s of shops) sStmt.run(uuidv4(), s.locality_id, s.destination_name, s.destination_slug, s.title, s.description, s.price, s.duration, s.image, s.sort_order);
  }

  const eventCount = get('SELECT COUNT(*) as total FROM locality_events');
  if (!eventCount || eventCount.total === 0) {
    const events = [
      { locality_id: 'quan-1', title: 'Lễ Hội Ánh Sáng & Nhạc Nước Phố Đi Bộ Nguyễn Huệ', description: 'Trình diễn ánh sáng nghệ thuật 3D mapping kết hợp âm nhạc dân tộc đương đại trước trụ sở UBND TP.HCM và trục đại lộ Nguyễn Huệ.', image: 'https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?auto=format&fit=crop&w=1000&q=80', location: 'Phố đi bộ Nguyễn Huệ, Phường Bến Thành', event_date: '2026-12-20T19:30:00', is_featured: 1, sort_order: 1 },
      { locality_id: 'quan-1', title: 'Triển Lãm Ký Ức Sài Gòn 300 Năm tại Dinh Độc Lập', description: 'Trưng bày bộ ảnh tư liệu quý và tour thuyết minh đặc biệt về kiến trúc đô thị di sản trung tâm Sài Gòn.', image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=900', location: 'Dinh Độc Lập, Phường Bến Thành', event_date: '2026-12-28T08:30:00', is_featured: 0, sort_order: 2 },
      { locality_id: 'quan-1', title: 'Ngày Hội Cà Phê & Thủ Công Mỹ Nghệ Chợ Bến Thành', description: 'Thưởng thức miễn phí các dòng cà phê rang xay đặc sản và trình diễn nghề thủ công ngay cửa Nam chợ.', image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ch%E1%BB%A3_B%E1%BA%BFn_Th%C3%A0nh,_2015.jpg?width=900', location: 'Chợ Bến Thành, Phường Bến Thành', event_date: '2027-01-05T09:00:00', is_featured: 0, sort_order: 3 },

      { locality_id: 'can-gio', title: 'Lễ Hội Nghinh Ông Cần Giờ - Di Sản Văn Hóa Biển', description: 'Lễ hội truyền thống lớn nhất của ngư dân Cần Giờ với đoàn thuyền nghinh Ông ra khơi rực rỡ cờ hoa.', image: '/images/destinations/can-gio.jpg', location: 'Xã Cần Giờ, TP.HCM', event_date: '2026-12-24T07:00:00', is_featured: 1, sort_order: 1 },
      { locality_id: 'can-gio', title: 'Ngày Hội Du Lịch Sinh Thái Rừng Ngập Mặn & Mật Ong OCOP', description: 'Trải nghiệm chèo xuồng xuyên rừng đước, tham quan trại ong mật thiên nhiên và thưởng thức đặc sản vùng biển.', image: 'https://images.unsplash.com/photo-1476362555312-ab9e108a0b7e?auto=format&fit=crop&w=900&q=80', location: 'KDL Sinh thái Vàm Sát, Xã Bình Khánh', event_date: '2027-01-03T08:00:00', is_featured: 0, sort_order: 2 },
      { locality_id: 'can-gio', title: 'Đêm Acoustic & Ẩm Thực Hải Sản Biển 30/4', description: 'Không gian âm nhạc bên bờ biển gió lộng kết hợp các gian hàng hải sản tươi sống của ngư dân.', image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80', location: 'Bãi biển 30/4, Xã Cần Giờ', event_date: '2027-01-12T17:30:00', is_featured: 0, sort_order: 3 },

      { locality_id: 'cu-chi', title: 'Ngày Hội Về Nguồn Đất Thép & Trình Diễn Bếp Hoàng Cầm', description: 'Hành trình trải nghiệm lịch sử đặc biệt tại khu di tích Địa đạo Củ Chi kết hợp giao lưu văn nghệ truyền thống.', image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cu_Chi_Tunnel_Entry_(1).jpg?width=900', location: 'Địa đạo Bến Dược, Xã Củ Chi', event_date: '2026-12-22T08:00:00', is_featured: 1, sort_order: 1 },
      { locality_id: 'cu-chi', title: 'Liên Hoan Làng Nghề Bánh Tráng Phú Hòa Đông', description: 'Cuộc thi tráng bánh tráng nhanh - mỏng - đều cùng gian hàng 100+ đặc sản OCOP vùng ngoại thành.', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80', location: 'Xã Phú Hòa Đông, TP.HCM', event_date: '2027-01-04T07:30:00', is_featured: 0, sort_order: 2 },
      { locality_id: 'cu-chi', title: 'Phiên Chợ Nông Sản Xanh & Vườn Lan Củ Chi', description: 'Kết nối du khách tham quan các nông trại sinh thái công nghệ cao và hoa kiểng đặc sắc.', image: 'https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=900&q=80', location: 'Trung tâm Nông nghiệp Xanh Củ Chi', event_date: '2027-01-15T08:00:00', is_featured: 0, sort_order: 3 },

      { locality_id: 'quan-4', title: 'Tuần Lễ Văn Hóa Lịch Sử & Sông Nước Bến Nhà Rồng', description: 'Chuỗi hoạt động triển lãm ảnh tư liệu, biểu diễn đờn ca tài tử và tham quan chuyên đề trên bờ sông Sài Gòn.', image: '/images/destinations/ben-nha-rong.jpg', location: 'Bến Nhà Rồng, Phường Khánh Hội', event_date: '2026-12-21T08:30:00', is_featured: 1, sort_order: 1 },
      { locality_id: 'quan-4', title: 'Lễ Hội Ẩm Thực Đường Phố Vĩnh Khánh Về Đêm', description: 'Ưu đãi đặc biệt tại 30+ gian hàng ốc & hải sản nướng nổi tiếng cùng biểu diễn nhạc đường phố.', image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80', location: 'Phố ẩm thực Vĩnh Khánh, Phường Khánh Hội', event_date: '2026-12-30T18:00:00', is_featured: 0, sort_order: 2 },
      { locality_id: 'quan-4', title: 'Đêm Đèn Hoa Đăng & Acoustic Trên Cầu Mống', description: 'Không gian âm nhạc nhẹ nhàng bên dòng kênh Bến Nghé lung linh ánh đèn phố thị.', image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=900&q=80', location: 'Cầu Mống, Phường Khánh Hội', event_date: '2027-01-08T18:30:00', is_featured: 0, sort_order: 3 },

      { locality_id: 'thu-duc', title: 'Lễ Hội Áo Dài & Di Sản Phương Nam Phường Thủ Đức', description: 'Trình diễn bộ sưu tập áo dài truyền thống qua 3 thế kỷ trong không gian vườn nhiệt đới bên sông.', image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=900&q=80', location: 'Bảo tàng Áo Dài, Phường Thủ Đức', event_date: '2026-12-26T09:00:00', is_featured: 1, sort_order: 1 },
      { locality_id: 'thu-duc', title: 'Festival Trái Cây & Vườn Sinh Thái Suối Tiên Farm', description: 'Trải nghiệm hái trái cây sạch ngay tại vườn giữa lòng đô thị sáng tạo cùng hàng loạt show diễn dân gian.', image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=900&q=80', location: 'KDL Suối Tiên, Phường Thủ Đức', event_date: '2027-01-02T08:00:00', is_featured: 0, sort_order: 2 },
      { locality_id: 'thu-duc', title: 'Đêm Nhạc Riverfest Công Viên Bờ Sông Thủ Thiêm', description: 'Lễ hội âm nhạc ngoài trời, thả diều nghệ thuật và không gian chợ phiên cuối tuần bên sông Sài Gòn.', image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80', location: 'Công viên Bờ sông Thủ Thiêm', event_date: '2027-01-10T17:00:00', is_featured: 0, sort_order: 3 },
    ];
    const eStmt = db.prepare(`INSERT INTO locality_events (id, locality_id, title, description, image, location, event_date, is_featured, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`);
    for (const ev of events) eStmt.run(uuidv4(), ev.locality_id, ev.title, ev.description, ev.image, ev.location, ev.event_date, ev.is_featured, ev.sort_order);
  }
}

// ─── Safe Image Asset Fixup for Existing DBs ─────────────────────
function migrateMicrositeAssets() {
  try {
    run(`UPDATE locality_spots SET cover_image = ? WHERE locality_id = 'quan-1' AND slug = 'dinh-doc-lap' AND cover_image LIKE '%photo-1555921015%'`,
      ['https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=1000']);
    run(`UPDATE locality_spots SET cover_image = ? WHERE locality_id = 'quan-1' AND slug = 'cho-ben-thanh' AND cover_image LIKE '%photo-1562602833%'`,
      ['https://commons.wikimedia.org/wiki/Special:FilePath/Ch%E1%BB%A3_B%E1%BA%BFn_Th%C3%A0nh,_2015.jpg?width=900']);
    run(`UPDATE locality_posters SET image_url = ?, title = ? WHERE locality_id = 'quan-1' AND image_url LIKE '%photo-1555921015%'`,
      ['https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=1200', 'Di sản kiến trúc & Lịch sử Sài Gòn']);
    run(`UPDATE locality_spots SET highlight = 'Điểm dừng chân văn hóa - trải nghiệm đặc sắc không thể bỏ qua tại địa phương.' WHERE highlight IS NULL OR highlight = ''`);
    run(`UPDATE locality_spots SET short_desc = description WHERE short_desc IS NULL OR short_desc = ''`);
  } catch (e) { /* ignore */ }
}

// ─── Query Functions ──────────────────────────────────────────────
function getLocalityBySlug(slug) {
  return get('SELECT * FROM localities WHERE id = ? AND is_active = 1', [slug]);
}

function getLocalityPosters(localityId) {
  return all('SELECT * FROM locality_posters WHERE locality_id = ? AND is_active = 1 ORDER BY sort_order ASC', [localityId]);
}

function getLocalitySpots(localityId, type, q) {
  let sql = 'SELECT * FROM locality_spots WHERE locality_id = ? AND is_active = 1';
  const params = [localityId];
  if (type && type !== 'all') {
    sql += ' AND type = ?';
    params.push(type);
  }
  if (q && q.trim()) {
    sql += ' AND (LOWER(name) LIKE ? OR LOWER(description) LIKE ?)';
    const like = `%${q.trim().toLowerCase()}%`;
    params.push(like, like);
  }
  sql += ' ORDER BY sort_order ASC';
  return all(sql, params);
}

function getSpotBySlug(localityId, spotSlug) {
  return get('SELECT * FROM locality_spots WHERE locality_id = ? AND slug = ? AND is_active = 1', [localityId, spotSlug]);
}

function getSpotById(spotId) {
  return get('SELECT * FROM locality_spots WHERE id = ? AND is_active = 1', [spotId]);
}

function getLocalityEvents(localityId) {
  return all('SELECT * FROM locality_events WHERE locality_id = ? AND is_active = 1 ORDER BY is_featured DESC, sort_order ASC, event_date ASC', [localityId]);
}

function getEventById(localityId, eventId) {
  return get('SELECT * FROM locality_events WHERE id = ? AND locality_id = ? AND is_active = 1', [eventId, localityId]);
}

function getLocalityShops(localityId, q) {
  let sql = "SELECT * FROM locality_shops WHERE locality_id = ? AND is_active = 1 AND (approval_status = 'approved' OR approval_status IS NULL OR approval_status = '')";
  const params = [localityId];
  if (q && q.trim()) {
    sql += ' AND (LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(destination_name) LIKE ?)';
    const like = `%${q.trim().toLowerCase()}%`;
    params.push(like, like, like);
  }
  sql += ' ORDER BY sort_order ASC, created_at DESC';
  return all(sql, params);
}

function getShopById(localityId, shopId) {
  return get("SELECT * FROM locality_shops WHERE id = ? AND locality_id = ? AND is_active = 1 AND (approval_status = 'approved' OR approval_status IS NULL OR approval_status = '')", [shopId, localityId]);
}

function createShopBooking({ localityId, shopId, visitorKey, fullName, phone, quantity, bookingDate, note }) {
  const id = uuidv4();
  run(
    `INSERT INTO locality_shop_bookings (id, locality_id, shop_id, visitor_key, full_name, phone, quantity, booking_date, note, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')`,
    [id, localityId, shopId, visitorKey, fullName, phone || '', quantity || 1, bookingDate || '', note || '']
  );
  return id;
}

function getVisitorShopBookings(localityId, visitorKey) {
  return all(`
    SELECT b.*, s.title as shop_title, s.image as shop_image, s.price as shop_price, s.destination_name
    FROM locality_shop_bookings b
    JOIN locality_shops s ON s.id = b.shop_id
    WHERE b.locality_id = ? AND b.visitor_key = ?
    ORDER BY b.created_at DESC
  `, [localityId, visitorKey]);
}

function cancelShopBooking(bookingId, visitorKey) {
  return run(`UPDATE locality_shop_bookings SET status = 'cancelled' WHERE id = ? AND visitor_key = ?`, [bookingId, visitorKey]);
}

function getLocalityReviews(localityId, limit = 20, visitorKey = '') {
  const rows = all(`
    SELECT r.*, s.name as destination_name, s.slug as destination_slug
    FROM locality_reviews r
    LEFT JOIN locality_spots s ON s.id = r.spot_id
    WHERE r.locality_id = ? AND r.is_active = 1
    ORDER BY r.created_at DESC LIMIT ?
  `, [localityId, limit]);

  return rows.map((r) => {
    const likedRow = visitorKey ? get('SELECT id FROM locality_review_likes WHERE review_id = ? AND visitor_key = ?', [r.id, visitorKey]) : null;
    const comments = all('SELECT * FROM locality_review_comments WHERE review_id = ? ORDER BY created_at ASC', [r.id]);
    return {
      ...r,
      images: r.images_json,
      has_liked: Boolean(likedRow),
      comments
    };
  });
}

function createReview({ locality_id, spot_id, visitor_key, full_name, avatar, rating, content, images }) {
  const id = uuidv4();
  run(
    `INSERT INTO locality_reviews (id, locality_id, spot_id, visitor_key, full_name, avatar, rating, content, images_json, likes_count, comments_count, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 1)`,
    [id, locality_id, spot_id || null, visitor_key || '', full_name, avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80', rating || 5, content, JSON.stringify(images || [])]
  );
  return get('SELECT * FROM locality_reviews WHERE id = ?', [id]);
}

function toggleReviewLike(reviewId, visitorKey) {
  const existing = get('SELECT id FROM locality_review_likes WHERE review_id = ? AND visitor_key = ?', [reviewId, visitorKey]);
  if (existing) {
    run('DELETE FROM locality_review_likes WHERE id = ?', [existing.id]);
    run('UPDATE locality_reviews SET likes_count = MAX(0, likes_count - 1) WHERE id = ?', [reviewId]);
    const row = get('SELECT likes_count FROM locality_reviews WHERE id = ?', [reviewId]);
    return { liked: false, likes_count: row ? row.likes_count : 0 };
  }
  run('INSERT INTO locality_review_likes (id, review_id, visitor_key) VALUES (?, ?, ?)', [uuidv4(), reviewId, visitorKey]);
  run('UPDATE locality_reviews SET likes_count = likes_count + 1 WHERE id = ?', [reviewId]);
  const row = get('SELECT likes_count FROM locality_reviews WHERE id = ?', [reviewId]);
  return { liked: true, likes_count: row ? row.likes_count : 1 };
}

function addReviewComment(reviewId, visitorKey, fullName, avatar, content, isAdminReply = false) {
  const id = uuidv4();
  run(
    `INSERT INTO locality_review_comments (id, review_id, visitor_key, full_name, avatar, content, is_admin_reply) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, reviewId, visitorKey || '', fullName, avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80', content, isAdminReply ? 1 : 0]
  );
  run('UPDATE locality_reviews SET comments_count = comments_count + 1 WHERE id = ?', [reviewId]);
  return get('SELECT * FROM locality_review_comments WHERE id = ?', [id]);
}

function deleteReview(reviewId, visitorKey) {
  const r = get('SELECT id, visitor_key FROM locality_reviews WHERE id = ?', [reviewId]);
  if (!r) return false;
  if (visitorKey && r.visitor_key && r.visitor_key !== visitorKey) return false;
  run('DELETE FROM locality_review_likes WHERE review_id = ?', [reviewId]);
  run('DELETE FROM locality_review_comments WHERE review_id = ?', [reviewId]);
  run('DELETE FROM locality_reviews WHERE id = ?', [reviewId]);
  return true;
}

function getSpotInteraction(spotId, visitorKey) {
  const spot = get('SELECT likes_base FROM locality_spots WHERE id = ?', [spotId]);
  const baseLikes = spot ? (spot.likes_base || 18) : 18;
  const extraLikes = get('SELECT COUNT(*) as total FROM locality_spot_interactions WHERE spot_id = ? AND liked = 1', [spotId]);
  const userRow = visitorKey ? get('SELECT liked, saved FROM locality_spot_interactions WHERE spot_id = ? AND visitor_key = ?', [spotId, visitorKey]) : null;
  return {
    totalLikes: baseLikes + (extraLikes ? extraLikes.total : 0),
    hasLiked: Boolean(userRow && userRow.liked),
    hasSaved: Boolean(userRow && userRow.saved)
  };
}

function toggleSpotLike(spotId, visitorKey) {
  const existing = get('SELECT * FROM locality_spot_interactions WHERE spot_id = ? AND visitor_key = ?', [spotId, visitorKey]);
  if (existing) {
    const newVal = existing.liked ? 0 : 1;
    run('UPDATE locality_spot_interactions SET liked = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [newVal, existing.id]);
  } else {
    run('INSERT INTO locality_spot_interactions (id, spot_id, visitor_key, liked, saved) VALUES (?, ?, ?, 1, 0)', [uuidv4(), spotId, visitorKey]);
  }
  return getSpotInteraction(spotId, visitorKey);
}

function toggleSpotSave(spotId, visitorKey) {
  const existing = get('SELECT * FROM locality_spot_interactions WHERE spot_id = ? AND visitor_key = ?', [spotId, visitorKey]);
  if (existing) {
    const newVal = existing.saved ? 0 : 1;
    run('UPDATE locality_spot_interactions SET saved = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [newVal, existing.id]);
  } else {
    run('INSERT INTO locality_spot_interactions (id, spot_id, visitor_key, liked, saved) VALUES (?, ?, ?, 0, 1)', [uuidv4(), spotId, visitorKey]);
  }
  return getSpotInteraction(spotId, visitorKey);
}

function getVisitorJourneys(localityId, visitorKey) {
  const rows = all('SELECT * FROM locality_journeys WHERE locality_id = ? AND visitor_key = ? ORDER BY created_at DESC', [localityId, visitorKey]);
  return rows.map((j) => {
    let stops = [];
    try { stops = JSON.parse(j.stops_json || '[]'); } catch (e) { stops = []; }
    return { ...j, stops };
  });
}

function createOrGenerateJourney({ localityId, visitorKey, vibe, duration, pace, spotIds }) {
  const allSpots = getLocalitySpots(localityId);
  let chosen = [];
  if (Array.isArray(spotIds) && spotIds.length > 0) {
    chosen = allSpots.filter(s => spotIds.includes(s.id));
  } else {
    const matching = vibe && vibe !== 'all' ? allSpots.filter(s => s.type === vibe) : allSpots;
    const rest = allSpots.filter(s => !matching.some(m => m.id === s.id));
    const maxStops = duration === 'half' ? 2 : (duration === '2days' ? Math.min(allSpots.length, 6) : Math.min(allSpots.length, 4));
    chosen = [...matching, ...rest].slice(0, maxStops);
  }
  const slots = ['08:00 Sáng', '10:30 Trưa', '14:30 Chiều', '17:30 Hoàng hôn', '19:30 Tối', '08:30 Ngày 2'];
  const stops = chosen.map((s, idx) => ({
    spot_id: s.id,
    slug: s.slug,
    name: s.name,
    type: s.type,
    cover_image: s.cover_image,
    description: s.description,
    time_slot: slots[idx] || 'Linh hoạt',
    completed: false
  }));

  const vibeTitles = {
    nature: 'Hành trình Xanh & Sinh thái',
    culture: 'Hành trình Di sản & Văn hóa',
    temple: 'Hành trình Tâm linh An yên',
    craft: 'Hành trình Làng nghề & Ẩm thực',
    explore: 'Hành trình Khám phá Toàn diện'
  };

  const id = uuidv4();
  const title = vibeTitles[vibe] || 'Hành trình Cá nhân hóa';
  run(
    `INSERT INTO locality_journeys (id, locality_id, visitor_key, title, vibe, duration, pace, stops_json, is_locked) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [id, localityId, visitorKey, title, vibe || 'explore', duration || '1 ngày', pace || 'balanced', JSON.stringify(stops)]
  );
  return get('SELECT * FROM locality_journeys WHERE id = ?', [id]);
}

function addSpotToActiveJourney(localityId, visitorKey, spotId) {
  const spot = getSpotById(spotId);
  if (!spot) return null;
  const journeys = getVisitorJourneys(localityId, visitorKey);
  if (journeys.length === 0) {
    return createOrGenerateJourney({ localityId, visitorKey, vibe: spot.type || 'explore', duration: '1 ngày', spotIds: [spot.id] });
  }
  const latest = journeys[0];
  if (latest.stops.some(st => st.spot_id === spot.id)) return latest;
  latest.stops.push({
    spot_id: spot.id,
    slug: spot.slug,
    name: spot.name,
    type: spot.type,
    cover_image: spot.cover_image,
    description: spot.description,
    time_slot: 'Bổ sung tự chọn',
    completed: false
  });
  run('UPDATE locality_journeys SET stops_json = ? WHERE id = ?', [JSON.stringify(latest.stops), latest.id]);
  return latest;
}

function toggleJourneyLock(journeyId, visitorKey) {
  const j = get('SELECT * FROM locality_journeys WHERE id = ? AND visitor_key = ?', [journeyId, visitorKey]);
  if (!j) return null;
  const newLock = j.is_locked ? 0 : 1;
  run('UPDATE locality_journeys SET is_locked = ? WHERE id = ?', [newLock, journeyId]);
  return { is_locked: Boolean(newLock) };
}

function toggleJourneyStopComplete(journeyId, visitorKey, spotId) {
  const j = get('SELECT * FROM locality_journeys WHERE id = ? AND visitor_key = ?', [journeyId, visitorKey]);
  if (!j) return null;
  let stops = [];
  try { stops = JSON.parse(j.stops_json || '[]'); } catch (e) { stops = []; }
  stops = stops.map(st => st.spot_id === spotId ? { ...st, completed: !st.completed } : st);
  run('UPDATE locality_journeys SET stops_json = ? WHERE id = ?', [JSON.stringify(stops), journeyId]);
  return stops;
}

function deleteJourney(journeyId, visitorKey) {
  return run('DELETE FROM locality_journeys WHERE id = ? AND visitor_key = ?', [journeyId, visitorKey]);
}

function performCheckin({ localityId, spotSlugOrId, visitorKey, fullName, lat, lng }) {
  const spot = get('SELECT * FROM locality_spots WHERE locality_id = ? AND (slug = ? OR id = ?) AND is_active = 1', [localityId, spotSlugOrId, spotSlugOrId]);
  if (!spot) return { success: false, message: 'Không tìm thấy địa điểm khớp với mã QR này.' };

  const existing = get('SELECT * FROM locality_checkins WHERE locality_id = ? AND spot_id = ? AND visitor_key = ?', [localityId, spot.id, visitorKey]);
  if (existing) {
    return { success: true, already: true, spot, pointsEarned: 0, message: `Bạn đã check-in tại "${spot.name}" trước đó rồi!` };
  }

  const pts = spot.points || 50;
  run(
    `INSERT INTO locality_checkins (id, locality_id, spot_id, visitor_key, full_name, points, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [uuidv4(), localityId, spot.id, visitorKey, fullName || 'Du khách', pts, lat || spot.lat || 0, lng || spot.lng || 0]
  );
  run('UPDATE locality_visitors SET xp = xp + ? WHERE id = ?', [pts, visitorKey]);
  return { success: true, already: false, spot, pointsEarned: pts, message: `Check-in thành công tại ${spot.name}! Bạn nhận được +${pts} điểm.` };
}

function getVisitorCheckins(localityId, visitorKey) {
  return all(`
    SELECT c.*, s.name, s.slug, s.cover_image, s.points as dest_points
    FROM locality_checkins c
    JOIN locality_spots s ON s.id = c.spot_id
    WHERE c.locality_id = ? AND c.visitor_key = ?
    ORDER BY c.created_at DESC
  `, [localityId, visitorKey]);
}

function normalizePhone(str) {
  return String(str || '').replace(/[\s\-().+]/g, '').replace(/^84/, '0');
}

function isPhoneIdentifier(str) {
  const digits = normalizePhone(str);
  return /^0\d{8,10}$/.test(digits);
}

function registerVisitorAccount({ full_name, identifier, email, phone, password }) {
  const rawId = (identifier || email || phone || '').trim();
  if (!rawId) return { error: 'Vui lòng nhập Email hoặc Số điện thoại.' };
  if (!password || password.length < 4) return { error: 'Mật khẩu cần tối thiểu 4 ký tự.' };

  let cleanEmail = (email || '').trim().toLowerCase();
  let cleanPhone = normalizePhone(phone || '');

  if (isPhoneIdentifier(rawId)) {
    cleanPhone = normalizePhone(rawId);
    if (!cleanEmail) cleanEmail = `${cleanPhone}@phone.lecolink.vn`;
  } else {
    cleanEmail = rawId.toLowerCase();
    if (!cleanEmail.includes('@')) {
      return { error: 'Vui lòng nhập Email hợp lệ hoặc Số điện thoại Việt Nam (VD: 0901234567).' };
    }
  }

  const dupEmail = get('SELECT id FROM locality_visitors WHERE lower(email) = ?', [cleanEmail]);
  const dupPhone = cleanPhone ? get("SELECT id FROM locality_visitors WHERE phone = ? AND phone != ''", [cleanPhone]) : null;
  if (dupEmail || dupPhone) {
    return { error: 'Email hoặc Số điện thoại này đã được đăng ký tài khoản Du khách. Vui lòng chuyển sang Đăng nhập!' };
  }

  const id = uuidv4();
  const hash = bcrypt.hashSync(password, 8);
  const displayName = (full_name || '').trim() || (cleanPhone ? `Du khách ${cleanPhone.slice(-4)}` : cleanEmail.split('@')[0]);
  run(
    `INSERT INTO locality_visitors (id, full_name, email, phone, password, avatar, xp) VALUES (?, ?, ?, ?, ?, ?, 150)`,
    [id, displayName, cleanEmail, cleanPhone, hash, 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80']
  );
  const user = get('SELECT * FROM locality_visitors WHERE id = ?', [id]);
  return { user };
}

function loginVisitorByIdentifier(identifier, password) {
  const raw = (identifier || '').trim();
  if (!raw) return { error: 'Vui lòng nhập Email hoặc Số điện thoại.' };
  const cleanEmail = raw.toLowerCase();
  const cleanPhone = normalizePhone(raw);

  const user = get(
    `SELECT * FROM locality_visitors WHERE lower(email) = ? OR (phone != '' AND phone = ?)`,
    [cleanEmail, cleanPhone]
  );
  if (!user) return { error: 'Tài khoản chưa tồn tại. Vui lòng chuyển sang tab Đăng ký!' };
  const valid = bcrypt.compareSync(password || '', user.password);
  if (!valid) return { error: 'Mật khẩu không chính xác.' };
  return { user };
}

function registerOrLoginVisitor({ full_name, email, password, phone }) {
  const raw = (email || phone || '').trim();
  const cleanEmail = raw.toLowerCase();
  const cleanPhone = normalizePhone(raw);
  let user = get(
    `SELECT * FROM locality_visitors WHERE lower(email) = ? OR (phone != '' AND phone = ?)`,
    [cleanEmail, cleanPhone]
  );
  if (user) {
    const valid = bcrypt.compareSync(password || '123456', user.password);
    if (!valid) return { error: 'Mật khẩu không đúng.' };
    return { user };
  }
  return registerVisitorAccount({ full_name, identifier: raw, email: isPhoneIdentifier(raw) ? '' : raw, phone: isPhoneIdentifier(raw) ? raw : (phone || ''), password: password || '123456' });
}

function getOrCreateDemoVisitor() {
  const email = 'dukhach@lecolink.vn';
  let user = get('SELECT * FROM locality_visitors WHERE email = ?', [email]);
  if (!user) {
    const res = registerOrLoginVisitor({ full_name: 'Du Khách Trải Nghiệm', email, password: 'demo' });
    user = res.user;
  }
  return user;
}

function getVisitorById(id) {
  return get('SELECT id, full_name, email, phone, avatar, xp, created_at FROM locality_visitors WHERE id = ?', [id]);
}

function upsertGoogleVisitor({ googleId, fullName, email, avatar }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  let user = googleId ? get('SELECT * FROM locality_visitors WHERE google_id = ?', [googleId]) : null;
  if (!user && cleanEmail) {
    user = get('SELECT * FROM locality_visitors WHERE lower(email) = ?', [cleanEmail]);
  }
  if (user) {
    run(
      `UPDATE locality_visitors SET google_id = ?, full_name = ?, avatar = ? WHERE id = ?`,
      [googleId || user.google_id || '', fullName || user.full_name, avatar || user.avatar || '', user.id]
    );
    return get('SELECT * FROM locality_visitors WHERE id = ?', [user.id]);
  }
  const id = uuidv4();
  const hash = bcrypt.hashSync(uuidv4(), 6);
  run(
    `INSERT INTO locality_visitors (id, full_name, email, google_id, password, avatar, xp) VALUES (?, ?, ?, ?, ?, ?, 150)`,
    [id, fullName || (cleanEmail ? cleanEmail.split('@')[0] : 'Du khách Google'), cleanEmail || `${googleId}@google.local`, googleId || '', hash, avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80']
  );
  return get('SELECT * FROM locality_visitors WHERE id = ?', [id]);
}

function getChatMessages(localityId, visitorKey) {
  return all('SELECT * FROM locality_chat_messages WHERE locality_id = ? AND visitor_key = ? ORDER BY created_at ASC', [localityId, visitorKey]);
}

function addChatMessage({ localityId, visitorKey, senderName, senderRole, message, msgType = 'chat', reviewId = '' }) {
  const id = uuidv4();
  run(
    `INSERT INTO locality_chat_messages (id, locality_id, visitor_key, sender_name, sender_role, message, msg_type, review_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, localityId, visitorKey, senderName, senderRole || 'visitor', message, msgType || 'chat', reviewId || '']
  );
  return get('SELECT * FROM locality_chat_messages WHERE id = ?', [id]);
}

function getLocalityAudienceKeys(localityId) {
  const map = new Map();
  const chatRows = all(`SELECT visitor_key, MAX(CASE WHEN sender_role = 'visitor' THEN sender_name END) as full_name FROM locality_chat_messages WHERE locality_id = ? GROUP BY visitor_key`, [localityId]);
  for (const r of chatRows) {
    if (r.visitor_key) map.set(r.visitor_key, r.full_name || 'Du khách');
  }
  const revRows = all(`SELECT visitor_key, full_name FROM locality_reviews WHERE locality_id = ? AND visitor_key != ''`, [localityId]);
  for (const r of revRows) {
    if (r.visitor_key && !map.has(r.visitor_key)) map.set(r.visitor_key, r.full_name || 'Du khách');
  }
  const chkRows = all(`SELECT visitor_key, full_name FROM locality_checkins WHERE locality_id = ?`, [localityId]);
  for (const r of chkRows) {
    if (r.visitor_key && !map.has(r.visitor_key)) map.set(r.visitor_key, r.full_name || 'Du khách');
  }
  const bookRows = all(`SELECT visitor_key, full_name FROM locality_shop_bookings WHERE locality_id = ?`, [localityId]);
  for (const r of bookRows) {
    if (r.visitor_key && !map.has(r.visitor_key)) map.set(r.visitor_key, r.full_name || 'Du khách');
  }
  return Array.from(map.entries()).map(([visitor_key, full_name]) => ({ visitor_key, full_name }));
}

function broadcastToLocalityVisitors({ localityId, senderName, msgType = 'promo', message, targetKeys }) {
  const audience = getLocalityAudienceKeys(localityId);
  const targets = Array.isArray(targetKeys) && targetKeys.length > 0
    ? audience.filter((a) => targetKeys.includes(a.visitor_key))
    : audience;
  let count = 0;
  for (const t of targets) {
    addChatMessage({
      localityId,
      visitorKey: t.visitor_key,
      senderName,
      senderRole: 'admin',
      message,
      msgType
    });
    count++;
  }
  return count;
}

function getLocalityStats(localityId) {
  const spotCount = get('SELECT COUNT(*) as total FROM locality_spots WHERE locality_id = ? AND is_active = 1', [localityId]);
  const checkinCount = get('SELECT COUNT(*) as total FROM locality_checkins WHERE locality_id = ?', [localityId]);
  const reviewCount = get('SELECT COUNT(*) as total FROM locality_reviews WHERE locality_id = ? AND is_active = 1', [localityId]);
  const avgRating = get('SELECT AVG(rating) as avg FROM locality_reviews WHERE locality_id = ? AND is_active = 1', [localityId]);
  const seedBase = { 'quan-1': 1420, 'can-gio': 1180, 'cu-chi': 1050, 'quan-4': 890, 'thu-duc': 960 };
  const base = seedBase[localityId] || 750;
  return {
    checkins: base + (checkinCount ? checkinCount.total : 0),
    destinations: spotCount ? spotCount.total : 0,
    visitors: base * 3 + (reviewCount ? reviewCount.total * 12 : 0),
    reviews: reviewCount ? reviewCount.total : 0,
    avgRating: avgRating && avgRating.avg ? parseFloat(avgRating.avg).toFixed(1) : '5.0'
  };
}

// ─── Seed Default Locality Admins & Sample Merchants ──────────────
function seedRoleAccounts() {
  const defaultPwdHash = bcrypt.hashSync('123456', 8);
  const accounts = [
    { full_name: 'Admin Chính Phường Bến Thành', email: 'admin.quan1@lecolink.vn', role: 'locality_admin', locality_id: 'quan-1', merchant_status: 'none' },
    { full_name: 'Admin Chính Xã Cần Giờ', email: 'admin.cangio@lecolink.vn', role: 'locality_admin', locality_id: 'can-gio', merchant_status: 'none' },
    { full_name: 'Admin Chính Xã Củ Chi', email: 'admin.cuchi@lecolink.vn', role: 'locality_admin', locality_id: 'cu-chi', merchant_status: 'none' },
    { full_name: 'Admin Chính Phường Khánh Hội', email: 'admin.quan4@lecolink.vn', role: 'locality_admin', locality_id: 'quan-4', merchant_status: 'none' },
    { full_name: 'Admin Chính Phường Thủ Đức', email: 'admin.thuduc@lecolink.vn', role: 'locality_admin', locality_id: 'thu-duc', merchant_status: 'none' },
    {
      full_name: 'Chủ Gian Hàng Cà Phê Bến Thành',
      email: 'shop.quan1@lecolink.vn',
      role: 'merchant',
      locality_id: 'quan-1',
      merchant_status: 'pending',
      shop_name: 'Tiệm Cà Phê Di Sản Bến Thành',
      shop_phone: '0909123456',
      shop_category: 'Đặc sản & Workshop',
      shop_desc: 'Cung cấp cà phê rang mộc và trải nghiệm pha phin truyền thống ngay trung tâm Phường Bến Thành.'
    },
    {
      full_name: 'Chủ Shop Đặc Sản Cần Giờ',
      email: 'shop.cangio@lecolink.vn',
      role: 'merchant',
      locality_id: 'can-gio',
      merchant_status: 'unregistered',
      shop_name: '',
      shop_phone: '',
      shop_category: '',
      shop_desc: ''
    }
  ];

  for (const acc of accounts) {
    const existing = get('SELECT id FROM users WHERE lower(email) = ?', [acc.email]);
    if (!existing) {
      run(
        `INSERT INTO users (id, full_name, email, password, role, is_active, locality_id, merchant_status, shop_name, shop_phone, shop_category, shop_desc)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
        [
          uuidv4(), acc.full_name, acc.email, defaultPwdHash, acc.role,
          acc.locality_id, acc.merchant_status,
          acc.shop_name || '', acc.shop_phone || '', acc.shop_category || '', acc.shop_desc || ''
        ]
      );
    }
  }
}

// ─── Locality Admin & Merchant Helpers ────────────────────────────
function getAdminLocalityStats(localityId) {
  const spots = get('SELECT COUNT(*) as c FROM locality_spots WHERE locality_id = ?', [localityId])?.c || 0;
  const shops = get('SELECT COUNT(*) as c FROM locality_shops WHERE locality_id = ?', [localityId])?.c || 0;
  const events = get('SELECT COUNT(*) as c FROM locality_events WHERE locality_id = ?', [localityId])?.c || 0;
  const reviews = get('SELECT COUNT(*) as c FROM locality_reviews WHERE locality_id = ?', [localityId])?.c || 0;
  const bookings = get('SELECT COUNT(*) as c FROM locality_shop_bookings WHERE locality_id = ?', [localityId])?.c || 0;
  const checkins = get('SELECT COUNT(*) as c FROM locality_checkins WHERE locality_id = ?', [localityId])?.c || 0;
  const pendingMerchants = get("SELECT COUNT(*) as c FROM users WHERE locality_id = ? AND role = 'merchant' AND merchant_status = 'pending'", [localityId])?.c || 0;
  const pendingProducts = get("SELECT COUNT(*) as c FROM locality_shops WHERE locality_id = ? AND approval_status = 'pending'", [localityId])?.c || 0;
  const merchants = get("SELECT COUNT(*) as c FROM users WHERE locality_id = ? AND role = 'merchant'", [localityId])?.c || 0;
  return { spots, shops, events, reviews, bookings, checkins, pendingMerchants, pendingProducts, merchants };
}

function getAllLocalityOverviewStats() {
  const locs = all('SELECT * FROM localities ORDER BY sort_order ASC');
  return locs.map((l) => {
    const mainAdmin = get("SELECT id, full_name, email FROM users WHERE locality_id = ? AND role = 'locality_admin' LIMIT 1", [l.id]);
    const stats = getAdminLocalityStats(l.id);
    return { ...l, mainAdmin, stats };
  });
}

function getLocalityMerchants(localityId) {
  return all(`
    SELECT id, full_name, email, phone, dob, id_card, role, is_active, locality_id,
           merchant_status, shop_name, shop_phone, shop_address, shop_category, shop_desc,
           business_license_image, shop_photos_json, merchant_note, merchant_feedback, created_at
    FROM users
    WHERE locality_id = ? AND role = 'merchant'
    ORDER BY CASE WHEN merchant_status = 'pending' THEN 0 WHEN merchant_status = 'needs_revision' THEN 1 ELSE 2 END, created_at DESC
  `, [localityId]);
}

function getAdminLocalityShops(localityId) {
  return all(`
    SELECT s.*, u.full_name as merchant_name, u.shop_name as merchant_shop_name, u.email as merchant_email
    FROM locality_shops s
    LEFT JOIN users u ON u.id = s.merchant_id
    WHERE s.locality_id = ?
    ORDER BY CASE WHEN s.approval_status = 'pending' THEN 0 ELSE 1 END, s.sort_order ASC, s.created_at DESC
  `, [localityId]);
}

function getMerchantById(userId) {
  return get(`
    SELECT id, full_name, email, phone, dob, id_card, role, is_active, locality_id,
           merchant_status, shop_name, shop_phone, shop_address, shop_category, shop_desc,
           business_license_image, shop_photos_json, merchant_note, merchant_feedback, created_at
    FROM users
    WHERE id = ?
  `, [userId]);
}

function getMerchantShops(merchantId) {
  return all('SELECT * FROM locality_shops WHERE merchant_id = ? ORDER BY created_at DESC', [merchantId]);
}

function getMerchantBookings(localityId, merchantId) {
  return all(`
    SELECT b.*, s.title as shop_title, s.price as shop_price
    FROM locality_shop_bookings b
    JOIN locality_shops s ON s.id = b.shop_id
    WHERE b.locality_id = ? AND s.merchant_id = ?
    ORDER BY b.created_at DESC
  `, [localityId, merchantId]);
}

function getLocalityAllBookings(localityId) {
  return all(`
    SELECT b.*, s.title as shop_title, s.price as shop_price
    FROM locality_shop_bookings b
    JOIN locality_shops s ON s.id = b.shop_id
    WHERE b.locality_id = ?
    ORDER BY b.created_at DESC
  `, [localityId]);
}

function getLocalityChatThreads(localityId) {
  const keys = all(`
    SELECT visitor_key,
           MAX(CASE WHEN sender_role = 'visitor' THEN sender_name END) as visitor_sender_name,
           MAX(sender_name) as fallback_name,
           MAX(created_at) as last_at
    FROM locality_chat_messages
    WHERE locality_id = ?
    GROUP BY visitor_key
    ORDER BY last_at DESC
  `, [localityId]);

  return keys.map((k) => {
    const visitor = get('SELECT full_name, email, phone, avatar FROM locality_visitors WHERE id = ?', [k.visitor_key]);
    const linkedReviews = all('SELECT id, rating, content, created_at FROM locality_reviews WHERE locality_id = ? AND visitor_key = ? ORDER BY created_at DESC', [localityId, k.visitor_key]);
    const checkins = get('SELECT COUNT(*) as total FROM locality_checkins WHERE locality_id = ? AND visitor_key = ?', [localityId, k.visitor_key]);
    const lowestRating = linkedReviews.length > 0 ? Math.min(...linkedReviews.map((r) => r.rating || 5)) : null;
    const revName = linkedReviews.length > 0 ? get('SELECT full_name FROM locality_reviews WHERE id = ?', [linkedReviews[0].id])?.full_name : null;

    return {
      visitor_key: k.visitor_key,
      sender_name: (visitor && visitor.full_name) || k.visitor_sender_name || revName || k.fallback_name || 'Du khách',
      visitor_email: visitor ? visitor.email : '',
      visitor_phone: visitor ? visitor.phone : '',
      visitor_avatar: visitor ? visitor.avatar : '',
      last_at: k.last_at,
      linkedReviews,
      lowestRating,
      hasLowRating: lowestRating !== null && lowestRating <= 3,
      checkinCount: checkins ? checkins.total : 0,
      messages: getChatMessages(localityId, k.visitor_key)
    };
  });
}

function getLocalityRecommendedShopsAndSpots(localityId) {
  const shops = localityId
    ? all("SELECT * FROM locality_shops WHERE locality_id = ? AND is_active = 1 AND (approval_status IS NULL OR approval_status = 'approved') ORDER BY sort_order ASC LIMIT 4", [localityId])
    : all("SELECT * FROM locality_shops WHERE is_active = 1 AND (approval_status IS NULL OR approval_status = 'approved') ORDER BY sort_order ASC LIMIT 4");
  const spots = localityId
    ? all('SELECT * FROM locality_spots WHERE locality_id = ? AND is_active = 1 ORDER BY sort_order ASC LIMIT 4', [localityId])
    : all('SELECT * FROM locality_spots WHERE is_active = 1 ORDER BY sort_order ASC LIMIT 4');
  return { shops, spots };
}

function normalizeMicrositeShortDashes() {
  const tables = [
    'locality_spots',
    'locality_posters',
    'locality_shops',
    'locality_events',
    'locality_journeys',
    'city_itineraries',
    'locality_reviews'
  ];
  const skipCols = new Set(['id', 'slug', 'locality_id', 'spot_id', 'password_hash', 'created_at', 'updated_at']);
  for (const tbl of tables) {
    try {
      const cols = db.prepare(`PRAGMA table_info(${tbl})`).all();
      for (const col of cols) {
        if (!col || !col.name || skipCols.has(col.name)) continue;
        const type = String(col.type || '').toUpperCase();
        if (!type.includes('TEXT')) continue;
        db.prepare(
          `UPDATE ${tbl} SET "${col.name}" = REPLACE(REPLACE("${col.name}", ?, '-'), ?, '-') WHERE "${col.name}" LIKE ? OR "${col.name}" LIKE ?`
        ).run('\u2014', '\u2013', '%\u2014%', '%\u2013%');
      }
    } catch (_) {}
  }
}

// ─── Init ─────────────────────────────────────────────────────────
initMicrositeSchema();
migrateColumns();
seedBaseMicrositeData();
seedShopsAndEvents();
migrateMicrositeAssets();
seedRoleAccounts();
normalizeMicrositeShortDashes();
if (typeof dbModule.normalizeAdministrativeUnitsInDb === 'function') {
  dbModule.normalizeAdministrativeUnitsInDb();
}

module.exports = {
  getLocalityBySlug,
  getLocalityPosters,
  getLocalitySpots,
  getSpotBySlug,
  getSpotById,
  getLocalityEvents,
  getEventById,
  getLocalityShops,
  getShopById,
  createShopBooking,
  getVisitorShopBookings,
  cancelShopBooking,
  getLocalityReviews,
  createReview,
  toggleReviewLike,
  addReviewComment,
  deleteReview,
  getSpotInteraction,
  toggleSpotLike,
  toggleSpotSave,
  getVisitorJourneys,
  createOrGenerateJourney,
  addSpotToActiveJourney,
  toggleJourneyLock,
  toggleJourneyStopComplete,
  deleteJourney,
  performCheckin,
  getVisitorCheckins,
  normalizePhone,
  isPhoneIdentifier,
  registerVisitorAccount,
  loginVisitorByIdentifier,
  registerOrLoginVisitor,
  getOrCreateDemoVisitor,
  getVisitorById,
  upsertGoogleVisitor,
  getChatMessages,
  addChatMessage,
  getLocalityAudienceKeys,
  broadcastToLocalityVisitors,
  getLocalityStats,
  getAdminLocalityStats,
  getAllLocalityOverviewStats,
  getLocalityMerchants,
  getAdminLocalityShops,
  getMerchantById,
  getMerchantShops,
  getMerchantBookings,
  getLocalityAllBookings,
  getLocalityChatThreads,
  getLocalityRecommendedShopsAndSpots
};
