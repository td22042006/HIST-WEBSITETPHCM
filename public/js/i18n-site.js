/**
 * i18n-site.js - Complete Bilingual VN ⇄ EN Engine for LECO-LINK TP.HCM
 * Covers 100% of static UI, homepage sections, DB-driven cards, Navbar, Footer,
 * Support Chat, AI Journey Planner (/hanh-trinh), and subpages with persistence.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'lecolink_lang';
  const originalTextMap = new WeakMap();
  const originalAttrMap = new WeakMap();

  // Exact key translations for [data-i18n] elements
  const KEY_DICT = {
    en: {
      heroHeadlineClean: 'Local Tourism & OCOP Commerce Ecosystem in Ho Chi Minh City',
      heroCtaPrimary: 'Start your journey now',
      searchBtn: 'Search',
      destTitleLead: 'Discover',
      destTitleItalic: 'Our Most Popular',
      destTitleTail: 'Local Destinations',
      ocopTitle: 'Signature',
      ocopSub: 'Certified 4-5 star local specialties from Ho Chi Minh City cooperatives and heritage villages.',
      destTitle: 'Tourism Localities',
      destSub: 'Explore the distinct charm of districts across Ho Chi Minh City & Thu Duc.',
      missionBadge: 'OUR MISSION',
      infoItem1Title: 'About LECO-LINK Ecosystem',
      infoItem2Title: '4-5 Star OCOP Showcase',
      infoItem3Title: '22 Districts & Interactive Map',
      newsTitle: 'City Pulse & Stories',
      reviewsTitle: 'Traveler',
      reviewsSub: 'Real experiences shared by visitors exploring Ho Chi Minh City.'
    }
  };

  // Exact full-string Vietnamese -> English dictionary (normalized trimmed match)
  const EXACT_EN = {
    // Navbar & Mobile Drawer
    'Trang Chủ': 'Home',
    'Trang chủ': 'Home',
    'Hành Trình AI': 'AI Planner',
    'Thiết Kế Hành Trình AI': 'AI Journey Planner',
    'Thiết kế Hành trình AI': 'AI Journey Planner',
    'Sản Phẩm OCOP': 'OCOP Products',
    'Sản phẩm OCOP': 'OCOP Products',
    'Địa Phương': 'Localities',
    'Địa Phương Du Lịch': 'Local Destinations',
    'Địa phương du lịch': 'Local Destinations',
    'Bản Đồ': 'Map',
    'Bản Đồ TP.HCM': 'HCMC Map',
    'Bản đồ TP.HCM': 'HCMC Map',
    'Tin Tức': 'News',
    'Tin tức': 'News',
    'Tin Tức & Cẩm Nang': 'News & Guides',
    'Tin tức & Cẩm nang': 'News & Guides',
    'Đánh Giá': 'Reviews',
    'Cảm Nhận Du Khách': 'Traveler Reviews',
    'Cảm nhận du khách': 'Traveler Reviews',
    'Đăng Nhập': 'Sign In',
    'Đăng Nhập Du Khách': 'Visitor Sign In',
    'Đăng ký': 'Sign Up',
    'Đăng xuất': 'Sign Out',
    'Kênh Bán Hàng': 'Seller Hub',
    'Khám phá hành trình ngay': 'Explore Journeys Now',
    'Quản trị CMS & Bán hàng': 'CMS & Seller Portal',
    'Bỏ qua đến nội dung chính': 'Skip to main content',

    // Hero & Search Dock
    'Hệ sinh thái kết nối du lịch và thương mại OCOP địa phương tại Thành phố Hồ Chí Minh':
      'Local Tourism & OCOP Commerce Ecosystem in Ho Chi Minh City',
    'Đặc sản OCOP 4-5★': '4-5★ OCOP Specialties',
    'Hỗ trợ du khách 24/7': '24/7 Traveler Support',
    'Tư vấn lịch trình & OCOP ngay': 'Instant itinerary & OCOP advice',
    'Tất cả': 'All',
    'Địa phương': 'Localities',
    'Linh hoạt': 'Flexible',
    'Nửa ngày': 'Half Day',
    '1 ngày': '1 Day',
    'Cuối tuần': 'Weekend',
    'Tìm': 'Search',
    'Tìm Quận 1, Cần Giờ, Củ Chi, mật ong OCOP...': 'Search District 1, Can Gio, Cu Chi, OCOP honey...',

    // Section 3: Bento
    'VỀ LECO-LINK TP.HCM': 'ABOUT LECO-LINK HCMC',
    'TP. Hồ Chí Minh không chỉ là một điểm đến - đó là một': 'Ho Chi Minh City is not just a destination - it is a',
    'TP. Hồ Chí Minh không chỉ là một điểm đến, mà còn là một': 'Ho Chi Minh City is not just a destination, it is also a',
    'hành trình sống động.': 'living journey.',
    'Điểm văn hóa - sinh thái': 'Cultural & Eco Spots',
    'Điểm đến Văn hóa & Sinh thái': 'Cultural & Eco Destinations',
    'Kết nối 22 Quận/Huyện & TP. Thủ Đức - kiểm duyệt chính thống cùng địa phương, làng nghề và HTX.':
      'Connecting 22 Districts & Thu Duc City - officially verified with local authorities, craft villages & cooperatives.',
    'Khám phá': 'Explore',
    'Video giới thiệu': 'Featured Video',
    'Khung Video LECO-LINK': 'LECO-LINK Video Showcase',
    'Khám phá TP.HCM sống động': 'Experience Vibrant Ho Chi Minh City',
    'Tải video MP4 hoặc dán link YouTube trong Admin → Ảnh & Video Toàn Web':
      'Upload MP4 video or paste a YouTube link in Admin → Sitewide Media Hub',
    'Sản phẩm OCOP 4-5★': '4-5★ OCOP Products',
    'Đặc sản bản địa đạt chuẩn chất lượng, truy xuất nguồn gốc minh bạch từ HTX & làng nghề.':
      'Certified local specialties with transparent origin from cooperatives & heritage craft villages.',
    'Xem OCOP': 'Browse OCOP',

    // Section 4: Coverflow Localities
    'HÀNH TRÌNH CỦA BẠN': 'YOUR JOURNEY',
    'Khám Phá': 'Discover',
    'Những Địa Phương': 'Most Iconic',
    'Nổi Bật Nhất TP.HCM': 'Localities in HCMC',
    'Xem Tất Cả Địa Phương': 'View All Localities',
    'Trải nghiệm số': 'Digital Experience',
    'Quận 1': 'District 1',
    'Quận 1 - Trung Tâm Di Sản': 'District 1 - Heritage Heart',
    'Trung tâm Thành phố': 'City Center',
    'Di sản & Đô thị': 'Heritage & Urban',
    '1 - 2 ngày • 25+ điểm đến': '1-2 Days • 25+ Landmarks',
    'Trái tim năng động của TP.HCM với Dinh Độc Lập, Nhà thờ Đức Bà, Bưu điện Thành phố, Chợ Bến Thành và Phố đi bộ Nguyễn Huệ.':
      'The vibrant heart of HCMC featuring Independence Palace, Notre-Dame Cathedral, Central Post Office, Ben Thanh Market & Nguyen Hue Walking Street.',
    'Cần Giờ': 'Can Gio',
    'Cần Giờ - Rừng Ngập Mặn': 'Can Gio - Mangrove Biosphere',
    'Huyện Cần Giờ': 'Can Gio District',
    'Du lịch Sinh thái': 'Eco Tourism',
    '1 ngày • 12+ điểm sinh thái': '1 Day • 12+ Eco Spots',
    'Lá phổi xanh phía Đông Nam TP.HCM nổi bật với rừng đước bạt ngàn, Đảo Khỉ, chiến khu Rừng Sác và các sản phẩm OCOP biển rừng.':
      'The green lung of southeastern HCMC with UNESCO mangrove forests, Monkey Island, Rung Sac Base & coastal OCOP specialties.',
    'Củ Chi': 'Cu Chi',
    'Củ Chi - Đất Thép Thành Đồng': 'Cu Chi - Historic Land',
    'Huyện Củ Chi': 'Cu Chi District',
    'Lịch sử & Làng nghề': 'History & Crafts',
    'Nửa ngày - 1 ngày': 'Half Day - 1 Day',
    'Khám phá hệ thống địa đạo huyền thoại dài hơn 250 km cùng làng nghề bánh tráng truyền thống và nông trại xanh Củ Chi.':
      'Explore the legendary 250 km underground tunnel network alongside traditional rice paper craft villages and green farms.',
    'Quận 4': 'District 4',
    'Quận 4 - Bến Nhà Rồng': 'District 4 - Nha Rong Wharf',
    'Văn hóa & Ẩm thực': 'Culture & Street Food',
    '3 - 4 giờ • Ven sông Sài Gòn': '3-4 Hours • Saigon Riverside',
    'Địa danh lịch sử thiêng liêng bên dòng sông Sài Gòn gắn liền với hành trình tìm đường cứu nước, kết hợp thiên đường ẩm thực đường phố.':
      'Sacred historic landmark along the Saigon River paired with one of the city’s most celebrated street-food paradises.',
    'Bình Chánh': 'Binh Chanh',
    'Bình Chánh - Làng Mai Bình Lợi': 'Binh Chanh - Binh Loi Apricot Village',
    'Làng nghề & Sinh thái': 'Craft Villages & Eco',
    '1 ngày • Miền Tây giữa Sài Gòn': '1 Day • Countryside Retreat',
    'Vùng sinh thái thanh bình với Làng Mai Vàng Bình Lợi, Chùa Thanh Tâm, Công viên văn hóa Láng Le và các workshop trải nghiệm bản địa.':
      'Peaceful eco-countryside home to Binh Loi Yellow Apricot Village, Thanh Tam Pagoda, Lang Le Park & hands-on local workshops.',
    'TP. Thủ Đức': 'Thu Duc City',
    'TP. Thủ Đức - Đô Thị Sáng Tạo': 'Thu Duc City - Creative Hub',
    'Văn hóa & Sáng tạo': 'Culture & Innovation',
    '1 ngày • Phía Đông Thành phố': '1 Day • Eastern HCMC',
    'Không gian đô thị sáng tạo bên sông Sài Gòn với công viên bờ sông Thủ Thiêm, Bảo tàng Áo Dài và Khu du lịch văn hóa Suối Tiên.':
      'A creative riverside hub featuring Thu Thiem Riverfront Park, Ao Dai Museum, and Suoi Tien Cultural Park.',

    // Section 5: 5 Categories
    'Chọn cách bạn muốn khám phá': 'Choose How You Want to Explore',
    '22 Quận/Huyện & Thủ Đức': '22 Districts & Thu Duc',
    'Đặc sản đạt chuẩn 4-5★': 'Certified 4-5★ Specialties',
    'Tương tác trực quan 22 vùng': 'Interactive 22-District Map',
    'Câu chuyện & lịch trình mới': 'Fresh Stories & Guides',
    '4.9/5 từ 1,250+ du khách': '4.9/5 from 1,250+ Travelers',

    // Section 6: OCOP
    'TINH HOA ĐẶC SẢN ĐỊA PHƯƠNG': 'SIGNATURE LOCAL SPECIALTIES',
    'Sản Phẩm': 'Signature',
    'OCOP Tiêu Biểu': 'OCOP Products',
    'Đặc sản địa phương đạt chuẩn 4-5 sao của TP.HCM, minh bạch nguồn gốc từ HTX & làng nghề.':
      'Certified 4-5 star local specialties of Ho Chi Minh City with transparent origin from cooperatives & craft villages.',
    'Xem tất cả OCOP': 'View All OCOP',
    'Xem chi tiết': 'View Details',
    'Mật ong rừng Cần Giờ': 'Can Gio Mangrove Forest Honey',
    'Mật ong thiên nhiên thu hoạch từ rừng ngập mặn Cần Giờ - khu dự trữ sinh quyển thế giới, hương vị thanh khiết, giàu khoáng chất.':
      'Pure natural honey harvested from the Can Gio UNESCO Biosphere Reserve mangroves - delicate floral aroma and rich in minerals.',
    'Rau sạch VietGAP': 'Cu Chi VietGAP Organic Greens',
    'Nông sản xanh đạt chuẩn VietGAP tại vùng nông nghiệp công nghệ cao Củ Chi.':
      'Clean, pesticide-safe greens grown to VietGAP standards in Cu Chi’s high-tech agricultural zone.',
    'Cà phê rang xay': 'Saigon Heritage Roasted Coffee',
    'Quận 1 & TP. Thủ Đức': 'District 1 & Thu Duc City',
    'Dòng cà phê đặc sản mang đậm văn hóa cà phê sữa đá Sài Gòn, rang mộc giữ trọn hương thơm.':
      'Specialty small-batch roasted coffee celebrating Saigon’s iconic iced milk coffee heritage.',
    'Khô cá dứa Cần Giờ': 'Can Gio Sun-Dried Pineapple Fish',
    'Thịt cá dẻo thơm, ít mặn, đóng gói hút chân không đạt chuẩn an toàn thực phẩm.':
      'Tender, lightly salted sun-dried pangasius from Can Gio, vacuum-sealed to strict food-safety standards.',
    'Thủ công mỹ nghệ': 'Heritage Handicrafts & Incense',
    'Bình Chánh & Quận 5': 'Binh Chanh & District 5',
    'Mây tre đan, nhang trầm và gốm thủ công tinh xảo từ các làng nghề truyền thống.':
      'Hand-woven rattan, herbal incense, and artisan ceramics crafted in heritage villages.',
    'Bánh tráng Củ Chi': 'Cu Chi Traditional Rice Paper',
    'Nghề tráng bánh truyền thống hơn 100 năm tuổi tại Phú Hòa Đông, bánh mỏng dai, thơm vị gạo mới.':
      'Over 100 years of Phu Hoa Dong rice paper heritage - silky, chewy texture with fragrant fresh rice aroma.',

    // Section 7: Digital Ecosystem
    'HỆ SINH THÁI SỐ': 'DIGITAL ECOSYSTEM',
    'Hành trình': 'Personalized',
    'cá nhân hóa': 'Journeys',
    'Khám phá theo nhịp điệu riêng của bạn - quét QR Check-in tích điểm Hộ chiếu Du khách, mua sắm đặc sản trực tiếp từ HTX & hộ kinh doanh chuẩn OCOP tại 22 quận/huyện.':
      'Explore at your own pace - scan QR Check-in codes to earn Traveler Passport rewards and shop authentic OCOP specialties directly from local cooperatives across 22 districts.',
    'Thiết Kế Hành Trình Riêng': 'Design Your Custom Journey',
    'Di sản & Văn hóa': 'Heritage & Culture',
    'Đặc sản OCOP': 'OCOP Specialties',
    'Sinh thái & Làng nghề': 'Eco & Craft Villages',
    'Trải Nghiệm & Sản Phẩm Đặc Trưng': 'Signature Experiences & Products',
    'Bản Sắc Sài Gòn - TP.HCM': 'Essence of Saigon - HCMC',
    'Từ trung tâm di sản đến sinh thái ngoại thành': 'From heritage downtown to lush countryside',
    'Khám phá OCOP': 'Explore OCOP',
    'OCOP 4-5★': '4-5★ OCOP Items',
    '4 Mùa': '4 Seasons',
    'Lễ hội & Trải nghiệm': 'Festivals & Experiences',

    // Section 8: Our Mission & Map
    'SỨ MỆNH CỦA CHÚNG TÔI': 'OUR MISSION',
    'BẢN ĐỒ SỐ TRỰC QUAN': 'OUR MISSION',
    'Kết Nối': 'Connecting',
    '22 Quận/Huyện': '22 Districts & Thu Duc',
    'Giới Thiệu Hệ Sinh Thái LECO-LINK': 'About LECO-LINK Ecosystem',
    'Nền tảng thông tin trực quan tổng hợp di sản, lễ hội, ẩm thực và bản đồ hành trình du lịch Thành phố Hồ Chí Minh theo mô hình chuẩn hóa địa phương.':
      'A unified visual platform aggregating heritage, festivals, cuisine, and local travel routes across Ho Chi Minh City with official locality verification.',
    'Kết Nối Sản Phẩm OCOP 4-5 Sao': 'Connecting 4-5 Star OCOP Specialties',
    'Quảng bá trực tiếp đặc sản Cần Giờ, Củ Chi, Bình Chánh và các làng nghề truyền thống giúp du khách tìm hiểu nguồn gốc và trải nghiệm bản địa.':
      'Directly promoting certified specialties from Can Gio, Cu Chi, Binh Chanh, and craft villages so visitors discover genuine local origins.',
    'Bản Đồ & Hành Trình 22 Quận/Huyện': '22-District Map & Routes',
    'Trải nghiệm trọn vẹn từ trung tâm đô thị hiện đại đến vùng sinh thái ngoại thành qua bản đồ số thực tế phân vùng từng địa phương.':
      'Navigate seamlessly from modern urban landmarks to serene eco-retreats via an interactive, locality-zoned digital map.',
    'Mở bản đồ toàn trang': 'Open Fullscreen Map',
    'Ảnh Thành Phố': 'City View',
    'Toàn cảnh TP. Hồ Chí Minh & Sông Sài Gòn': 'Ho Chi Minh City Skyline & Saigon River',
    '300+ năm lịch sử': '300+ Years of Heritage',
    'Toàn cảnh TP.HCM': 'Reset City View',
    'Quận 1 & Trung tâm': 'District 1 & City Center',
    'Dinh Độc Lập, Nhà thờ Đức Bà, Chợ Bến Thành, Phố đi bộ Nguyễn Huệ.':
      'Independence Palace, Notre-Dame Cathedral, Ben Thanh Market & Nguyen Hue Walking Street.',
    'Trung tâm Di sản': 'Heritage Core',

    // Section 9: News & Marquee
    'TIN TỨC & CẨM NANG': 'NEWS & TRAVEL GUIDES',
    'Nhịp Sống &': 'City Pulse &',
    'Trải Nghiệm': 'Experiences',
    'Khám phá Thành phố qua những góc nhìn bản địa, cẩm nang thực tế và câu chuyện du lịch sống động từng khoảnh khắc.':
      'Discover Ho Chi Minh City through local perspectives, practical guides, and vivid everyday travel stories.',
    'Xem tất cả tin tức': 'View All News',
    'TIN TỨC': 'NEWS',
    'Xem bài viết': 'Read Article',
    'Thành phố Hồ Chí Minh: Khám phá hệ sinh thái du lịch đa trải nghiệm cùng LECO-LINK':
      'Ho Chi Minh City: Discover a Multi-Experience Tourism Ecosystem with LECO-LINK',
    'THÀNH PHỐ HỒ CHÍ MINH: KHÁM PHÁ HỆ SINH THÁI DU LỊCH ĐA TRẢI NGHIỆM CÙNG LECO-LINK':
      'HO CHI MINH CITY: DISCOVER A MULTI-EXPERIENCE TOURISM ECOSYSTEM WITH LECO-LINK',
    'Nhà thờ Tân Định - Khám phá nhà thờ màu hồng nổi tiếng tại TP.HCM':
      'Tan Dinh Church - Discovering Ho Chi Minh City’s Iconic Pink Landmark',
    'Bảo tàng Mỹ thuật TP.HCM: Khám phá Dinh chú Hỏa và những kho báu nghệ thuật':
      'HCMC Museum of Fine Arts: Exploring Hui Bon Hoa Mansion & Art Treasures',
    'LECO-LINK TP.HCM': 'LECO-LINK HCMC',
    'DU LỊCH BẢN ĐỊA 22 QUẬN/HUYỆN': 'LOCAL TOURISM ACROSS 22 DISTRICTS',
    'ĐẶC SẢN OCOP 4-5★': '4-5★ OCOP SPECIALTIES',
    'HÀNH TRÌNH AI CÁ NHÂN HÓA': 'PERSONALIZED AI JOURNEYS',
    'TRẢI NGHIỆM LÀNG NGHỀ & SINH THÁI': 'CRAFT VILLAGES & ECO EXPERIENCES',

    // Section 10: Reviews
    'CỘNG ĐỒNG DU KHÁCH': 'TRAVELER COMMUNITY',
    'Cảm Nhận': 'Traveler',
    'Du Khách': 'Stories',
    'Chia sẻ thực tế từ những du khách đã trải nghiệm Thành phố Hồ Chí Minh.':
      'Authentic stories from visitors exploring Ho Chi Minh City.',
    'Gửi đánh giá': 'Write a Review',
    'Xem tất cả': 'View All',
    '1,250+ đánh giá': '1,250+ reviews',

    // Section 11: Partners
    'Mạng Lưới Hợp Tác & Đồng Hành': 'Partner & Ecosystem Network',
    'Đơn Vị Tài Trợ,': 'Sponsors,',
    'HTX & Hộ Kinh Doanh': 'Cooperatives & Local Merchants',
    'Đồng hành cùng các cơ quan xúc tiến du lịch, nhà tài trợ, hợp tác xã và doanh nghiệp OCOP tiêu biểu kiến tạo hệ sinh thái số LECO-LINK TP.HCM.':
      'Collaborating with tourism boards, sponsors, cooperatives, and certified OCOP enterprises to build the LECO-LINK HCMC digital ecosystem.',
    'Đăng ký Đối tác / HTX': 'Partner / Cooperative Signup',
    'Nhà tài trợ chính': 'Lead Sponsor',
    'Nhà tài trợ': 'Sponsor',
    'Hợp tác xã': 'Cooperative',
    'Hộ kinh doanh': 'Local Merchant',
    'Cơ quan đối tác': 'Official Partner',
    'Đơn vị đồng hành': 'Ecosystem Partner',
    'Đối tác hệ sinh thái LECO-LINK TP.HCM': 'LECO-LINK HCMC Ecosystem Partner',

    // Footer & Support Widget
    'Thông tin kiểm duyệt chính thống': 'Officially Verified Information',
    'Du lịch xanh bền vững': 'Sustainable Green Tourism',
    'Đặc sản OCOP 4-5 sao': '4-5 Star OCOP Specialties',
    'LECO-LINK là nền tảng số kết nối du lịch bản địa, sản phẩm OCOP 4-5 sao, hợp tác xã và hộ kinh doanh tại 22 quận/huyện & TP. Thủ Đức.':
      'LECO-LINK is the digital platform connecting local tourism, 4-5 star OCOP specialties, cooperatives, and merchants across 22 districts & Thu Duc City.',
    'Về Chúng Tôi': 'About Us',
    'Giới thiệu LECO-LINK': 'About LECO-LINK',
    'Đăng ký Chủ bán hàng (HTX/HKD)': 'Merchant & Cooperative Registration',
    'Điều khoản dịch vụ': 'Terms of Service',
    'Chính sách bảo mật': 'Privacy Policy',
    'Cổng Quản trị CMS': 'CMS Admin Portal',
    'Liên Hệ & Hỗ Trợ 24/7': 'Contact & 24/7 Support',
    'Hỗ trợ 24/7': '24/7 Support',
    'Hỗ Trợ Du Khách 24/7': '24/7 Traveler Support',
    'LECO-LINK TP.HCM đang trực tuyến': 'LECO-LINK HCMC is online now',
    'Xin chào! Bạn cần tư vấn lịch trình du lịch TP.HCM, đặc sản OCOP hay hỗ trợ đăng ký gian hàng HTX/HKD? Nhắn cho LECO-LINK ngay nhé!':
      'Hello! Need help planning a Ho Chi Minh City itinerary, buying OCOP specialties, or registering a cooperative storefront? Message LECO-LINK now!',
    'Gợi ý lịch trình': 'Itinerary Ideas',
    'Mua OCOP': 'Shop OCOP',
    'Đăng ký bán hàng': 'Become a Seller',
    '© 2026 LECO-LINK TP.HCM - Hệ sinh thái Du lịch & OCOP Địa phương':
      '© 2026 LECO-LINK HCMC - Local Tourism & OCOP Ecosystem',

    // AI Journey Planner (/hanh-trinh)
    'Du lịch sâu hơn, sống trọn bản địa': 'Travel deeper, live local',
    'Nhập mong muốn của bạn - AI tự phân tích điểm đến kiểm duyệt chính thống, đặc sản OCOP 4-5★ và dự toán ngân sách tại TP. Hồ Chí Minh.':
      'Describe your ideal trip - AI curates verified local landmarks, 4-5★ OCOP specialties, and a realistic budget across Ho Chi Minh City.',
    'VD: Lên lịch trình 2 ngày khám phá Bình Lợi & Quận 1 cho 2 người, ngân sách 1.5 triệu, thích làng nghề & OCOP...':
      'e.g. Plan a 2-day trip to Binh Loi & District 1 for 2 people, 1.5M VND budget, local crafts & OCOP...',
    'Sinh thái & Làng nghề': 'Eco & Crafts',
    'Di sản & Văn hóa': 'Heritage & Culture',
    'Ẩm thực & OCOP': 'Food & OCOP',
    'Thử nhanh:': 'Try a prompt:',
    'LỘ TRÌNH ĐƯỢC AI ĐỀ XUẤT': 'AI-CURATED ITINERARY',
    'Lưu hành trình': 'Save Trip',
    'Sao chép': 'Copy',
    'In / PDF': 'Print / PDF',
    'Dữ liệu kết nối chính quyền địa phương': 'Verified with local authorities',
    'Điểm đến không thể bỏ lỡ': 'Must-Visit Places',
    'Bấm vào từng thẻ để định vị trên bản đồ, hoặc bỏ tích để tùy chỉnh ngân sách trực tiếp.':
      'Click any card to focus on the map, or uncheck stops to recalculate your budget live.',
    'GỢI Ý THEO TUYẾN HÀNH TRÌNH': 'MATCHED TO YOUR ROUTE',
    'Đặc sản': 'OCOP Products',
    'OCOP 4-5★': '4-5★ OCOP',
    'bạn không thể bỏ lỡ': 'You Can’t Miss',
    'GIỮ TRỌN TRONG NGÂN SÁCH': 'KEEPS WITHIN YOUR BUDGET',
    'Dự toán chi phí': 'Smart & Transparent',
    'thông minh & minh bạch': 'Budget Tracker',
    'Tổng dự toán chuyến đi': 'Estimated Trip Total',
    'HỘ CHIẾU HÀNH TRÌNH': 'TRIP PASSPORT',
    'Hành trình đã lưu của bạn': 'Your Saved Journeys',
    'đã lưu của bạn': 'Saved Journeys',
    'Chưa có hành trình nào được lưu': 'No saved journeys yet',
    'Mở lại lộ trình': 'Reopen Itinerary',
    'Muốn đổi gì? VD: Giảm ngân sách xuống 900k, thêm Cần Giờ...': 'Refine trip? e.g. Lower budget to 900k, add Can Gio...',
    '💸 Tiết kiệm hơn': '💸 More Budget-Friendly',
    '✳ Thêm OCOP': '✳ Add OCOP Stops',
    '🗓️ Thành 2 ngày': '🗓️ Extend to 2 Days',
    '🌸 Bình Lợi & Quận 1 · 2 ngày · 1.5tr': '🌸 Binh Loi & District 1 · 2 Days · 1.5M',
    '🌿 Cần Giờ sinh thái · 1 ngày · 1.2tr': '🌿 Can Gio Eco · 1 Day · 1.2M',
    '🏛️ Quận 1 & Củ Chi · Gia đình 4 người': '🏛️ District 1 & Cu Chi · Family of 4',
    '🍜 Ẩm thực Quận 4 · Nửa ngày · 700k': '🍜 District 4 Food · Half Day · 700k',
    'Đăng nhập để lưu': 'Sign In to Save',
    'Cập nhật hành trình': 'Update Journey',
    'Thêm điểm đến': 'Add Stop',
    'Chỉ đường Google Maps': 'Google Maps Directions',
    'Đăng nhập để lưu & quản lý hành trình cá nhân': 'Sign in to save & manage your personal journeys',
    'Đăng nhập ngay': 'Sign In Now',
    'Đăng ký miễn phí': 'Sign Up Free',
    'Đăng nhập để lưu hành trình': 'Sign In to Save Journey',
    'Đăng nhập & Lưu ngay': 'Sign In & Save Now',
    'Chưa có tài khoản? Đăng ký miễn phí': 'New here? Create a free account',
    'Thêm điểm đến vào hành trình': 'Add Verified Stop to Journey',
    'Đánh dấu đã đi': 'Mark Visited',
    'Đã đi': 'Visited'
  };

  // Partial pattern replacements for dynamic strings (counts, dates, partner names, reviews)
  const PATTERN_EN = [
    [/^Thành phố Hồ Chí Minh/i, 'Ho Chi Minh City'],
    [/Quận\/Huyện/g, 'Districts'],
    [/Quận (\d+)/g, 'District $1'],
    [/Huyện Cần Giờ/g, 'Can Gio District'],
    [/Huyện Củ Chi/g, 'Cu Chi District'],
    [/TP\. Thủ Đức/g, 'Thu Duc City'],
    [/TP\.HCM/g, 'HCMC'],
    [/Văn phòng ([\d:-]+) \(T2-T7\)/g, 'Office $1 (Mon-Sat)'],
    [/Miễn phí tư vấn/g, 'Free Consultation'],
    [/(\d+) ngày/g, '$1 days'],
    [/(\d+) người/g, '$1 travelers'],
    [/Đi điểm này/g, 'Include stop'],
    [/Đã chọn/g, 'Selected'],
    [/Thêm$/g, 'Add'],
    [/Vào cổng miễn phí/g, 'Free entry'],
    [/Sở Du lịch/g, 'Department of Tourism'],
    [/Hội đồng OCOP/g, 'OCOP Council'],
    [/HTX Nông nghiệp & Thủy sản Cần Giờ/g, 'Can Gio Agriculture & Fisheries Cooperative'],
    [/HTX Hoa Mai Vàng Bình Lợi/g, 'Binh Loi Yellow Apricot Cooperative'],
    [/Làng Nghề Bánh Tráng Phú Hòa Đông/g, 'Phu Hoa Dong Rice Paper Craft Village'],
    [/KDL Sinh thái Vàm Sát/g, 'Vam Sat Eco-Tourism Park'],
    [/Lụa & Thủ công Mỹ nghệ Thủ Đức/g, 'Thu Duc Silk & Artisan Crafts']
  ];

  function translateText(raw, lang) {
    if (lang !== 'en') return raw;
    const trimmed = raw.trim();
    if (!trimmed) return raw;

    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];

    if (EXACT_EN[trimmed]) {
      return lead + EXACT_EN[trimmed] + trail;
    }

    let out = trimmed;
    for (const [re, rep] of PATTERN_EN) {
      out = out.replace(re, rep);
    }
    return lead + out + trail;
  }

  function applyTreeTranslation(lang, root) {
    const scope = root || document.body;
    if (!scope) return;

    // 1. Key-based elements
    scope.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (!originalAttrMap.has(el)) {
        originalAttrMap.set(el, { text: el.textContent });
      }
      if (lang === 'en' && KEY_DICT.en[key]) {
        el.textContent = KEY_DICT.en[key];
      } else if (lang === 'vi') {
        const orig = originalAttrMap.get(el);
        if (orig && orig.text !== undefined) el.textContent = orig.text;
      }
    });

    // 2. Text nodes via TreeWalker
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'CODE' || tag === 'TEXTAREA') {
          return NodeFilter.FILTER_REJECT;
        }
        if (parent.hasAttribute('data-i18n') || parent.closest('[data-no-i18n]')) {
          return NodeFilter.FILTER_REJECT;
        }
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const nodes = [];
    let cur;
    while ((cur = walker.nextNode())) nodes.push(cur);

    nodes.forEach((node) => {
      if (!originalTextMap.has(node)) {
        originalTextMap.set(node, node.nodeValue);
      }
      const orig = originalTextMap.get(node);
      if (lang === 'vi') {
        if (node.nodeValue !== orig) node.nodeValue = orig;
      } else {
        const translated = translateText(orig, 'en');
        if (node.nodeValue !== translated) node.nodeValue = translated;
      }
    });

    // 3. Input/Textarea placeholders
    scope.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
      if (!originalAttrMap.has(el)) {
        originalAttrMap.set(el, { placeholder: el.getAttribute('placeholder') || '' });
      }
      const orig = originalAttrMap.get(el).placeholder;
      if (lang === 'vi') {
        el.setAttribute('placeholder', orig);
      } else {
        el.setAttribute('placeholder', translateText(orig, 'en'));
      }
    });
  }

  let currentLang = 'vi';
  let observer = null;
  let debounceTimer = null;

  function setLanguage(lang, persist = true) {
    currentLang = lang === 'en' ? 'en' : 'vi';
    document.documentElement.lang = currentLang;

    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, currentLang); } catch (_) {}
    }

    document.querySelectorAll('.lang-pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.lang === currentLang);
    });

    if (observer) observer.disconnect();
    applyTreeTranslation(currentLang, document.body);
    startObserver();
  }

  function startObserver() {
    if (currentLang !== 'en' || !document.body) return;
    if (!observer) {
      observer = new MutationObserver(() => {
        if (currentLang !== 'en') return;
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          observer.disconnect();
          applyTreeTranslation('en', document.body);
          observer.observe(document.body, { childList: true, subtree: true });
        }, 120);
      });
    }
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    document.querySelectorAll('.lang-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        setLanguage(pill.dataset.lang || 'vi', true);
      });
    });

    let saved = 'vi';
    try { saved = localStorage.getItem(STORAGE_KEY) || 'vi'; } catch (_) {}
    if (saved === 'en') {
      setLanguage('en', false);
    }
  }

  window.LecoI18n = { setLanguage, getLanguage: () => currentLang };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
