/**
 * Microsite Database Layer
 * Tables & seed data for locality microsites (spots, reviews, posters)
 */
const { v4: uuidv4 } = require('uuid');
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
      story TEXT DEFAULT '',
      gallery_json TEXT DEFAULT '[]',
      open_hours TEXT DEFAULT 'Cả ngày',
      cost TEXT DEFAULT 'Miễn phí',
      tips TEXT DEFAULT '',
      lat REAL DEFAULT 0,
      lng REAL DEFAULT 0,
      google_maps_url TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(locality_id, slug)
    );

    CREATE TABLE IF NOT EXISTS locality_reviews (
      id TEXT PRIMARY KEY,
      locality_id TEXT NOT NULL,
      spot_id TEXT,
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

    CREATE TABLE IF NOT EXISTS locality_posters (
      id TEXT PRIMARY KEY,
      locality_id TEXT NOT NULL,
      title TEXT DEFAULT '',
      image_url TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

// ─── Seed Data ────────────────────────────────────────────────────
function seedMicrositeData() {
  // Only seed if spots table is empty
  const spotCount = get('SELECT COUNT(*) as total FROM locality_spots');
  if (spotCount && spotCount.total > 0) return;

  // ── SPOTS ──
  const spots = [
    // Quận 1
    { locality_id: 'quan-1', name: 'Nhà thờ Đức Bà', slug: 'nha-tho-duc-ba', type: 'temple',
      cover_image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=800&q=80',
      description: 'Kiệt tác kiến trúc Roman Gothic giữa lòng Sài Gòn, biểu tượng tâm linh hơn 140 năm.',
      story: 'Nhà thờ Chính tòa Đức Bà Sài Gòn được xây dựng từ năm 1877 đến 1880 theo thiết kế của kiến trúc sư J. Bourad. Toàn bộ vật liệu xây dựng được vận chuyển từ Pháp sang — từ gạch đỏ Marseille đến kính màu và chuông đồng.\n\nHai tháp chuông cao 58m vươn lên bầu trời, trở thành điểm mốc không thể nhầm lẫn của trung tâm thành phố. Phía trước nhà thờ, bức tượng Đức Mẹ Hòa Bình bằng cẩm thạch trắng Carrara đứng thanh tịnh giữa quảng trường.',
      open_hours: '8:00–11:00, 14:00–16:00 (Thứ 2–Thứ 7)', cost: 'Miễn phí', tips: 'Ghé thăm vào sáng sớm để tránh đông, kết hợp chụp ảnh cùng Bưu điện Trung tâm đối diện.',
      lat: 10.7798, lng: 106.6991, sort_order: 1 },
    { locality_id: 'quan-1', name: 'Dinh Độc Lập', slug: 'dinh-doc-lap', type: 'culture',
      cover_image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=1000',
      description: 'Di tích lịch sử quốc gia đặc biệt — nơi chứng kiến thời khắc thống nhất đất nước.',
      story: 'Dinh Độc Lập (nay là Dinh Thống Nhất) được thiết kế bởi kiến trúc sư Ngô Viết Thụ và khánh thành năm 1966. Với 100 phòng, tầng hầm và sân thượng sân bay trực thăng, tòa dinh thự là biểu tượng quyền lực chính trị của miền Nam Việt Nam.\n\nSáng 30/4/1975, xe tăng quân Giải phóng húc đổ cổng chính — khoảnh khắc lịch sử đánh dấu ngày thống nhất đất nước. Ngày nay, du khách có thể tham quan phòng khánh tiết, hầm chỉ huy và bộ sưu tập xe quân sự.',
      open_hours: '7:30–11:00, 13:00–16:00 hàng ngày', cost: '40.000đ/người lớn\n20.000đ/trẻ em', tips: 'Mua vé online để không phải xếp hàng. Tour có hướng dẫn viên tiếng Việt và tiếng Anh.',
      lat: 10.7770, lng: 106.6953, sort_order: 2 },
    { locality_id: 'quan-1', name: 'Chợ Bến Thành', slug: 'cho-ben-thanh', type: 'food',
      cover_image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ch%E1%BB%A3_B%E1%BA%BFn_Th%C3%A0nh,_2015.jpg?width=900',
      description: 'Biểu tượng thương mại 100 năm tuổi — thiên đường ẩm thực và mua sắm đặc sản.',
      story: 'Chợ Bến Thành được xây dựng năm 1914, là ngôi chợ lớn nhất và nổi tiếng nhất Sài Gòn. Với hơn 1.500 sạp hàng bên trong và chợ đêm sôi động bên ngoài, đây là nơi hội tụ đặc sản từ khắp vùng miền.\n\nTừ phở, bún bò, bánh mì Sài Gòn đến cà phê sữa đá, mỗi gian hàng là một câu chuyện ẩm thực. Khu vực thủ công mỹ nghệ bày bán nón lá, áo dài, tranh sơn mài — những món quà lưu niệm đậm chất Việt Nam.',
      open_hours: 'Chợ ngày: 6:00–18:00\nChợ đêm: 18:00–24:00', cost: 'Vào cửa miễn phí\nĂn uống: 30.000–100.000đ/phần', tips: 'Nhớ mặc cả khi mua hàng! Giá ban đầu thường cao gấp 2-3 lần. Thử phở gà và nước mía sạp số 1032.',
      lat: 10.7725, lng: 106.6980, sort_order: 3 },
    { locality_id: 'quan-1', name: 'Phố đi bộ Nguyễn Huệ', slug: 'pho-di-bo-nguyen-hue', type: 'culture',
      cover_image: 'https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?auto=format&fit=crop&w=800&q=80',
      description: 'Đại lộ bộ hành sang trọng nhất Sài Gòn — trung tâm văn hóa và giải trí đêm.',
      story: 'Phố đi bộ Nguyễn Huệ dài 670m trải dài từ UBND TP.HCM đến bến Bạch Đằng, là không gian công cộng hiện đại bậc nhất Đông Nam Á. Mỗi tối cuối tuần, hàng nghìn người dân và du khách đổ về đây dạo chơi, chụp ảnh và thưởng thức nghệ thuật đường phố.\n\nNhạc nước, ánh đèn LED và tượng Bác Hồ tạo nên khung cảnh lung linh. Quanh phố là các tòa nhà cao tầng, khách sạn 5 sao và quán cà phê rooftop có tầm nhìn toàn cảnh thành phố.',
      open_hours: 'Cả ngày (sôi động nhất 19:00–23:00 T6-CN)', cost: 'Miễn phí', tips: 'Đến vào tối thứ 7 để xem nhạc nước và nghệ thuật đường phố. Thử cà phê rooftop tầng cao để ngắm toàn cảnh.',
      lat: 10.7740, lng: 106.7030, sort_order: 4 },

    // Cần Giờ
    { locality_id: 'can-gio', name: 'Rừng ngập mặn Cần Giờ', slug: 'rung-ngap-man', type: 'nature',
      cover_image: '/images/destinations/can-gio.jpg',
      description: 'Khu Dự trữ Sinh quyển UNESCO — lá phổi xanh 75.000 ha phía Đông Nam thành phố.',
      story: 'Rừng ngập mặn Cần Giờ được UNESCO công nhận là Khu Dự trữ Sinh quyển Thế giới năm 2000. Đây là hệ sinh thái rừng ngập mặn được phục hồi thành công nhất thế giới sau chiến tranh, với diện tích hơn 75.000 ha.\n\nHành trình xuồng len lỏi qua các kênh rạch phủ bóng đước mang đến trải nghiệm thiên nhiên hoang sơ tuyệt vời. Nơi đây là nơi cư trú của hơn 200 loài thực vật, 130 loài chim và nhiều loài động vật quý hiếm.',
      open_hours: '7:00–17:00 hàng ngày', cost: '80.000đ/người\nXuồng: 200.000đ/chuyến', tips: 'Mang thuốc chống muỗi, áo dài tay. Đi xuồng vào sáng sớm để thấy nhiều chim nhất.',
      lat: 10.4114, lng: 106.9547, sort_order: 1 },
    { locality_id: 'can-gio', name: 'Đảo Khỉ', slug: 'dao-khi', type: 'nature',
      cover_image: 'https://images.unsplash.com/photo-1540573133985-87b6da6d54a9?auto=format&fit=crop&w=800&q=80',
      description: 'Hòn đảo thiên nhiên nơi hàng ngàn chú khỉ hoang dã sống tự do giữa rừng nguyên sinh.',
      story: 'Đảo Khỉ nằm trong khu vực rừng ngập mặn Cần Giờ, là nơi sinh sống của hơn 1.500 con khỉ đuôi dài hoang dã. Du khách được trải nghiệm gần gũi với thiên nhiên khi quan sát đàn khỉ nhảy nhót, bơi lội và tìm thức ăn.\n\nNgoài khỉ, khu du lịch còn có biểu diễn xiếc khỉ, khu cá sấu và các hoạt động team building ngoài trời.',
      open_hours: '7:00–17:00 hàng ngày', cost: '120.000đ/người lớn\n60.000đ/trẻ em', tips: 'Giữ chặt đồ đạc cá nhân — khỉ rất tinh nghịch và thích lấy mũ, kính! Không cho khỉ ăn thức ăn của người.',
      lat: 10.4200, lng: 106.9450, sort_order: 2 },
    { locality_id: 'can-gio', name: 'Biển 30/4', slug: 'bien-30-4', type: 'nature',
      cover_image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
      description: 'Bãi biển duy nhất của TP.HCM — điểm nghỉ dưỡng cuối tuần lý tưởng cho gia đình.',
      story: 'Biển 30/4 là bãi biển duy nhất thuộc địa phận TP.HCM, nằm tại thị trấn Cần Thạnh. Dù không trong xanh như các bãi biển miền Trung, nhưng nơi đây có nét đẹp hoang sơ riêng với bờ cát dài và hải sản tươi sống.',
      open_hours: '5:00–22:00 hàng ngày', cost: 'Miễn phí tắm biển\nGhế bãi: 30.000đ', tips: 'Kết hợp tắm biển buổi sáng với ăn hải sản trưa tại chợ Hàng Dương. Đi vào ngày thường để tránh đông.',
      lat: 10.3900, lng: 106.9550, sort_order: 3 },
    { locality_id: 'can-gio', name: 'Chiến khu Rừng Sác', slug: 'chien-khu-rung-sac', type: 'culture',
      cover_image: 'https://images.unsplash.com/photo-1476362555312-ab9e108a0b7e?auto=format&fit=crop&w=800&q=80',
      description: 'Di tích lịch sử huyền thoại — nơi đặc công Rừng Sác chiến đấu giữa đầm lầy.',
      story: 'Chiến khu Rừng Sác là căn cứ của Đoàn 10 Đặc công Rừng Sác trong chiến tranh. Những người lính đặc công đã sống và chiến đấu ngay giữa vùng sình lầy ngập mặn, thực hiện hàng trăm trận đánh táo bạo ngay trên sông Lòng Tàu.\n\nNgày nay, khu di tích được bảo tồn và mở cửa cho du khách tham quan, tìm hiểu lịch sử hào hùng của quân và dân Cần Giờ.',
      open_hours: '7:30–16:30 hàng ngày', cost: '50.000đ/người', tips: 'Đi kết hợp cùng tour rừng ngập mặn để tiết kiệm thời gian di chuyển.',
      lat: 10.4300, lng: 106.9400, sort_order: 4 },

    // Củ Chi
    { locality_id: 'cu-chi', name: 'Địa đạo Củ Chi', slug: 'dia-dao-cu-chi', type: 'culture',
      cover_image: 'https://images.unsplash.com/photo-1570366583862-f91883984fde?auto=format&fit=crop&w=800&q=80',
      description: 'Hệ thống địa đạo 250km — thành phố ngầm huyền thoại của Đất Thép Thành Đồng.',
      story: 'Hệ thống địa đạo Củ Chi dài hơn 250 km nằm sâu trong lòng đất như một thành phố thu nhỏ: có phòng họp, bệnh xá, bếp Hoàng Cầm, kho vũ khí và hàng nghìn ô chiến đấu.\n\nDu khách được trải nghiệm chui vào đường hầm thực tế (đã được mở rộng cho khách du lịch), bắn súng AK-47 tại trường bắn và thưởng thức khoai mì luộc — món ăn chính của du kích năm xưa.',
      open_hours: '7:00–17:00 hàng ngày', cost: '110.000đ/người lớn\n20.000đ/trẻ em\nBắn súng: 60.000đ/10 viên', tips: 'Mặc quần áo tối màu, gọn nhẹ khi vào địa đạo. Chọn khu Bến Đình (ít đông hơn Bến Dược). Mang theo nước uống.',
      lat: 11.1424, lng: 106.4626, sort_order: 1 },
    { locality_id: 'cu-chi', name: 'Làng bánh tráng Phú Hòa Đông', slug: 'lang-banh-trang', type: 'craft',
      cover_image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
      description: 'Làng nghề truyền thống 100 năm — nơi ra đời sản phẩm OCOP 5 sao đặc trưng Củ Chi.',
      story: 'Làng nghề bánh tráng Phú Hòa Đông đã tồn tại hơn 100 năm, với hàng trăm hộ gia đình vẫn giữ cách thức thủ công truyền thống. Mỗi chiếc bánh tráng được tráng bằng tay trên khuôn vải, phơi nắng tự nhiên trên giàn tre.\n\nDu khách có thể trực tiếp tham gia tráng bánh, học cách pha bột và mang về những chiếc bánh do chính tay mình làm.',
      open_hours: '6:00–17:00 hàng ngày', cost: 'Tham quan: Miễn phí\nWorkshop: 80.000đ/người', tips: 'Đến vào sáng sớm (6:00–9:00) để xem thợ tráng bánh. Mua bánh tráng tại làng rẻ hơn 50% so với TP.',
      lat: 11.0800, lng: 106.5100, sort_order: 2 },
    { locality_id: 'cu-chi', name: 'Đền Bến Dược', slug: 'den-ben-duoc', type: 'temple',
      cover_image: 'https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=800&q=80',
      description: 'Đền tưởng niệm liệt sĩ Bến Dược — không gian thiêng liêng tưởng nhớ anh hùng.',
      story: 'Đền Bến Dược là công trình tưởng niệm quy mô lớn nhất TP.HCM, tọa lạc ngay cạnh khu di tích Địa đạo Củ Chi. Đền thờ gần 45.000 liệt sĩ đã hy sinh trong hai cuộc kháng chiến.',
      open_hours: '7:00–17:00 hàng ngày', cost: 'Miễn phí', tips: 'Kết hợp thăm đền trước khi vào Địa đạo Bến Dược. Mang theo hoa và nhang nếu muốn thắp hương.',
      lat: 11.1400, lng: 106.4650, sort_order: 3 },

    // Quận 4
    { locality_id: 'quan-4', name: 'Bến Nhà Rồng', slug: 'ben-nha-rong', type: 'culture',
      cover_image: '/images/destinations/ben-nha-rong.jpg',
      description: 'Bảo tàng Hồ Chí Minh — nơi Bác Hồ bắt đầu hành trình tìm đường cứu nước năm 1911.',
      story: 'Bến Nhà Rồng là nơi ngày 5/6/1911, người thanh niên Nguyễn Tất Thành lên tàu Latouche-Tréville bắt đầu hành trình 30 năm tìm đường cứu nước. Nay là Bảo tàng Hồ Chí Minh Chi nhánh TP.HCM.\n\nTòa nhà kiến trúc Pháp với mái ngói đỏ và hai con rồng trang trí trên nóc nằm bên bờ sông Sài Gòn, lưu giữ hàng nghìn hiện vật về cuộc đời và sự nghiệp của Chủ tịch Hồ Chí Minh.',
      open_hours: '7:30–11:30, 13:30–17:00 (Thứ 2 nghỉ)', cost: 'Miễn phí', tips: 'Đi xe buýt sông từ Bến Bạch Đằng (Q.1) sang Bến Nhà Rồng — 10 phút, 15.000đ, view đẹp.',
      lat: 10.7682, lng: 106.7068, sort_order: 1 },
    { locality_id: 'quan-4', name: 'Phố ẩm thực Vĩnh Khánh', slug: 'pho-vinh-khanh', type: 'food',
      cover_image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      description: 'Thiên đường hải sản nướng về đêm — con phố ẩm thực bình dân sôi động nhất Sài Gòn.',
      story: 'Phố Vĩnh Khánh nổi tiếng là "phố ốc" và "phố hải sản nướng" bậc nhất Sài Gòn. Mỗi tối, hàng chục quán nhậu vỉa hè sáng đèn, mực, nghêu, ghẹ, ốc hương được nướng trực tiếp trên than hồng, tỏa hương thơm khắp phố.\n\nĐây là nơi để trải nghiệm văn hóa nhậu vỉa hè Sài Gòn chính hiệu — bia tươi sủi bọt, tiếng cười rôm rả, và hải sản tươi sống giá bình dân.',
      open_hours: '17:00–24:00 hàng ngày', cost: '100.000–300.000đ/người', tips: 'Đi từ 18:00 để chọn được quán tốt. Thử ốc hương nướng mỡ hành và ghẹ rang me. Trả giá trước khi gọi hải sản.',
      lat: 10.7620, lng: 106.7050, sort_order: 2 },
    { locality_id: 'quan-4', name: 'Cầu Mống', slug: 'cau-mong', type: 'culture',
      cover_image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=800&q=80',
      description: 'Cây cầu sắt Pháp 100 năm tuổi — điểm check-in lãng mạn nhất ven sông Sài Gòn.',
      story: 'Cầu Mống được người Pháp xây dựng năm 1893, là một trong những cây cầu sắt cổ nhất Sài Gòn. Với kiến trúc vòm cong thanh thoát, cầu nối liền Quận 1 và Quận 4 qua kênh Bến Nghé.\n\nVề đêm, hệ thống đèn LED chiếu sáng cầu với nhiều màu sắc, tạo nên khung cảnh lãng mạn tuyệt đẹp. Đây là điểm check-in yêu thích của giới trẻ Sài Gòn.',
      open_hours: 'Cả ngày (đẹp nhất lúc hoàng hôn & đêm)', cost: 'Miễn phí', tips: 'Đến lúc 17:30 để chụp hoàng hôn rồi chờ đèn LED bật lúc 18:30. Kết hợp đi bộ dọc bờ kè Nhiêu Lộc.',
      lat: 10.7710, lng: 106.7040, sort_order: 3 },

    // TP. Thủ Đức
    { locality_id: 'thu-duc', name: 'Bảo tàng Áo Dài', slug: 'bao-tang-ao-dai', type: 'culture',
      cover_image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=800&q=80',
      description: 'Bảo tàng tư nhân đầu tiên về áo dài Việt Nam — không gian văn hóa giữa vườn nhiệt đới.',
      story: 'Bảo tàng Áo Dài do nhà thiết kế Sĩ Hoàng sáng lập, trưng bày hàng nghìn chiếc áo dài từ thời Chúa Nguyễn đến hiện đại. Nằm trong không gian vườn nhiệt đới thơ mộng với hồ sen, cầu gỗ và nhà rường truyền thống.\n\nDu khách có thể thuê áo dài để chụp ảnh, tham gia workshop may áo dài và thưởng thức trà sen trong khuôn viên bảo tàng.',
      open_hours: '8:00–17:00 (Thứ 2 nghỉ)', cost: '100.000đ/người\nThuê áo dài: 150.000đ/bộ', tips: 'Đến buổi sáng khi ánh nắng đẹp nhất cho chụp ảnh. Mặc áo dài đi dạo vườn để có ảnh đẹp nhất.',
      lat: 10.8300, lng: 106.7700, sort_order: 1 },
    { locality_id: 'thu-duc', name: 'Suối Tiên', slug: 'suoi-tien', type: 'nature',
      cover_image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
      description: 'Thiên đường giải trí lớn nhất Nam Bộ — công viên văn hóa tâm linh độc đáo.',
      story: 'Khu du lịch Suối Tiên kết hợp công viên nước, vườn thú, khu vực văn hóa tín ngưỡng và ẩm thực trong không gian rộng hàng trăm hecta. Với kiến trúc độc đáo lấy cảm hứng từ truyền thuyết Việt Nam, nơi đây lý tưởng cho gia đình có trẻ nhỏ.\n\nĐiểm nhấn là Biển Tiên Đồng với sóng nhân tạo, hồ cá sấu khổng lồ và những công trình tâm linh ấn tượng.',
      open_hours: '8:00–17:30 (T2–T6)\n7:30–18:00 (T7–CN)', cost: '320.000đ–360.000đ/người\nCombo nước: 450.000đ', tips: 'Đi Metro Bến Thành–Suối Tiên — cách di chuyển tiện nhất. Mang theo đồ bơi và kem chống nắng.',
      lat: 10.8650, lng: 106.8000, sort_order: 2 },
    { locality_id: 'thu-duc', name: 'Bờ sông Thủ Thiêm', slug: 'bo-song-thu-thiem', type: 'nature',
      cover_image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=800&q=80',
      description: 'Công viên ven sông hiện đại — tầm nhìn toàn cảnh skyline Sài Gòn lung linh về đêm.',
      story: 'Bờ sông Sài Gòn đoạn Thủ Thiêm đang trở thành không gian công cộng đẹp nhất thành phố. Công viên dải ven sông với view trực tiếp ra khu đô thị Thủ Thiêm lung linh ánh đèn về đêm.\n\nCầu Ba Son và cầu Thủ Thiêm 2 thanh thoát bắc qua dòng sông, tạo nên bức tranh đô thị hiện đại tráng lệ. Đây là điểm dạo chơi, chạy bộ và chụp ảnh yêu thích của người dân thành phố.',
      open_hours: 'Cả ngày (đẹp nhất 17:00–21:00)', cost: 'Miễn phí', tips: 'Dạo bộ chiều tối để ngắm hoàng hôn, sau đó chờ skyline lên đèn. Mang theo xe đạp điện để khám phá toàn tuyến.',
      lat: 10.7860, lng: 106.7220, sort_order: 3 },
  ];

  const spotStmt = db.prepare(`
    INSERT INTO locality_spots (id, locality_id, name, slug, type, cover_image, description, story, open_hours, cost, tips, lat, lng, sort_order, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  for (const s of spots) {
    try {
      spotStmt.run(uuidv4(), s.locality_id, s.name, s.slug, s.type, s.cover_image, s.description, s.story || '', s.open_hours || '', s.cost || '', s.tips || '', s.lat || 0, s.lng || 0, s.sort_order || 0);
    } catch (e) { /* ignore duplicate */ }
  }

  // ── POSTERS ──
  const posters = [
    { locality_id: 'quan-1', title: 'Quận 1 — Trái tim Sài Gòn', image_url: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1600&q=80', sort_order: 1 },
    { locality_id: 'quan-1', title: 'Di sản kiến trúc & Lịch sử Sài Gòn', image_url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=1200', sort_order: 2 },
    { locality_id: 'can-gio', title: 'Cần Giờ — Lá phổi xanh', image_url: 'https://images.unsplash.com/photo-1476362555312-ab9e108a0b7e?auto=format&fit=crop&w=1600&q=80', sort_order: 1 },
    { locality_id: 'can-gio', title: 'Rừng ngập mặn UNESCO', image_url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80', sort_order: 2 },
    { locality_id: 'cu-chi', title: 'Củ Chi — Đất Thép Thành Đồng', image_url: 'https://images.unsplash.com/photo-1570366583862-f91883984fde?auto=format&fit=crop&w=1600&q=80', sort_order: 1 },
    { locality_id: 'cu-chi', title: 'Làng nghề truyền thống', image_url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1600&q=80', sort_order: 2 },
    { locality_id: 'quan-4', title: 'Quận 4 — Lịch sử & Ẩm thực', image_url: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1600&q=80', sort_order: 1 },
    { locality_id: 'thu-duc', title: 'TP. Thủ Đức — Đô thị sáng tạo', image_url: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1600&q=80', sort_order: 1 },
    { locality_id: 'thu-duc', title: 'Skyline hiện đại bên sông Sài Gòn', image_url: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1600&q=80', sort_order: 2 },
  ];

  const posterStmt = db.prepare(`
    INSERT INTO locality_posters (id, locality_id, title, image_url, sort_order, is_active)
    VALUES (?, ?, ?, ?, ?, 1)
  `);
  for (const p of posters) {
    try {
      posterStmt.run(uuidv4(), p.locality_id, p.title, p.image_url, p.sort_order);
    } catch (e) { /* ignore */ }
  }

  // ── REVIEWS ──
  const reviews = [
    { locality_id: 'quan-1', full_name: 'Nguyễn Minh Anh', rating: 5, content: 'Quận 1 về đêm thật sự lung linh! Phố đi bộ Nguyễn Huệ đông vui, nhạc nước rất đẹp. Chợ Bến Thành mua được nhiều quà lưu niệm giá tốt.', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80' },
    { locality_id: 'quan-1', full_name: 'Trần Hữu Phúc', rating: 5, content: 'Lần đầu vào Dinh Độc Lập, cảm giác xúc động lắm. Lịch sử hào hùng được lưu giữ rất tốt. Recommend mọi người nên đi một lần.', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80' },
    { locality_id: 'can-gio', full_name: 'Lê Thu Hương', rating: 5, content: 'Rừng ngập mặn Cần Giờ đẹp không tưởng! Đi xuồng len lỏi qua các kênh rạch, xem chim chóc, cảm giác bình yên vô cùng. Hải sản tươi ngon giá rẻ.', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&q=80' },
    { locality_id: 'can-gio', full_name: 'Phạm Quốc Bảo', rating: 4, content: 'Đảo Khỉ rất thú vị cho trẻ nhỏ. Nhưng nhớ cẩn thận vì khỉ hay giật đồ 😂 Biển 30/4 tắm mát, hải sản chợ Hàng Dương ngon.', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80' },
    { locality_id: 'cu-chi', full_name: 'Võ Thị Thanh Mai', rating: 5, content: 'Chui địa đạo xong mới thấm hết sự phi thường của cha ông. Con đường hầm chật hẹp mà họ đã sống và chiến đấu ở đó hàng năm trời. Rất đáng để đến.', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80' },
    { locality_id: 'cu-chi', full_name: 'Đặng Hoàng Long', rating: 5, content: 'Làng bánh tráng Phú Hòa Đông là trải nghiệm tuyệt vời. Được tự tay tráng bánh, mua về làm quà rẻ bất ngờ. Cô chú ở làng rất thân thiện.', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80' },
    { locality_id: 'quan-4', full_name: 'Huỳnh Thanh Tâm', rating: 5, content: 'Bến Nhà Rồng trang nghiêm, cảm động. Rồi chiều đi bộ qua Cầu Mống ngắm hoàng hôn, tối ăn hải sản nướng Vĩnh Khánh — ngày hoàn hảo!', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&q=80' },
    { locality_id: 'thu-duc', full_name: 'Ngô Gia Hân', rating: 5, content: 'Bảo tàng Áo Dài quá đẹp, không gian vườn thơ mộng. Thuê áo dài chụp ảnh xong qua dạo bờ sông Thủ Thiêm ngắm skyline — perfect combo!', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80' },
    { locality_id: 'thu-duc', full_name: 'Bùi Đức Minh', rating: 4, content: 'Suối Tiên khá rộng, đi cả ngày không hết. Công viên nước sóng nhân tạo rất vui cho cả gia đình. Đi Metro từ Bến Thành tiện lắm.', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80' },
  ];

  const revStmt = db.prepare(`
    INSERT INTO locality_reviews (id, locality_id, full_name, avatar, rating, content, likes_count, comments_count, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  for (const r of reviews) {
    try {
      revStmt.run(uuidv4(), r.locality_id, r.full_name, r.avatar || '', r.rating, r.content, Math.floor(Math.random() * 30) + 5, Math.floor(Math.random() * 10));
    } catch (e) { /* ignore */ }
  }
}

// ─── Query Functions ──────────────────────────────────────────────
function getLocalityBySlug(slug) {
  return get('SELECT * FROM localities WHERE id = ? AND is_active = 1', [slug]);
}

function getLocalitySpots(localityId, type) {
  if (type && type !== 'all') {
    return all('SELECT * FROM locality_spots WHERE locality_id = ? AND type = ? AND is_active = 1 ORDER BY sort_order ASC', [localityId, type]);
  }
  return all('SELECT * FROM locality_spots WHERE locality_id = ? AND is_active = 1 ORDER BY sort_order ASC', [localityId]);
}

function getSpotBySlug(localityId, spotSlug) {
  return get('SELECT * FROM locality_spots WHERE locality_id = ? AND slug = ? AND is_active = 1', [localityId, spotSlug]);
}

function getLocalityReviews(localityId, limit = 20) {
  return all('SELECT * FROM locality_reviews WHERE locality_id = ? AND is_active = 1 ORDER BY created_at DESC LIMIT ?', [localityId, limit]);
}

function getLocalityPosters(localityId) {
  return all('SELECT * FROM locality_posters WHERE locality_id = ? AND is_active = 1 ORDER BY sort_order ASC', [localityId]);
}

function getLocalityStats(localityId) {
  const spotCount = get('SELECT COUNT(*) as total FROM locality_spots WHERE locality_id = ? AND is_active = 1', [localityId]);
  const reviewCount = get('SELECT COUNT(*) as total FROM locality_reviews WHERE locality_id = ? AND is_active = 1', [localityId]);
  const avgRating = get('SELECT AVG(rating) as avg FROM locality_reviews WHERE locality_id = ? AND is_active = 1', [localityId]);
  return {
    spots: spotCount ? spotCount.total : 0,
    reviews: reviewCount ? reviewCount.total : 0,
    avgRating: avgRating && avgRating.avg ? parseFloat(avgRating.avg).toFixed(1) : '5.0'
  };
}

function submitLocalityReview(data) {
  const id = uuidv4();
  run(
    `INSERT INTO locality_reviews (id, locality_id, spot_id, full_name, avatar, rating, content, images_json, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    [id, data.locality_id, data.spot_id || null, data.full_name, data.avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80', data.rating || 5, data.content, data.images_json || '[]']
  );
  return id;
}

// ─── Safe Image Asset Fixup for Existing DBs ─────────────────────
function migrateMicrositeAssets() {
  try {
    run(
      `UPDATE locality_spots SET cover_image = ? WHERE locality_id = 'quan-1' AND slug = 'dinh-doc-lap' AND cover_image LIKE '%photo-1555921015%'`,
      ['https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=1000']
    );
    run(
      `UPDATE locality_spots SET cover_image = ? WHERE locality_id = 'quan-1' AND slug = 'cho-ben-thanh' AND cover_image LIKE '%photo-1562602833%'`,
      ['https://commons.wikimedia.org/wiki/Special:FilePath/Ch%E1%BB%A3_B%E1%BA%BFn_Th%C3%A0nh,_2015.jpg?width=900']
    );
    run(
      `UPDATE locality_posters SET image_url = ?, title = ? WHERE locality_id = 'quan-1' AND image_url LIKE '%photo-1555921015%'`,
      ['https://commons.wikimedia.org/wiki/Special:FilePath/Independence_Palace_or_Reunification_Palace_(12110973526).jpg?width=1200', 'Di sản kiến trúc & Lịch sử Sài Gòn']
    );
  } catch (e) { /* ignore */ }
}

// ─── Init ─────────────────────────────────────────────────────────
initMicrositeSchema();
seedMicrositeData();
migrateMicrositeAssets();

module.exports = {
  getLocalityBySlug,
  getLocalitySpots,
  getSpotBySlug,
  getLocalityReviews,
  getLocalityPosters,
  getLocalityStats,
  submitLocalityReview
};
