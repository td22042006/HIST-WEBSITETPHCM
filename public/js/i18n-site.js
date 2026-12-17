/**
 * i18n-site.js - Complete Bilingual VN ⇄ EN Engine for LECO-LINK TP.HCM
 * Covers 100% of static UI, homepage sections, DB-driven cards, Navbar, Footer,
 * Support Chat, AI Journey Planner (/hanh-trinh), subpages, and locality microsites.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'lecolink_lang';
  const originalTextMap = new WeakMap();
  const originalAttrMap = new WeakMap();
  let originalDocTitle = null;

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
      destSub: 'Explore the distinct charm of 168 wards, communes & special zone across Ho Chi Minh City.',
      missionBadge: 'OUR MISSION',
      infoItem1Title: 'About LECO-LINK Ecosystem',
      infoItem2Title: '4-5 Star OCOP Showcase',
      infoItem3Title: '168 Wards, Communes & Interactive Map',
      newsTitle: 'City Pulse & Stories',
      reviewsTitle: 'Traveler',
      reviewsSub: 'Real experiences shared by visitors exploring Ho Chi Minh City.'
    }
  };

  // Exact full-string Vietnamese -> English dictionary (normalized whitespace match)
  const EXACT_EN = {
    // Navbar, Mobile Drawer, Common Buttons & PWA
    'Trang Chủ': 'Home',
    'Trang chủ': 'Home',
    'Về Trang Chủ': 'Back to Home',
    'Hành Trình AI': 'AI Planner',
    'Thiết Kế Hành Trình AI': 'AI Journey Planner',
    'Thiết kế Hành trình AI': 'AI Journey Planner',
    'Sản Phẩm OCOP': 'OCOP Products',
    'Sản phẩm OCOP': 'OCOP Products',
    'Địa Phương': 'Localities',
    'Địa Phương Du Lịch': 'Local Destinations',
    'Địa phương du lịch': 'Local Destinations',
    'Địa phương Du lịch': 'Local Destinations',
    'Bản Đồ': 'Map',
    'Bản đồ': 'Map',
    'Bản Đồ TP.HCM': 'HCMC Map',
    'Bản đồ TP.HCM': 'HCMC Map',
    'Tin Tức': 'News',
    'Tin tức': 'News',
    'Tin Tức & Cẩm Nang': 'News & Guides',
    'Tin tức & Cẩm nang': 'News & Guides',
    'Tin tức & Trải nghiệm': 'News & Experiences',
    'Đánh Giá': 'Reviews',
    'Đánh giá': 'Reviews',
    'Cảm Nhận Du Khách': 'Traveler Reviews',
    'Cảm nhận du khách': 'Traveler Reviews',
    'Đăng Nhập': 'Sign In',
    'Đăng nhập': 'Sign In',
    'Đăng Nhập Du Khách': 'Visitor Sign In',
    'Đăng ký': 'Sign Up',
    'Đăng xuất': 'Sign Out',
    'Kênh Bán Hàng': 'Seller Hub',
    'Khám phá hành trình ngay': 'Explore Journeys Now',
    'Quản trị CMS & Bán hàng': 'CMS & Seller Portal',
    'Bỏ qua đến nội dung chính': 'Skip to main content',
    'Cài App LECO-LINK': 'Install LECO-LINK App',
    'Tìm kiếm': 'Search',
    'Danh sách': 'List View',

    // Page Titles
    'LECO-LINK — LOCAL ECOSYSTEM LINK': 'LECO-LINK - LOCAL ECOSYSTEM LINK',
    'LECO-LINK - LOCAL ECOSYSTEM LINK': 'LECO-LINK - LOCAL ECOSYSTEM LINK',
    'AI Thiết Kế Hành Trình - LECO-LINK TP.HCM': 'AI Journey Planner - LECO-LINK HCMC',
    'Sản phẩm OCOP - LECO-LINK': 'OCOP Products - LECO-LINK',
    'Địa phương Du lịch - LECO-LINK': 'Local Destinations - LECO-LINK',
    'Bản đồ TP.HCM - LECO-LINK': 'HCMC Interactive Map - LECO-LINK',
    'Tin tức & Trải nghiệm - LECO-LINK': 'News & Experiences - LECO-LINK',
    'Cảm nhận Du khách - LECO-LINK': 'Traveler Reviews - LECO-LINK',
    'Về Chúng Tôi & Liên Hệ - LECO-LINK': 'About & Contact - LECO-LINK',
    'Đăng nhập - LECO-LINK TP.HCM': 'Sign In - LECO-LINK HCMC',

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
    'Tìm Phường Bến Thành, Xã Cần Giờ, Xã Củ Chi, mật ong OCOP...': 'Search Ben Thanh Ward, Can Gio, Cu Chi, OCOP honey...',
    'Tìm Quận 1, Cần Giờ, Củ Chi, mật ong OCOP...': 'Search Ben Thanh Ward, Can Gio, Cu Chi, OCOP honey...',

    // Section 3: Bento
    'VỀ LECO-LINK TP.HCM': 'ABOUT LECO-LINK HCMC',
    'TP. Hồ Chí Minh không chỉ là một điểm đến - đó là một': 'Ho Chi Minh City is not just a destination - it is a',
    'TP. Hồ Chí Minh không chỉ là một điểm đến, mà còn là một': 'Ho Chi Minh City is not just a destination, it is also a',
    'hành trình sống động.': 'living journey.',
    'Điểm văn hóa - sinh thái': 'Cultural & Eco Spots',
    'Điểm đến Văn hóa & Sinh thái': 'Cultural & Eco Destinations',
    'Kết nối 168 phường, xã và đặc khu - kiểm duyệt chính thống cùng địa phương, làng nghề và HTX.':
      'Connecting 168 wards, communes & special zone - officially verified with local authorities, craft villages & cooperatives.',
    'Kết nối 22 Quận/Huyện & TP. Thủ Đức - kiểm duyệt chính thống cùng địa phương, làng nghề và HTX.':
      'Connecting 168 wards, communes & special zone - officially verified with local authorities, craft villages & cooperatives.',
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
    'Phường Bến Thành': 'Ben Thanh Ward',
    'Quận 1': 'Ben Thanh Ward',
    'Quận 1 - Trung Tâm Di Sản': 'Ben Thanh Ward - Heritage Heart',
    'Trung tâm Thành phố': 'City Center',
    'Di sản & Đô thị': 'Heritage & Urban',
    '1 - 2 ngày • 25+ điểm đến': '1-2 Days • 25+ Landmarks',
    'Trái tim năng động của TP.HCM với Dinh Độc Lập, Nhà thờ Đức Bà, Bưu điện Thành phố, Chợ Bến Thành và Phố đi bộ Nguyễn Huệ.':
      'The vibrant heart of HCMC featuring Independence Palace, Notre-Dame Cathedral, Central Post Office, Ben Thanh Market & Nguyen Hue Walking Street.',
    'Xã Cần Giờ': 'Can Gio Commune',
    'Cần Giờ': 'Can Gio',
    'Cần Giờ - Rừng Ngập Mặn': 'Can Gio - Mangrove Biosphere',
    'Huyện Cần Giờ': 'Can Gio Commune',
    'Du lịch Sinh thái': 'Eco Tourism',
    '1 ngày • 12+ điểm sinh thái': '1 Day • 12+ Eco Spots',
    'Lá phổi xanh phía Đông Nam TP.HCM nổi bật với rừng đước bạt ngàn, Đảo Khỉ, chiến khu Rừng Sác và các sản phẩm OCOP biển rừng.':
      'The green lung of southeastern HCMC with UNESCO mangrove forests, Monkey Island, Rung Sac Base & coastal OCOP specialties.',
    'Xã Củ Chi': 'Cu Chi Commune',
    'Củ Chi': 'Cu Chi',
    'Củ Chi - Đất Thép Thành Đồng': 'Cu Chi - Historic Land',
    'Huyện Củ Chi': 'Cu Chi Commune',
    'Lịch sử & Làng nghề': 'History & Crafts',
    'Nửa ngày - 1 ngày': 'Half Day - 1 Day',
    'Khám phá hệ thống địa đạo huyền thoại dài hơn 250 km cùng làng nghề bánh tráng truyền thống và nông trại xanh Củ Chi.':
      'Explore the legendary 250 km underground tunnel network alongside traditional rice paper craft villages and green farms.',
    'Phường Khánh Hội': 'Khanh Hoi Ward',
    'Quận 4': 'Khanh Hoi Ward',
    'Quận 4 - Bến Nhà Rồng': 'Khanh Hoi Ward - Nha Rong Wharf',
    'Văn hóa & Ẩm thực': 'Culture & Street Food',
    '3 - 4 giờ • Ven sông Sài Gòn': '3-4 Hours • Saigon Riverside',
    'Địa danh lịch sử thiêng liêng bên dòng sông Sài Gòn gắn liền với hành trình tìm đường cứu nước, kết hợp thiên đường ẩm thực đường phố.':
      'Sacred historic landmark along the Saigon River paired with one of the city’s most celebrated street-food paradises.',
    'Xã Bình Lợi': 'Binh Loi Commune',
    'Bình Chánh': 'Binh Loi Commune',
    'Bình Chánh - Làng Mai Bình Lợi': 'Binh Loi Apricot Craft Village',
    'Làng nghề & Sinh thái': 'Craft Villages & Eco',
    '1 ngày • Miền Tây giữa Sài Gòn': '1 Day • Countryside Retreat',
    'Vùng sinh thái thanh bình với Làng Mai Vàng Bình Lợi, Chùa Thanh Tâm, Công viên văn hóa Láng Le và các workshop trải nghiệm bản địa.':
      'Peaceful eco-countryside home to Binh Loi Yellow Apricot Village, Thanh Tam Pagoda, Lang Le Park & hands-on local workshops.',
    'Phường Thủ Đức': 'Thu Duc Ward',
    'TP. Thủ Đức': 'Thu Duc Ward',
    'TP. Thủ Đức - Đô Thị Sáng Tạo': 'Thu Duc Ward - Creative Hub',
    'Xã Bình Khánh': 'Binh Khanh Commune',
    'Phường Chánh Hiệp': 'Chanh Hiep Ward',
    'Xã Hòa Hiệp': 'Hoa Hiep Commune',
    'xã Hòa Hiệp': 'Hoa Hiep Commune',
    'Phường Xuân Hòa': 'Xuan Hoa Ward',
    'Phường Tân Định': 'Tan Dinh Ward',
    'Văn hóa & Sáng tạo': 'Culture & Innovation',
    '1 ngày • Phía Đông Thành phố': '1 Day • Eastern HCMC',
    'Không gian đô thị sáng tạo bên sông Sài Gòn với công viên bờ sông Thủ Thiêm, Bảo tàng Áo Dài và Khu du lịch văn hóa Suối Tiên.':
      'A creative riverside hub featuring Thu Thiem Riverfront Park, Ao Dai Museum, and Suoi Tien Cultural Park.',

    // Section 5: 5 Categories
    'Chọn cách bạn muốn khám phá': 'Choose How You Want to Explore',
    '168 Phường, Xã & Đặc Khu': '168 Wards, Communes & Special Zone',
    'Phường, Xã & Đặc Khu': 'Wards, Communes & Special Zone',
    '22 Quận/Huyện & Thủ Đức': '168 Wards, Communes & Special Zone',
    'Quận/Huyện & Thủ Đức': 'Wards, Communes & Special Zone',
    'Đặc sản đạt chuẩn 4-5★': 'Certified 4-5★ Specialties',
    'Tương tác trực quan 22 vùng': 'Interactive HCMC Map',
    'Trực quan theo tọa độ thực': 'Real GPS Coordinates Map',
    'Câu chuyện & lịch trình mới': 'Fresh Stories & Guides',
    'Nhịp sống & trải nghiệm': 'City Pulse & Stories',
    '4.9/5 từ 1,250+ du khách': '4.9/5 from 1,250+ Travelers',
    'Đánh giá 4.9/5 thực tế': 'Verified 4.9/5 Rating',

    // Section 6: OCOP Showcase & Catalog
    'TINH HOA ĐẶC SẢN ĐỊA PHƯƠNG': 'SIGNATURE LOCAL SPECIALTIES',
    'TINH HOA ĐẶC SẢN': 'SIGNATURE SPECIALTIES',
    'Sản Phẩm': 'Signature',
    'OCOP Tiêu Biểu': 'OCOP Products',
    'Sản Phẩm OCOP TP.HCM': 'HCMC OCOP Products',
    'Tinh hoa đặc sản địa phương đạt chuẩn 3-5 sao của Thành phố Hồ Chí Minh, gắn liền với làng nghề và bản sắc 168 phường, xã và đặc khu.':
      'Certified 3-5 star local specialties of Ho Chi Minh City, deeply rooted in heritage villages across 168 wards, communes & special zone.',
    'Tinh hoa đặc sản địa phương đạt chuẩn 3-5 sao của Thành phố Hồ Chí Minh, gắn liền với làng nghề và bản sắc từng quận, huyện.':
      'Certified 3-5 star local specialties of Ho Chi Minh City, deeply rooted in heritage villages across 168 wards, communes & special zone.',
    'Đặc sản địa phương đạt chuẩn 4-5 sao của TP.HCM, minh bạch nguồn gốc từ HTX & làng nghề.':
      'Certified 4-5 star local specialties of Ho Chi Minh City with transparent origin from cooperatives & craft villages.',
    'Xem tất cả OCOP': 'View All OCOP',
    'Tất cả sản phẩm OCOP': 'All OCOP Products',
    'Xem chi tiết': 'View Details',
    'Xem bản đồ vùng sản xuất': 'View Origin Map',
    'Điểm nổi bật của sản phẩm': 'Product Highlights',
    'Chuẩn OCOP 5 sao': 'OCOP 5-Star Standard',
    'Khai thác bền vững': 'Sustainable Harvest',
    '100% nguyên chất': '100% Pure Natural',
    'Sản phẩm liên quan': 'Related Products',
    'Khám phá thêm những đặc sản OCOP tiêu biểu khác của TP.HCM.':
      'Explore more signature OCOP specialties across Ho Chi Minh City.',
    'Tìm tên đặc sản, Xã Cần Giờ, Xã Củ Chi...': 'Search OCOP products, Can Gio, Cu Chi...',
    'Tìm tên đặc sản, huyện Cần Giờ, Củ Chi...': 'Search OCOP products, Can Gio, Cu Chi...',
    'Mật ong rừng Cần Giờ': 'Can Gio Mangrove Forest Honey',
    'Mật ong thiên nhiên thu hoạch từ rừng ngập mặn Cần Giờ - khu dự trữ sinh quyển thế giới, hương vị thanh khiết và giàu khoáng chất tự nhiên.':
      'Pure natural honey harvested from the Can Gio UNESCO Biosphere Reserve mangroves - delicate floral aroma and rich natural minerals.',
    'Mật ong thiên nhiên thu hoạch từ rừng ngập mặn Cần Giờ - khu dự trữ sinh quyển thế giới, hương vị thanh khiết, giàu khoáng chất.':
      'Pure natural honey harvested from the Can Gio UNESCO Biosphere Reserve mangroves - delicate floral aroma and rich minerals.',
    'Rau sạch VietGAP': 'Cu Chi VietGAP Organic Greens',
    'Nông sản xanh đạt tiêu chuẩn VietGAP tại vùng đất nông nghiệp công nghệ cao Củ Chi, phục vụ chuỗi ẩm thực sạch của Thành phố.':
      'Clean, pesticide-safe greens grown to VietGAP standards in Cu Chi’s high-tech agricultural zone, serving the city’s clean food chain.',
    'Nông sản xanh đạt chuẩn VietGAP tại vùng nông nghiệp công nghệ cao Củ Chi.':
      'Clean, pesticide-safe greens grown to VietGAP standards in Cu Chi’s high-tech agricultural zone.',
    'Cà phê rang xay': 'Saigon Heritage Roasted Coffee',
    'Phường Bến Thành & Phường Thủ Đức': 'Ben Thanh & Thu Duc Wards',
    'Quận 1 & TP. Thủ Đức': 'Ben Thanh & Thu Duc Wards',
    'Dòng cà phê đặc sản mang đậm văn hóa cà phê sữa đá Sài Gòn, rang mộc giữ trọn hương thơm nồng nàn.':
      'Specialty small-batch roasted coffee celebrating Saigon’s iconic iced milk coffee heritage with rich pure aroma.',
    'Dòng cà phê đặc sản mang đậm văn hóa cà phê sữa đá Sài Gòn, rang mộc giữ trọn hương thơm.':
      'Specialty small-batch roasted coffee celebrating Saigon’s iconic iced milk coffee heritage.',
    'Khô cá dứa Cần Giờ': 'Can Gio Sun-Dried Pineapple Fish',
    'Đặc sản trứ danh vùng cửa biển Cần Giờ với thịt cá dẻo thơm, ít mặn, được đóng gói hút chân không đạt chuẩn an toàn thực phẩm.':
      'Famous coastal delicacy from Can Gio with tender savory flesh, lightly salted and vacuum-sealed to strict food safety standards.',
    'Thịt cá dẻo thơm, ít mặn, đóng gói hút chân không đạt chuẩn an toàn thực phẩm.':
      'Tender, lightly salted sun-dried pangasius from Can Gio, vacuum-sealed to strict food-safety standards.',
    'Thủ công mỹ nghệ': 'Heritage Handicrafts & Incense',
    'Xã Bình Lợi & Phường Chợ Lớn': 'Binh Loi Commune & Cho Lon Ward',
    'Bình Chánh & Quận 5': 'Binh Loi Commune & Cho Lon Ward',
    'Sản phẩm mây tre đan, nhang trầm và gốm thủ công tinh xảo từ các làng nghề truyền thống lâu đời tại TP.HCM.':
      'Hand-woven rattan, herbal incense, and artisan ceramics crafted in Ho Chi Minh City’s time-honored heritage villages.',
    'Mây tre đan, nhang trầm và gốm thủ công tinh xảo từ các làng nghề truyền thống.':
      'Hand-woven rattan, herbal incense, and artisan ceramics crafted in heritage villages.',
    'Bánh tráng Củ Chi': 'Cu Chi Traditional Rice Paper',
    'Nghề tráng bánh truyền thống hơn 100 năm tuổi tại Phú Hòa Đông - Củ Chi, bánh mỏng dai, thơm vị gạo mới.':
      'Over 100 years of Phu Hoa Dong rice paper heritage in Cu Chi - thin, chewy sheets with fresh steamed rice aroma.',
    'Nghề tráng bánh truyền thống hơn 100 năm tuổi tại Phú Hòa Đông, bánh mỏng dai, thơm vị gạo mới.':
      'Over 100 years of Phu Hoa Dong rice paper heritage - silky, chewy texture with fragrant fresh rice aroma.',

    // Section 7: Digital Ecosystem
    'HỆ SINH THÁI SỐ': 'DIGITAL ECOSYSTEM',
    'Hành trình': 'Personalized',
    'cá nhân hóa': 'Journeys',
    'Khám phá theo nhịp điệu riêng của bạn - quét QR Check-in tích điểm Hộ chiếu Du khách, mua sắm đặc sản trực tiếp từ HTX & hộ kinh doanh chuẩn OCOP tại 168 phường, xã và đặc khu.':
      'Explore at your own pace - scan QR Check-in codes to earn Traveler Passport rewards and shop authentic OCOP specialties directly from local cooperatives across 168 wards, communes & special zone.',
    'Khám phá theo nhịp điệu riêng của bạn - quét QR Check-in tích điểm Hộ chiếu Du khách, mua sắm đặc sản trực tiếp từ HTX & hộ kinh doanh chuẩn OCOP tại 22 quận/huyện.':
      'Explore at your own pace - scan QR Check-in codes to earn Traveler Passport rewards and shop authentic OCOP specialties directly from local cooperatives across 168 wards, communes & special zone.',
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

    // Section 8: Our Mission & Map + Localities/Map Pages
    'SỨ MỆNH CỦA CHÚNG TÔI': 'OUR MISSION',
    'BẢN ĐỒ SỐ TRỰC QUAN': 'OUR MISSION',
    'Kết Nối': 'Connecting',
    '22 Quận/Huyện': '168 Wards, Communes & Special Zone',
    'Giới Thiệu Hệ Sinh Thái LECO-LINK': 'About LECO-LINK Ecosystem',
    'Nền tảng thông tin trực quan tổng hợp di sản, lễ hội, ẩm thực và bản đồ hành trình du lịch Thành phố Hồ Chí Minh theo mô hình chuẩn hóa địa phương.':
      'A unified visual platform aggregating heritage, festivals, cuisine, and local travel routes across Ho Chi Minh City with official locality verification.',
    'Kết Nối Sản Phẩm OCOP 4-5 Sao': 'Connecting 4-5 Star OCOP Specialties',
    'Quảng bá trực tiếp đặc sản Xã Cần Giờ, Xã Củ Chi, Xã Bình Lợi và các làng nghề truyền thống giúp du khách tìm hiểu nguồn gốc và trải nghiệm bản địa.':
      'Directly promoting certified specialties from Can Gio, Cu Chi, Binh Loi, and craft villages so visitors discover genuine local origins.',
    'Quảng bá trực tiếp đặc sản Cần Giờ, Củ Chi, Bình Chánh và các làng nghề truyền thống giúp du khách tìm hiểu nguồn gốc và trải nghiệm bản địa.':
      'Directly promoting certified specialties from Can Gio, Cu Chi, Binh Loi, and craft villages so visitors discover genuine local origins.',
    'Bản Đồ & Hành Trình 168 Phường, Xã & Đặc Khu': '168 Wards, Communes & Map Routes',
    'Bản Đồ & Hành Trình 22 Quận/Huyện': '168 Wards, Communes & Map Routes',
    'Trải nghiệm trọn vẹn từ trung tâm đô thị hiện đại đến vùng sinh thái, biển đảo qua bản đồ số thực tế phân vùng từng phường, xã, đặc khu.':
      'Navigate seamlessly from modern urban landmarks to serene eco-retreats via an interactive digital map across wards, communes & special zone.',
    'Trải nghiệm trọn vẹn từ trung tâm đô thị hiện đại đến vùng sinh thái ngoại thành qua bản đồ số thực tế phân vùng từng địa phương.':
      'Navigate seamlessly from modern urban landmarks to serene eco-retreats via an interactive, locality-zoned digital map.',
    'Mở bản đồ toàn trang': 'Open Fullscreen Map',
    'Mở bản đồ toàn thành phố': 'Open Citywide Interactive Map',
    'Địa Phương Du Lịch TP.HCM': 'HCMC Tourism Localities',
    'Khám phá bản sắc riêng từ trung tâm di sản đô thị đến vùng sinh thái rừng ngập mặn và làng nghề truyền thống Thành phố Hồ Chí Minh.':
      'Discover distinct local identities from urban heritage centers to mangrove eco-zones and craft villages across Ho Chi Minh City.',
    'Tìm phường, xã, đặc khu, khu du lịch sinh thái...': 'Search wards, communes, eco-parks, craft villages...',
    'Tìm quận, huyện, khu du lịch sinh thái...': 'Search wards, communes, eco-parks, craft villages...',
    'Bản Đồ Du Lịch TP.HCM': 'HCMC Interactive Travel Map',
    'Chọn địa phương bên dưới để định vị nhanh trên bản đồ thực tế.':
      'Select any locality below to locate it instantly on the live map.',
    'Ảnh Thành Phố': 'City View',
    'Toàn cảnh TP. Hồ Chí Minh & Sông Sài Gòn': 'Ho Chi Minh City Skyline & Saigon River',
    '300+ năm lịch sử': '300+ Years of Heritage',
    'Toàn cảnh TP.HCM': 'Reset City View',
    'Quận 1 & Trung tâm': 'Ben Thanh Ward & City Center',
    'Dinh Độc Lập, Nhà thờ Đức Bà, Chợ Bến Thành, Phố đi bộ Nguyễn Huệ.':
      'Independence Palace, Notre-Dame Cathedral, Ben Thanh Market & Nguyen Hue Walking Street.',
    'Trung tâm Di sản': 'Heritage Core',

    // Section 9: News, News Catalog & News Detail
    'TIN TỨC & CẨM NANG': 'NEWS & TRAVEL GUIDES',
    'Nhịp Sống &': 'City Pulse &',
    'Nhịp sống & Trải nghiệm': 'City Pulse & Experiences',
    'Trải Nghiệm': 'Experiences',
    'Khám phá Thành phố qua những góc nhìn bản địa, cẩm nang thực tế và câu chuyện du lịch sống động từng khoảnh khắc.':
      'Discover Ho Chi Minh City through local perspectives, practical guides, and vivid everyday travel stories.',
    'Xem tất cả tin tức': 'View All News',
    'TIN TỨC': 'NEWS',
    'Xem bài viết': 'Read Article',
    'Tìm bài viết': 'Search Articles',
    'Tất cả bài viết': 'All Articles',
    'Tất cả →': 'View All →',
    'Điểm đến trong bài': 'Featured Stop',
    'Đặc sản & Workshop gợi ý': 'Suggested Crafts & Workshops',
    'Sản phẩm OCOP liên quan': 'Related OCOP Products',
    'Điểm tham quan gần đó': 'Nearby Attractions',
    'Bài viết liên quan': 'Related Stories',
    'Đọc thêm những câu chuyện và cẩm nang du lịch TP.HCM khác.':
      'Read more local stories and Ho Chi Minh City travel guides.',
    'Tìm bài viết, cẩm nang, sự kiện TP.HCM...': 'Search articles, guides, HCMC events...',
    'Thành phố Hồ Chí Minh: Khám phá hệ sinh thái du lịch đa trải nghiệm cùng LECO-LINK':
      'Ho Chi Minh City: Discover a Multi-Experience Tourism Ecosystem with LECO-LINK',
    'THÀNH PHỐ HỒ CHÍ MINH: KHÁM PHÁ HỆ SINH THÁI DU LỊCH ĐA TRẢI NGHIỆM CÙNG LECO-LINK':
      'HO CHI MINH CITY: DISCOVER A MULTI-EXPERIENCE TOURISM ECOSYSTEM WITH LECO-LINK',
    'Nhà thờ Tân Định - Khám phá nhà thờ màu hồng nổi tiếng tại TP.HCM':
      'Tan Dinh Church - Discovering Ho Chi Minh City’s Iconic Pink Landmark',
    'Nhà thờ Tân Định - Khám phá nhà thờ màu hồng nổi tiếng tại Thành phố Hồ Chí Minh':
      'Tan Dinh Church - Discovering Ho Chi Minh City’s Iconic Pink Landmark',
    'Bảo tàng Mỹ thuật TP.HCM: Khám phá Dinh chú Hỏa và những kho báu nghệ thuật':
      'HCMC Museum of Fine Arts: Exploring Hui Bon Hoa Mansion & Art Treasures',
    'Kết nối đặc sản OCOP Cần Giờ & Làng Mai Bình Lợi vào hành trình du lịch xanh':
      'Connecting Can Gio OCOP & Binh Loi Apricot Village into Green Journeys',
    'LECO-LINK kết nối các điểm đến di sản nội đô, vùng sinh thái Cần Giờ - Bình Lợi và hệ thống sản phẩm OCOP đặc trưng của TP.HCM.':
      'LECO-LINK connects downtown heritage landmarks, Can Gio - Binh Loi eco-retreats, and Ho Chi Minh City’s signature OCOP products.',
    'Công trình kiến trúc Gothic - Romanesque hơn 140 năm tuổi nổi bật với gam màu hồng đặc trưng tại Phường Tân Định.':
      'A 140-year-old Gothic-Romanesque architectural gem famed for its distinctive rose-pink facade in Tan Dinh Ward.',
    'Công trình kiến trúc Gothic - Romanesque hơn 140 năm tuổi nổi bật với gam màu hồng đặc trưng giữa lòng Quận 3.':
      'A 140-year-old Gothic-Romanesque architectural gem famed for its distinctive rose-pink facade in Tan Dinh Ward.',
    'Ngôi biệt thự cổ giao thoa kiến trúc Á - Âu tại trung tâm Phường Bến Thành, lưu giữ hàng nghìn tác phẩm hội họa và điêu khắc quý giá.':
      'A historic East-meets-West mansion in central Ben Thanh Ward housing thousands of treasured paintings and sculptures.',
    'Ngôi biệt thự cổ giao thoa kiến trúc Á - Âu giữa trung tâm Quận 1, lưu giữ hàng nghìn tác phẩm hội họa và điêu khắc quý giá.':
      'A historic East-meets-West mansion in central Ben Thanh Ward housing thousands of treasured paintings and sculptures.',
    'Mật ong rừng ngập mặn, khô cá dứa và các sản phẩm thủ công làng nghề đang trở thành cầu nối văn hóa giữa người dân địa phương và du khách.':
      'Mangrove honey, sun-dried pineapple fish, and village crafts are becoming vibrant cultural bridges between locals and travelers.',
    'Hệ sinh thái du lịch TP.HCM mang đến những hành trình đa sắc màu: từ di sản kiến trúc 300 năm ở Phường Bến Thành, ẩm thực đường phố Phường Khánh Hội - Chợ Lớn đến trải nghiệm sinh thái xanh tại Xã Cần Giờ, Xã Củ Chi và Xã Bình Lợi.':
      'Ho Chi Minh City’s tourism ecosystem offers vibrant multi-layered journeys: from 300-year heritage in Ben Thanh Ward and Khanh Hoi street food to green retreats in Can Gio, Cu Chi, and Binh Loi.',
    'Hệ sinh thái du lịch TP.HCM mang đến những hành trình đa sắc màu: từ di sản kiến trúc 300 năm ở Quận 1, ẩm thực đường phố Quận 4 - Chợ Lớn đến trải nghiệm sinh thái xanh tại Cần Giờ, Củ Chi và Làng Mai Bình Lợi.':
      'Ho Chi Minh City’s tourism ecosystem offers vibrant multi-layered journeys: from 300-year heritage in Ben Thanh Ward and Khanh Hoi street food to green retreats in Can Gio, Cu Chi, and Binh Loi.',
    'Thông qua LECO-LINK (Local Ecosystem Link), du khách và cộng đồng có thể dễ dàng tra cứu điểm đến chuẩn bản địa, khám phá đặc sản OCOP 4-5 sao và theo dõi các sự kiện văn hóa nổi bật trong thành phố.':
      'Through LECO-LINK (Local Ecosystem Link), visitors can effortlessly explore verified local spots, certified 4-5 star OCOP specialties, and major city cultural events.',
    'Cà Phê Phin Truyền Thống Sài Gòn (Hộp Quà 250g)': 'Saigon Traditional Phin Coffee (250g Gift Box)',
    'Tour Đi Bộ Di Sản Sài Gòn 300 Năm (Cùng HDV)': 'Saigon 300-Year Heritage Guided Walking Tour',
    'Tranh Sơn Mài & Thủ Công Mỹ Nghệ Sài Gòn': 'Saigon Lacquerware & Artisan Handicrafts',
    '• Chợ Bến Thành': '• Ben Thanh Market',
    '• Dinh Độc Lập': '• Independence Palace',
    'Nhà thờ Đức Bà': 'Notre-Dame Cathedral',
    'Dinh Độc Lập': 'Independence Palace',
    'Chợ Bến Thành': 'Ben Thanh Market',
    'Phố đi bộ Nguyễn Huệ': 'Nguyen Hue Walking Street',
    '8:00-11:00, 14:00-16:00 (Thứ 2-Thứ 7)': '8:00-11:00, 14:00-16:00 (Mon-Sat)',
    '7:30-11:00, 13:00-16:00 hàng ngày': '7:30-11:00, 13:00-16:00 daily',
    'Chợ ngày: 6:00-18:00': 'Day market: 6:00-18:00',
    'Chợ đêm: 18:00-24:00': 'Night market: 18:00-24:00',
    'LECO-LINK TP.HCM': 'LECO-LINK HCMC',
    'DU LỊCH BẢN ĐỊA 22 QUẬN/HUYỆN': 'LOCAL TOURISM ACROSS 168 WARDS & COMMUNES',
    'DU LỊCH BẢN ĐỊA 168 PHƯỜNG, XÃ & ĐẶC KHU': 'LOCAL TOURISM ACROSS 168 WARDS & COMMUNES',
    'ĐẶC SẢN OCOP 4-5★': '4-5★ OCOP SPECIALTIES',
    'HÀNH TRÌNH AI CÁ NHÂN HÓA': 'PERSONALIZED AI JOURNEYS',
    'TRẢI NGHIỆM LÀNG NGHỀ & SINH THÁI': 'CRAFT VILLAGES & ECO EXPERIENCES',

    // Section 10: Reviews Page & Quotes
    'CỘNG ĐỒNG DU KHÁCH': 'TRAVELER COMMUNITY',
    'Cảm Nhận': 'Traveler',
    'Du Khách': 'Stories',
    'Chia sẻ thực tế từ những du khách đã trải nghiệm Thành phố Hồ Chí Minh.':
      'Authentic stories from visitors exploring Ho Chi Minh City.',
    'Chia sẻ thực tế từ những du khách đã trải nghiệm hành trình văn hóa, sinh thái và đặc sản OCOP tại Thành phố Hồ Chí Minh.':
      'Real stories from travelers experiencing cultural heritage, eco-tourism, and OCOP specialties across Ho Chi Minh City.',
    'Gửi đánh giá': 'Write a Review',
    'Xem tất cả': 'View All',
    '1,250+ đánh giá': '1,250+ reviews',
    'Gửi Cảm Nhận Của Bạn': 'Share Your Experience',
    'Hãy chia sẻ trải nghiệm đáng nhớ của bạn tại TP.HCM để lan tỏa tới cộng đồng du lịch LECO-LINK.':
      'Share your memorable experience in Ho Chi Minh City with the LECO-LINK travel community.',
    'Họ và tên *': 'Full Name *',
    'Đến từ': 'Hometown / City',
    'Đánh giá mức độ hài lòng': 'Satisfaction Rating',
    'Nội dung cảm nhận *': 'Your Review *',
    'Gửi Đánh Giá': 'Submit Review',
    'Nguyễn Văn An': 'Nguyen Van An',
    'Du khách TP.HCM': 'HCMC Traveler',
    'Chia sẻ về địa điểm, đặc sản OCOP hoặc trải nghiệm của bạn...':
      'Tell us about your favorite spots, OCOP specialties, or experience...',
    'Thành phố Hồ Chí Minh thật sự sôi động và ấm áp! Từ trung tâm Phường Bến Thành hiện đại đến Xã Bình Lợi, Xã Củ Chi - thông tin trên hệ thống rất rõ ràng và dễ tra cứu.':
      'Ho Chi Minh City feels so vibrant and welcoming! From central Ben Thanh Ward to Binh Loi Commune and Cu Chi Commune - every route on the platform is clear and easy to follow.',
    'Thành phố Hồ Chí Minh thật sự sôi động và ấm áp! Từ trung tâm Quận 1 hiện đại đến làng mai Bình Lợi, địa đạo Củ Chi - thông tin trên hệ thống rất rõ ràng và dễ tra cứu.':
      'Ho Chi Minh City feels so vibrant and welcoming! From central Ben Thanh Ward to Binh Loi Commune and Cu Chi Commune - every route on the platform is clear and easy to follow.',
    'Chuyến đi rừng ngập mặn Cần Giờ vượt ngoài mong đợi. Nhờ bản đồ địa phương và mục OCOP trên website mà gia đình tôi mua được mật ong rừng và khô cá dứa chính gốc.':
      'Our trip to Can Gio mangrove forest exceeded expectations. Thanks to the local map and OCOP showcase, our family bought authentic forest honey and dried pineapple fish.',
    'Giao diện trang web rất trực quan, màu sắc hài hòa và có bản đồ thực tế từng khu vực ở TP.HCM. Chỉ mất vài phút là tôi đã lên xong lịch trình cuối tuần cho cả nhóm bạn.':
      'The website is super intuitive with an accurate district map of Ho Chi Minh City. It only took me a few minutes to plan an entire weekend trip for my friends.',

    // Section 11: Partners & Trust Badges
    'Mạng Lưới Hợp Tác & Đồng Hành': 'Partner & Ecosystem Network',
    'Đơn Vị Tài Trợ,': 'Sponsors,',
    'HTX & Hộ Kinh Doanh': 'Cooperatives & Local Merchants',
    'Đồng hành cùng các cơ quan xúc tiến du lịch, nhà tài trợ, hợp tác xã và doanh nghiệp OCOP tiêu biểu kiến tạo hệ sinh thái số LECO-LINK TP.HCM.':
      'Collaborating with tourism boards, sponsors, cooperatives, and certified OCOP enterprises to build the LECO-LINK HCMC digital ecosystem.',
    'Đăng ký Đối tác / HTX': 'Partner / Cooperative Signup',
    'Nhà tài trợ chính': 'Lead Sponsor',
    'Nhà tài trợ': 'Sponsor',
    'Hợp tác xã': 'Cooperative',
    'Hợp tác xã (HTX)': 'Cooperative (CO-OP)',
    'Hộ kinh doanh': 'Local Merchant',
    'Hộ kinh doanh (HKD)': 'Household Business',
    'Doanh nghiệp SME': 'SME Enterprise',
    'Cơ quan đối tác': 'Official Partner',
    'Đơn vị bảo trợ': 'Patron Organization',
    'Đơn vị đồng hành': 'Ecosystem Partner',
    'Đối tác hệ sinh thái LECO-LINK TP.HCM': 'LECO-LINK HCMC Ecosystem Partner',
    'Cơ quan đồng hành xúc tiến du lịch địa phương': 'Official local tourism promotion partner',
    'Chứng nhận & kết nối đặc sản OCOP 4-5 sao': 'Certification & promotion of 4-5 star OCOP specialties',
    'Mật ong rừng ngập mặn, khô cá dứa & tổ yến OCOP': 'Mangrove forest honey, sun-dried fish & OCOP bird’s nest',
    'Làng nghề mai vàng & du lịch cộng đồng Xã Bình Lợi': 'Yellow apricot craft village & Binh Loi community tourism',
    'Làng nghề mai vàng & du lịch cộng đồng Bình Chánh': 'Yellow apricot craft village & Binh Loi community tourism',
    'Di sản làng nghề truyền thống hơn 100 năm Củ Chi': 'Over 100 years of Cu Chi traditional craft village heritage',
    'Cà phê đặc sản & workshop văn hóa cà phê Sài Gòn': 'Specialty coffee & Saigon coffee culture workshops',
    'Khu dự trữ sinh quyển thế giới UNESCO Cần Giờ': 'Can Gio UNESCO World Biosphere Reserve',
    'Tinh hoa áo dài, lụa vẽ tay & quà tặng ngoại giao': 'Hand-painted silk Ao Dai & diplomatic artisanal gifts',

    // About Page & Legal Policies (/gioi-thieu)
    'Về Chúng Tôi & Liên Hệ': 'About Us & Contact',
    'Về Hệ Sinh Thái LECO-LINK TP.HCM': 'About LECO-LINK HCMC Ecosystem',
    'Sứ Mệnh & Giá Trị Cốt Lõi': 'Mission & Core Values',
    'LECO-LINK được xây dựng với sứ mệnh số hóa và lan tỏa giá trị văn hóa, di sản, sinh thái cùng các sản phẩm OCOP đặc trưng của Thành phố Hồ Chí Minh.':
      'LECO-LINK is built to digitize and share the cultural heritage, eco-destinations, and signature OCOP products of Ho Chi Minh City.',
    'Thông qua mô hình liên kết đa tầng giữa Cổng Thành phố, các trang địa phương chuyên biệt và mạng lưới Hợp tác xã (HTX), Doanh nghiệp vừa & nhỏ (SMEs), Hộ kinh doanh (HKD), LECO-LINK giúp du khách dễ dàng khám phá hành trình chuẩn bản địa, đặt mua đặc sản chính gốc và kết nối trực tiếp với cộng đồng địa phương.':
      'Through a multi-tier ecosystem linking the City Portal, locality microsites, cooperatives, SMEs, and local artisans, LECO-LINK helps visitors plan authentic journeys and purchase verified specialties directly.',
    'Khám phá địa phương': 'Explore Localities',
    'Đăng ký đối tác bán hàng': 'Register as Merchant Partner',
    'Thông Tin Liên Hệ 24/7': '24/7 Contact Information',
    'Trụ sở điều phối': 'Coordination Office',
    'Hotline hỗ trợ 24/7': '24/7 Support Hotline',
    'Email chính thức': 'Official Email',
    'Thời gian phục vụ': 'Service Hours',
    'Mở Chat Hỗ Trợ Trực Tuyến': 'Open Live Support Chat',
    'Điều Khoản Dịch Vụ': 'Terms of Service',
    '1. Du khách tự do tra cứu thông tin du lịch, bản đồ, tin tức và đặc sản OCOP trên hệ thống LECO-LINK.':
      '1. Visitors are free to browse travel information, interactive maps, guides, and OCOP products across LECO-LINK.',
    '2. Các Hợp tác xã (HTX), Doanh nghiệp (SMEs), Hộ kinh doanh (HKD) đăng ký bán hàng cần cung cấp thông tin định danh và Giấy phép kinh doanh hợp lệ để Ban Quản Trị địa phương kiểm duyệt.':
      '2. Cooperatives, SMEs, and local merchants applying to sell must provide valid ID and business licenses for locality admin verification.',
    '3. Mọi bài viết cộng đồng và đánh giá cần trung thực, tôn trọng văn hóa bản địa và không vi phạm pháp luật.':
      '3. All community posts and reviews must remain truthful, respectful of local culture, and compliant with applicable laws.',
    'Chính Sách Bảo Mật': 'Privacy Policy',
    '1. Thông tin tài khoản (Họ tên, Email, Số điện thoại) và hồ sơ pháp lý của Chủ bán hàng (CCCD, Giấy phép kinh doanh) chỉ được dùng cho mục đích xác thực quyền bán hàng và hỗ trợ du khách.':
      '1. Account details (name, email, phone) and merchant verification records are strictly used for storefront verification and traveler support.',
    '2. Mật khẩu người dùng được mã hóa một chiều (bcrypt) trên máy chủ.':
      '2. User passwords are encrypted using one-way hashing (bcrypt) on the server.',
    '3. LECO-LINK cam kết không chia sẻ hay mua bán dữ liệu cá nhân của du khách và đối tác cho bên thứ ba.':
      '3. LECO-LINK strictly commits never to sell or share traveler or partner personal data with third parties.',

    // Visitor Login & Merchant Registration (/dang-nhap)
    'Đăng Nhập Tài Khoản': 'Account Sign In',
    'Kết nối hành trình du lịch, hộ chiếu QR và gian hàng OCOP TP.HCM':
      'Access your travel journeys, QR passport & HCMC OCOP storefronts',
    'Đăng Ký Mới': 'Create Account',
    'Email hoặc Số điện thoại': 'Email or Phone Number',
    'Mật khẩu': 'Password',
    'Đăng Nhập Ngay': 'Sign In Now',
    'Hoặc tiếp tục nhanh bằng': 'Or continue quickly with',
    'Dùng tài khoản Du Khách Trải Nghiệm': 'Use Demo Traveler Account',
    'Chưa có tài khoản?': 'Don’t have an account?',
    'Bạn đăng ký với vai trò nào?': 'Which role are you registering as?',
    'Khách Du Lịch': 'Traveler',
    'Lưu hành trình, QR & mua OCOP': 'Save trips, QR check-in & shop OCOP',
    'Chủ Bán Hàng': 'Merchant / Seller',
    'Mở gian hàng HTX, SMEs, HKD': 'Open Co-op, SME or Household Storefront',
    'Địa phương mở gian hàng *': 'Locality for Storefront *',
    'Sau khi tạo tài khoản, hệ thống chuyển sang': 'After creating your account, you will proceed to',
    'Bước 2: Nộp hồ sơ & ảnh GPKD': 'Step 2: Submit ID & Business License',
    'để Admin địa phương duyệt mở gian hàng.': 'for locality admin storefront approval.',
    'Email hoặc Số điện thoại *': 'Email or Phone Number *',
    'Mật khẩu *': 'Password *',
    'Nhập lại mật khẩu *': 'Confirm Password *',
    'Tạo Tài Khoản Ngay': 'Create Account Now',
    'Đã có tài khoản?': 'Already have an account?',
    'Quay lại Đăng nhập': 'Back to Sign In',
    'Bằng cách tiếp tục, bạn đồng ý với': 'By continuing, you agree to the',
    'và': 'and',
    'của LECO-LINK.': 'of LECO-LINK.',
    'nhapemail@gmail.com hoặc 0901234567': 'email@example.com or 0901234567',
    'Nhập mật khẩu...': 'Enter password...',
    'VD: Nguyễn Minh Anh': 'e.g. Alex Nguyen',
    'VD: an@gmail.com hoặc 0909123456': 'e.g. alex@gmail.com or 0909123456',
    'Tối thiểu 4 ký tự': 'Minimum 4 characters',
    'Xác nhận lại': 'Confirm password',

    // Footer & Support Widget
    'Thông tin kiểm duyệt chính thống': 'Officially Verified Information',
    'Du lịch xanh bền vững': 'Sustainable Green Tourism',
    'Đặc sản OCOP 4-5 sao': '4-5 Star OCOP Specialties',
    'LECO-LINK (Local Ecosystem Link) là nền tảng số kết nối du lịch bản địa, sản phẩm OCOP 4-5 sao, hợp tác xã và hộ kinh doanh tại 168 phường, xã và đặc khu TP.HCM.':
      'LECO-LINK (Local Ecosystem Link) is the digital platform connecting local tourism, 4-5 star OCOP specialties, cooperatives, and merchants across 168 wards, communes & special zone in HCMC.',
    'LECO-LINK là nền tảng số kết nối du lịch bản địa, sản phẩm OCOP 4-5 sao, hợp tác xã và hộ kinh doanh tại 168 phường, xã và đặc khu TP.HCM.':
      'LECO-LINK is the digital platform connecting local tourism, 4-5 star OCOP specialties, cooperatives, and merchants across 168 wards, communes & special zone in HCMC.',
    'LECO-LINK (Local Ecosystem Link) là nền tảng số kết nối du lịch bản địa, sản phẩm OCOP 4-5 sao, hợp tác xã và hộ kinh doanh tại 22 quận/huyện & TP. Thủ Đức.':
      'LECO-LINK (Local Ecosystem Link) is the digital platform connecting local tourism, 4-5 star OCOP specialties, cooperatives, and merchants across 168 wards, communes & special zone in HCMC.',
    'LECO-LINK là nền tảng số kết nối du lịch bản địa, sản phẩm OCOP 4-5 sao, hợp tác xã và hộ kinh doanh tại 22 quận/huyện & TP. Thủ Đức.':
      'LECO-LINK is the digital platform connecting local tourism, 4-5 star OCOP specialties, cooperatives, and merchants across 168 wards, communes & special zone in HCMC.',
    '140 Nguyễn Đình Chiểu, Phường Xuân Hòa, TP. Hồ Chí Minh':
      '140 Nguyen Dinh Chieu, Xuan Hoa Ward, Ho Chi Minh City',
    '140 Nguyễn Đình Chiểu, Phường Võ Thị Sáu, Quận 3, TP. Hồ Chí Minh':
      '140 Nguyen Dinh Chieu, Xuan Hoa Ward, Ho Chi Minh City',
    'Hỗ trợ trực tuyến 24/7 • Văn phòng: 08:00 - 17:30 (T2-T7)':
      '24/7 Online Support • Office: 08:00 - 17:30 (Mon-Sat)',
    'Về Chúng Tôi': 'About Us',
    'Giới thiệu LECO-LINK': 'About LECO-LINK',
    'Đăng ký Chủ bán hàng (HTX/HKD)': 'Merchant & Cooperative Registration',
    'Điều khoản dịch vụ': 'Terms of Service',
    'Điều khoản': 'Terms',
    'Chính sách bảo mật': 'Privacy Policy',
    'Bảo mật': 'Privacy',
    'Liên hệ': 'Contact',
    'Cổng Quản trị CMS': 'CMS Admin Portal',
    'Liên Hệ & Hỗ Trợ 24/7': 'Contact & 24/7 Support',
    'Hỗ trợ 24/7': '24/7 Support',
    'Chat Hỗ Trợ Ngay 24/7': 'Live Support Chat 24/7',
    'Gọi 1900 6868': 'Call 1900 6868',
    'Hỗ Trợ Du Khách 24/7': '24/7 Traveler Support',
    'LECO-LINK TP.HCM đang trực tuyến': 'LECO-LINK HCMC is online now',
    'Xin chào! Bạn cần tư vấn lịch trình du lịch TP.HCM, đặc sản OCOP hay hỗ trợ đăng ký gian hàng HTX/HKD? Nhắn cho LECO-LINK ngay nhé!':
      'Hello! Need help planning a Ho Chi Minh City itinerary, buying OCOP specialties, or registering a cooperative storefront? Message LECO-LINK now!',
    'Gợi ý lịch trình': 'Itinerary Ideas',
    'Mua OCOP': 'Shop OCOP',
    'Đăng ký bán hàng': 'Become a Seller',
    'Tên của bạn': 'Your name',
    'SĐT hoặc Email': 'Phone or Email',
    'Nhập câu hỏi cần hỗ trợ...': 'Type your support question...',
    '© 2026 LECO-LINK TP.HCM - Hệ sinh thái Du lịch & OCOP Địa phương':
      '© 2026 LECO-LINK HCMC - Local Tourism & OCOP Ecosystem',

    // AI Journey Planner (/hanh-trinh)
    'Du lịch sâu hơn, sống trọn bản địa': 'Travel deeper, live local',
    'Nhập mong muốn của bạn - AI tự phân tích điểm đến kiểm duyệt chính thống, đặc sản OCOP 4-5★ và dự toán ngân sách tại TP. Hồ Chí Minh.':
      'Describe your ideal trip - AI curates verified local landmarks, 4-5★ OCOP specialties, and a realistic budget across Ho Chi Minh City.',
    'VD: Xã Bình Lợi & Phường Bến Thành, 2 ngày cho 2 người, ngân sách 1.5tr...':
      'e.g. Binh Loi & Ben Thanh Ward, 2 days for 2, 1.5M VND budget...',
    'VD: Bình Lợi & Quận 1, 2 ngày cho 2 người, ngân sách 1.5tr...':
      'e.g. Binh Loi & Ben Thanh Ward, 2 days for 2, 1.5M VND budget...',
    'Sinh thái & Làng nghề': 'Eco & Crafts',
    'Di sản & Văn hóa': 'Heritage & Culture',
    'Ẩm thực & OCOP': 'Food & OCOP',
    'Thử nhanh:': 'Try a prompt:',
    'Thời lượng': 'Duration',
    'Tự nhận diện theo câu hỏi': 'Auto-detect from prompt',
    'Nửa ngày (3-4 giờ)': 'Half Day (3-4 hrs)',
    '1 ngày trọn vẹn': '1 Full Day',
    '2 ngày (Cuối tuần)': '2 Days (Weekend)',
    '3 ngày khám phá sâu': '3 Days In-Depth',
    'Số du khách': 'Travelers',
    'Tự nhận diện': 'Auto-detect',
    '1 người (Đi một mình)': '1 Traveler (Solo)',
    '2 người (Cặp đôi / Bạn bè)': '2 Travelers (Couple / Friends)',
    '4 người (Gia đình)': '4 Travelers (Family)',
    '6 người (Nhóm bạn)': '6 Travelers (Group)',
    'Ngân sách mục tiêu': 'Target Budget',
    'Tự cân đối tối ưu': 'Auto-optimize',
    'Tiết kiệm - 600.000đ': 'Budget - 600,000 VND',
    'Vừa phải - 1.000.000đ': 'Moderate - 1,000,000 VND',
    'Phổ biến - 1.500.000đ': 'Standard - 1,500,000 VND',
    'Thoải mái - 2.500.000đ': 'Comfortable - 2,500,000 VND',
    'Nhóm / Gia đình - 4.000.000đ': 'Group / Family - 4,000,000 VND',
    'LECO-LINK AI đang thiết kế lộ trình cho riêng bạn...':
      'LECO-LINK AI is crafting your personalized itinerary...',
    'Phân tích yêu cầu, thời lượng, số du khách & ngân sách mục tiêu':
      'Analyzing trip preferences, duration, travelers & budget',
    'Lọc điểm đến & đặc sản OCOP 4-5★ được kiểm duyệt chính thống địa phương':
      'Selecting locally verified landmarks & 4-5★ OCOP specialties',
    'Sắp xếp cung đường GPS tối ưu & tính toán chi phí minh bạch':
      'Optimizing GPS route & transparent budget breakdown',
    'Hành trình TP.HCM': 'HCMC Journey',
    'LỘ TRÌNH ĐƯỢC AI ĐỀ XUẤT': 'AI-CURATED ITINERARY',
    'Lưu hành trình': 'Save Trip',
    'Sao chép': 'Copy',
    'In / PDF': 'Print / PDF',
    'Dữ liệu kết nối chính quyền địa phương': 'Verified with local authorities',
    'Điểm đến không thể bỏ lỡ': 'Must-Visit Places',
    'Bấm vào từng thẻ để định vị trên bản đồ, hoặc bỏ tích để tùy chỉnh ngân sách trực tiếp.':
      'Click any card to focus on the map, or uncheck stops to recalculate your budget live.',
    'Đã định vị các điểm đến & điểm dừng OCOP chính thống tại TP.HCM':
      'Pinned verified landmarks & OCOP stops across Ho Chi Minh City',
    'GỢI Ý THEO TUYẾN HÀNH TRÌNH': 'MATCHED TO YOUR ROUTE',
    'Đặc sản': 'OCOP Products',
    'OCOP 4-5★': '4-5★ OCOP',
    'bạn không thể bỏ lỡ': 'You Can’t Miss',
    'Các sản phẩm đạt chuẩn từ hợp tác xã & làng nghề dọc tuyến đường. Tích chọn để cộng trực tiếp vào dự toán chuyến đi.':
      'Certified specialties from cooperatives & craft villages along your route. Check items to add to your budget.',
    'GIỮ TRỌN TRONG NGÂN SÁCH': 'KEEPS WITHIN YOUR BUDGET',
    'Dự toán chi phí': 'Smart & Transparent',
    'thông minh & minh bạch': 'Budget Tracker',
    'Mọi chi phí vé tham quan, ẩm thực địa phương, di chuyển và quà OCOP đều được tính toán tự động theo số người và cập nhật ngay khi bạn bật/tắt điểm dừng.':
      'Admission tickets, local dining, transport, and OCOP gifts are calculated per person and update live as you toggle stops.',
    'Điều chỉnh ngân sách mục tiêu của bạn:': 'Adjust your target budget:',
    'Tổng dự toán chuyến đi': 'Estimated Trip Total',
    'Chi phí ước tính': 'Estimated Cost',
    '0% ngân sách': '0% of budget',
    'HỘ CHIẾU HÀNH TRÌNH': 'TRIP PASSPORT',
    'Hành trình đã lưu của bạn': 'Your Saved Journeys',
    'đã lưu của bạn': 'Saved Journeys',
    'Mở lại nhanh các lịch trình đã tạo trước đó hoặc chỉnh sửa tiếp với LECO-LINK AI.':
      'Reopen previously generated routes or refine them further with LECO-LINK AI.',
    'Chưa có hành trình nào được lưu': 'No saved journeys yet',
    'Mở lại lộ trình': 'Reopen Itinerary',
    'Muốn đổi gì? VD: Giảm ngân sách xuống 900k, thêm Cần Giờ...': 'Refine trip? e.g. Lower budget to 900k, add Can Gio...',
    '💸 Tiết kiệm hơn': '💸 More Budget-Friendly',
    'Thêm OCOP': 'Add OCOP Stops',
    '🗓️ Thành 2 ngày': '🗓️ Extend to 2 Days',
    '🌸 Xã Bình Lợi & Bến Thành · 2 ngày · 1.5tr': '🌸 Binh Loi & Ben Thanh · 2 Days · 1.5M',
    '🌿 Xã Cần Giờ sinh thái · 1 ngày · 1.2tr': '🌿 Can Gio Eco · 1 Day · 1.2M',
    '🏛️ Bến Thành & Xã Củ Chi · Gia đình 4 người': '🏛️ Ben Thanh & Cu Chi · Family of 4',
    '🍜 Ẩm thực Phường Khánh Hội · Nửa ngày · 700k': '🍜 Khanh Hoi Food · Half Day · 700k',
    '🌸 Bình Lợi & Quận 1 · 2 ngày · 1.5tr': '🌸 Binh Loi & Ben Thanh · 2 Days · 1.5M',
    '🌿 Cần Giờ sinh thái · 1 ngày · 1.2tr': '🌿 Can Gio Eco · 1 Day · 1.2M',
    '🏛️ Quận 1 & Củ Chi · Gia đình 4 người': '🏛️ Ben Thanh & Cu Chi · Family of 4',
    '🍜 Ẩm thực Quận 4 · Nửa ngày · 700k': '🍜 Khanh Hoi Food · Half Day · 700k',
    'Đăng nhập để lưu': 'Sign In to Save',
    'Cập nhật hành trình': 'Update Journey',
    'Thêm điểm đến': 'Add Stop',
    'Chỉ đường Google Maps': 'Google Maps Directions',
    'Đăng nhập để lưu & quản lý hành trình cá nhân': 'Sign in to save & manage your personal journeys',
    'Bạn có thể thoải mái tạo và tùy chỉnh lộ trình ở trên. Hãy đăng nhập tài khoản LECO-LINK để lưu hành trình, đánh dấu tiến độ check-in và mở lại trên mọi thiết bị!':
      'Feel free to build and customize routes above. Sign in to LECO-LINK to save trips, track check-in progress, and access them anywhere!',
    'Đăng nhập ngay': 'Sign In Now',
    'Đăng ký miễn phí': 'Sign Up Free',
    'Đăng nhập để lưu hành trình': 'Sign In to Save Journey',
    'Lộ trình AI bạn vừa thiết kế sẽ được': 'Your newly designed AI itinerary will be',
    'giữ nguyên và tự động lưu vào tài khoản': 'preserved and auto-saved to your account',
    'ngay sau khi bạn đăng nhập thành công!': 'as soon as you sign in!',
    'Đăng nhập & Lưu ngay': 'Sign In & Save Now',
    'Chưa có tài khoản? Đăng ký miễn phí': 'New here? Create a free account',
    'Thêm điểm đến vào hành trình': 'Add Verified Stop to Journey',
    'Chọn thêm bất kỳ địa điểm kiểm duyệt chính thống nào tại TP.HCM để gắn vào lịch trình & bản đồ.':
      'Select any verified destination in Ho Chi Minh City to add to your route and map.',
    'Tìm theo tên địa điểm, Phường Bến Thành, Xã Bình Lợi, Xã Cần Giờ...':
      'Search landmarks, Ben Thanh Ward, Binh Loi, Can Gio...',
    'Tìm theo tên địa điểm, Quận 1, Bình Lợi, Cần Giờ, Củ Chi...':
      'Search landmarks, Ben Thanh Ward, Binh Loi, Can Gio, Cu Chi...',
    'Đánh dấu đã đi': 'Mark Visited',
    'Đã đi': 'Visited',
    'AI gợi ý:': 'AI Note:',

    // Microsites (/dia-phuong/:slug/)
    'Cộng đồng': 'Community',
    'Hành Trình': 'Journeys',
    'Cổng TP.HCM': 'HCMC Portal',
    'TRANG CHỦ': 'HOME',
    'KHÁM PHÁ': 'EXPLORE',
    'CỘNG ĐỒNG': 'COMMUNITY',
    'HÀNH TRÌNH': 'JOURNEYS',
    'BẢN ĐỒ': 'MAP',
    'HỘ CHIẾU & HUY HIỆU': 'PASSPORT & BADGES',
    'HỘP THƯ HỖ TRỢ': 'SUPPORT INBOX',
    'VỀ CỔNG LECO-LINK': 'BACK TO LECO-LINK',
    'Trước': 'Prev',
    'NHỮNG CON SỐ ẤN TƯỢNG': 'KEY HIGHLIGHTS',
    'LƯỢT CHECK-IN': 'CHECK-INS',
    'ĐỊA ĐIỂM TRỌNG TÂM': 'KEY LANDMARKS',
    'LƯỢT TRUY CẬP': 'VISITORS',
    'ĐÁNH GIÁ TRUNG BÌNH': 'AVG RATING',
    'Điểm dừng chân trọng tâm': 'Signature Destinations',
    'XEM TẤT CẢ ĐỊA ĐIỂM': 'VIEW ALL DESTINATIONS',
    'TÂM LINH': 'SPIRITUAL',
    'VĂN HÓA': 'CULTURE',
    'ẨM THỰC': 'CUISINE',
    'Sự kiện nổi bật': 'Featured Event',
    'Sự kiện khác': 'More Events',
    'Lịch sự kiện sắp diễn ra': 'Upcoming Events Calendar',
    'Khoảnh khắc & Trải nghiệm': 'Moments & Experiences',
    'Câu chuyện thật, hình ảnh thật từ cộng đồng du khách.': 'Real stories and photos from our traveler community.',
    'Vào Cộng đồng để tương tác': 'Join Community Discussion',
    'Xem tất cả bài viết cộng đồng': 'View All Community Posts',
    'TÍNH NĂNG': 'FEATURES',
    'HỖ TRỢ': 'SUPPORT',
    'Hộ chiếu du khách': 'Traveler Passport',
    'Hộp thư hỗ trợ': 'Support Inbox',
    'Cổng LECO-LINK': 'LECO-LINK Portal',
    'Liên hệ với chúng tôi': 'Contact Us',
    'Trung tâm Thành phố, TP. Hồ Chí Minh': 'City Center, Ho Chi Minh City',
    'Đăng kí nhận tin': 'Newsletter Signup',
    'Quay về Cổng LECO-LINK TP.HCM': 'Back to LECO-LINK HCMC Portal',
    'Thành công!': 'Success!'
  };

  // Partial pattern replacements for dynamic strings (counts, dates, partner names, reviews)
  const PATTERN_EN = [
    // Specific full-phrase & partner patterns BEFORE generic district/city tokens
    [/Sở Du lịch/g, 'Department of Tourism'],
    [/Hội đồng OCOP/g, 'OCOP Council'],
    [/HTX Nông nghiệp & Thủy sản Cần Giờ/g, 'Can Gio Agriculture & Fisheries Cooperative'],
    [/HTX Hoa Mai Vàng Bình Lợi/g, 'Binh Loi Yellow Apricot Cooperative'],
    [/Làng Nghề Bánh Tráng Phú Hòa Đông/g, 'Phu Hoa Dong Rice Paper Craft Village'],
    [/KDL Sinh thái Vàm Sát/g, 'Vam Sat Eco-Tourism Park'],
    [/Lụa & Thủ công Mỹ nghệ Thủ Đức/g, 'Thu Duc Silk & Artisan Crafts'],
    [/THÀNH PHỐ HỒ CHÍ MINH: KHÁM PHÁ HỆ SINH THÁI DU LỊCH ĐA TRẢI NGHIỆM CÙNG LECO-LINK/gi, 'HO CHI MINH CITY: DISCOVER A MULTI-EXPERIENCE TOURISM ECOSYSTEM WITH LECO-LINK'],
    [/^Mật ong rừng Cần Giờ(\s*-\s*OCOP.*)$/i, 'Can Gio Mangrove Forest Honey$1'],
    [/^Rau sạch VietGAP(\s*-\s*OCOP.*)$/i, 'Cu Chi VietGAP Organic Greens$1'],
    [/^Cà phê rang xay(\s*-\s*OCOP.*)$/i, 'Saigon Heritage Roasted Coffee$1'],
    [/^Khô cá dứa Cần Giờ(\s*-\s*OCOP.*)$/i, 'Can Gio Sun-Dried Pineapple Fish$1'],
    [/^Thủ công mỹ nghệ(\s*-\s*OCOP.*)$/i, 'Heritage Handicrafts & Incense$1'],
    [/^Bánh tráng Củ Chi(\s*-\s*OCOP.*)$/i, 'Cu Chi Traditional Rice Paper$1'],
    [/Phố đi bộ Nguyễn Huệ/g, 'Nguyen Hue Walking Street'],
    [/Dinh Độc Lập/g, 'Independence Palace'],
    [/Chợ Bến Thành/g, 'Ben Thanh Market'],
    [/Mỗi địa điểm tại (.+) đều mang dấu ấn văn hóa, lịch sử và trải nghiệm đặc sắc\./i, 'Every destination in $1 carries distinct cultural, historical, and local experiences.'],
    [/Hành trình khám phá (.+) bắt đầu từ đây/i, 'Your journey exploring $1 begins here'],
    [/Cập nhật thông tin mới nhất về (.+) và các trải nghiệm hấp dẫn\./i, 'Get the latest updates on $1 and curated local experiences.'],
    [/© 2026 (.+) - Hệ sinh thái LECO-LINK\. Mọi quyền được bảo lưu\./i, '© 2026 $1 - LECO-LINK Ecosystem. All rights reserved.'],
    [/Phố đi bộ:\s*([\d:-]+)\s*T6-CN/i, 'Walking Street: $1 Fri-Sun'],
    [/^Xuất xứ:\s*/i, 'Origin: '],
    [/^Ngày đăng:\s*/i, 'Published: '],
    [/^Khám phá\s+/i, 'Explore '],
    [/Tìm thấy (\d+) sản phẩm OCOP/gi, 'Found $1 OCOP products'],
    [/(\d+) địa phương du lịch/gi, '$1 tourism localities'],
    [/(\d+) bài viết/gi, '$1 articles'],
    [/(\d+) bình luận/gi, '$1 comments'],
    [/Tiến độ:\s*(\d+)\/(\d+) điểm đã đi/gi, 'Progress: $1/$2 stops visited'],
    [/Chứng nhận OCOP (\d+)\/(\d+) sao/gi, 'Certified OCOP $1/$2 Stars'],
    [/~\s*([\d.,]+)\s*đ\s*\/\s*người/gi, '~ $1 VND / person'],
    [/([\d.,]+)đ(?=\s|$|\/)/g, '$1 VND'],
    [/(\d+)% ngân sách/gi, '$1% of budget'],
    [/^Du khách từ Hà Nội$/i, 'Traveler from Hanoi'],
    [/^Du khách từ Đà Nẵng$/i, 'Traveler from Da Nang'],
    [/^Du khách từ Cần Thơ$/i, 'Traveler from Can Tho'],
    [/^Du khách từ (.+)$/i, 'Traveler from $1'],
    [/Thành phố Hồ Chí Minh/gi, 'Ho Chi Minh City'],
    [/TP\. Hồ Chí Minh/gi, 'Ho Chi Minh City'],
    [/TP\. Thủ Đức/g, 'Thu Duc Ward'],
    [/Thủ Đức/g, 'Thu Duc'],
    [/Phường, Xã & Đặc Khu/gi, 'Wards, Communes & Special Zone'],
    [/phường, xã và đặc khu/gi, 'wards, communes & special zone'],
    [/Phường\s+Bến Thành/gi, 'Ben Thanh Ward'],
    [/Phường\s+Khánh Hội/gi, 'Khanh Hoi Ward'],
    [/Phường\s+Thủ Đức/gi, 'Thu Duc Ward'],
    [/Phường\s+Xuân Hòa/gi, 'Xuan Hoa Ward'],
    [/Phường\s+Tân Định/gi, 'Tan Dinh Ward'],
    [/Phường\s+Chánh Hiệp/gi, 'Chanh Hiep Ward'],
    [/Xã\s+Cần Giờ/gi, 'Can Gio Commune'],
    [/Xã\s+Củ Chi/gi, 'Cu Chi Commune'],
    [/Xã\s+Bình Lợi/gi, 'Binh Loi Commune'],
    [/Xã\s+Bình Khánh/gi, 'Binh Khanh Commune'],
    [/Xã\s+Hòa Hiệp/gi, 'Hoa Hiep Commune'],
    [/Đặc khu\s+Côn Đảo/gi, 'Con Dao Special Zone'],
    [/Quận\/Huyện/g, 'Wards & Communes'],
    [/QUẬN (\d+)/g, 'DISTRICT $1'],
    [/Quận (\d+)/g, 'District $1'],
    [/Huyện Cần Giờ/g, 'Can Gio Commune'],
    [/Huyện Củ Chi/g, 'Cu Chi Commune'],
    [/TP\.HCM/g, 'HCMC'],
    [/Văn phòng ([\d:-]+) \(T2-T7\)/g, 'Office $1 (Mon-Sat)'],
    [/Miễn phí tư vấn/g, 'Free Consultation'],
    [/(\d+) ngày/g, (_, n) => (n === '1' ? '1 day' : `${n} days`)],
    [/(\d+) người/g, (_, n) => (n === '1' ? '1 traveler' : `${n} travelers`)],
    [/Đi điểm này/g, 'Include stop'],
    [/Đã chọn/g, 'Selected'],
    [/Thêm$/g, 'Add'],
    [/Vào cổng miễn phí/g, 'Free entry'],
    [/Bảo tàng Mỹ thuật/g, 'Museum of Fine Arts'],
    [/Nhà thờ Tân Định/g, 'Tan Dinh Church'],
    [/Trung Tâm Di Sản/gi, 'Heritage Heart']
  ];

  function translateText(raw, lang) {
    if (lang !== 'en') return raw;
    const normalized = raw.replace(/\s+/g, ' ').trim();
    if (!normalized) return raw;

    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];

    if (EXACT_EN[normalized]) {
      return lead + EXACT_EN[normalized] + trail;
    }

    let out = normalized;
    for (const [re, rep] of PATTERN_EN) {
      out = out.replace(re, rep);
    }
    return lead + out + trail;
  }

  function applyTreeTranslation(lang, root) {
    const scope = root || document.body;
    if (!scope) return;

    // 0. Translate document.title
    if (originalDocTitle === null && typeof document.title === 'string') {
      originalDocTitle = document.title;
    }
    if (originalDocTitle) {
      document.title = lang === 'en' ? translateText(originalDocTitle, 'en') : originalDocTitle;
    }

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
