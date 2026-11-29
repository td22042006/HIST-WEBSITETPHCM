/**
 * data.js — Mock Data cho Frontend Website Du Lịch & OCOP TP.HCM
 * Dễ dàng thay thế bằng API từ backend ở giai đoạn sau.
 */

'use strict';

window.HCMC_DATA = {
  ocopProducts: [
    {
      id: 'mat-ong-can-gio',
      name: 'Mật ong rừng Cần Giờ',
      origin: 'Huyện Cần Giờ',
      stars: 5,
      badge: 'OCOP 5★',
      image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Honey_from_jar.jpg?width=500',
      fallbackImage: 'https://commons.wikimedia.org/wiki/Special:FilePath/HoneyComb.jpg?width=500',
      description: 'Mật ong thiên nhiên thu hoạch từ rừng ngập mặn Cần Giờ — khu dự trữ sinh quyển thế giới, hương vị thanh khiết và giàu khoáng chất tự nhiên.',
      highlights: ['Chuẩn OCOP 5 sao', 'Khai thác bền vững', '100% nguyên chất']
    },
    {
      id: 'rau-vietgap-cu-chi',
      name: 'Rau sạch VietGAP',
      origin: 'Huyện Củ Chi',
      stars: 4,
      badge: 'OCOP 4★',
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80',
      fallbackImage: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80',
      description: 'Nông sản xanh đạt tiêu chuẩn VietGAP tại vùng đất nông nghiệp công nghệ cao Củ Chi, phục vụ chuỗi ẩm thực sạch của Thành phố.',
      highlights: ['Chuẩn VietGAP', 'Nông nghiệp công nghệ cao', 'Truy xuất nguồn gốc']
    },
    {
      id: 'ca-phe-rang-xay',
      name: 'Cà phê rang xay',
      origin: 'Quận 1 & TP. Thủ Đức',
      stars: 5,
      badge: 'OCOP 5★',
      image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=400&q=80',
      fallbackImage: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=400&q=80',
      description: 'Dòng cà phê đặc sản mang đậm văn hóa cà phê sữa đá Sài Gòn, rang mộc giữ trọn hương thơm nồng nàn.',
      highlights: ['Rang mộc thủ công', 'Đặc sản quà tặng', 'Hương vị Sài Gòn']
    },
    {
      id: 'kho-ca-dua-can-gio',
      name: 'Khô cá dứa Cần Giờ',
      origin: 'Huyện Cần Giờ',
      stars: 4,
      badge: 'OCOP 4★',
      image: 'https://images.unsplash.com/photo-1534604973900-c43ab4c2e0ab?auto=format&fit=crop&w=400&q=80',
      fallbackImage: 'https://images.unsplash.com/photo-1534604973900-c43ab4c2e0ab?auto=format&fit=crop&w=400&q=80',
      description: 'Đặc sản trứ danh vùng cửa biển Cần Giờ với thịt cá dẻo thơm, ít mặn, được đóng gói hút chân không đạt chuẩn an toàn thực phẩm.',
      highlights: ['Đặc sản cửa biển', 'Đóng gói hút chân không', 'Chuẩn OCOP 4 sao']
    },
    {
      id: 'thu-cong-my-nghe',
      name: 'Thủ công mỹ nghệ',
      origin: 'Bình Chánh & Quận 5',
      stars: 4,
      badge: 'OCOP 4★',
      image: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=400&q=80',
      fallbackImage: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=400&q=80',
      description: 'Sản phẩm mây tre đan, nhang trầm và gốm thủ công tinh xảo từ các làng nghề truyền thống lâu đời tại TP.HCM.',
      highlights: ['Làng nghề truyền thống', 'Thân thiện môi trường', 'Quà lưu niệm văn hóa']
    },
    {
      id: 'banh-trang-cu-chi',
      name: 'Bánh tráng Củ Chi',
      origin: 'Huyện Củ Chi',
      stars: 5,
      badge: 'OCOP 5★',
      image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Vietnamese_%22banh_trang_tron%22.JPG?width=500',
      fallbackImage: 'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=400&q=80',
      description: 'Nghề tráng bánh truyền thống hơn 100 năm tuổi tại Phú Hòa Đông — Củ Chi, bánh mỏng dai, thơm vị gạo mới.',
      highlights: ['Di sản làng nghề', 'Không chất bảo quản', 'OCOP tiêu biểu']
    }
  ],

  localities: [
    {
      id: 'quan-1',
      name: 'Quận 1 — Trung Tâm Di Sản',
      area: 'Trung tâm Thành phố',
      category: 'Di sản & Đô thị',
      duration: '1 – 2 ngày • 25+ điểm đến',
      highlightLabel: 'Miễn phí tham quan phố đi bộ',
      image: 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=700&q=80',
      description: 'Trái tim năng động của TP.HCM với Dinh Độc Lập, Nhà thờ Đức Bà, Bưu điện Thành phố, Chợ Bến Thành và Phố đi bộ Nguyễn Huệ.',
      spots: ['Dinh Độc Lập', 'Chợ Bến Thành', 'Phố đi bộ Nguyễn Huệ', 'Nhà hát Thành phố']
    },
    {
      id: 'can-gio',
      name: 'Cần Giờ — Rừng Ngập Mặn',
      area: 'Huyện Cần Giờ',
      category: 'Du lịch Sinh thái',
      duration: '1 ngày • 12+ điểm sinh thái',
      highlightLabel: 'Khu dự trữ sinh quyển',
      image: 'assets/images/destinations/can-gio.jpg',
      fallbackImage: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=700&q=80',
      description: 'Lá phổi xanh phía Đông Nam TP.HCM nổi bật với rừng đước bạt ngàn, Đảo Khỉ, chiến khu Rừng Sác và các sản phẩm OCOP biển rừng.',
      spots: ['Khu du lịch Vàm Sát', 'Đảo Khỉ Cần Giờ', 'Chợ Hàng Dương', 'Lăng Ông Thủy Tướng']
    },
    {
      id: 'cu-chi',
      name: 'Củ Chi — Đất Thép Thành Đồng',
      area: 'Huyện Củ Chi',
      category: 'Lịch sử & Làng nghề',
      duration: 'Nửa ngày – 1 ngày',
      highlightLabel: 'Di tích Quốc gia đặc biệt',
      image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Cu_Chi_Tunnel_Entry_(1).jpg?width=700',
      fallbackImage: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=700&q=80',
      description: 'Khám phá hệ thống địa đạo huyền thoại dài hơn 250 km cùng làng nghề bánh tráng truyền thống và nông trại xanh Củ Chi.',
      spots: ['Địa đạo Bến Dược', 'Địa đạo Bến Đình', 'Làng bánh tráng Phú Hòa Đông', 'Nông trại sinh thái']
    },
    {
      id: 'quan-4',
      name: 'Quận 4 — Bến Nhà Rồng',
      area: 'Quận 4',
      category: 'Văn hóa & Ẩm thực',
      duration: '3 – 4 giờ • Ven sông Sài Gòn',
      highlightLabel: 'Bảo tàng Hồ Chí Minh',
      image: 'assets/images/destinations/ben-nha-rong.jpg',
      fallbackImage: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=700&q=80',
      description: 'Địa danh lịch sử thiêng liêng bên dòng sông Sài Gòn gắn liền với hành trình tìm đường cứu nước, kết hợp thiên đường ẩm thực đường phố.',
      spots: ['Bến Nhà Rồng', 'Phố ẩm thực Vĩnh Khánh', 'Cầu Mống', 'Công viên ven sông']
    },
    {
      id: 'binh-chanh',
      name: 'Bình Chánh — Làng Mai Bình Lợi',
      area: 'Bình Chánh',
      category: 'Làng nghề & Sinh thái',
      duration: '1 ngày • Miền Tây giữa Sài Gòn',
      highlightLabel: 'Mô hình du lịch cộng đồng',
      image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Hoa_mai.jpg?width=700',
      fallbackImage: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=700&q=80',
      description: 'Vùng sinh thái thanh bình với Làng Mai Vàng Bình Lợi, Chùa Thanh Tâm, Công viên văn hóa Láng Le và các workshop trải nghiệm bản địa.',
      spots: ['Làng Mai Vàng Bình Lợi', 'Chùa Thanh Tâm', 'Công viên Láng Le', 'Vườn dừa Bonsai']
    },
    {
      id: 'quan-5',
      name: 'Quận 5 — Phố Cổ Chợ Lớn',
      area: 'Quận 5',
      category: 'Văn hóa & Ẩm thực',
      duration: 'Nửa ngày • Phố người Hoa',
      highlightLabel: 'Kiến trúc hội quán cổ',
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=700&q=80',
      description: 'Không gian giao thoa văn hóa Việt – Hoa độc đáo với Hội quán Tuệ Thành, phố lồng đèn Lương Nhữ Học và ẩm thực Chợ Lớn trứ danh.',
      spots: ['Chùa Bà Thiên Hậu', 'Phố thuốc Bắc Hải Thượng Lãn Ông', 'Chợ Bình Tây', 'Phố lồng đèn']
    }
  ],

  mapPins: [
    {
      id: 'pin-cu-chi',
      name: 'Huyện Củ Chi',
      tag: 'Di tích lịch sử & OCOP',
      desc: 'Địa đạo Củ Chi, làng nghề bánh tráng 100 năm và nông sản VietGAP.',
      x: 115,
      y: 68
    },
    {
      id: 'pin-binh-chanh',
      name: 'Bình Chánh (Bình Lợi)',
      tag: 'Sinh thái & Làng nghề',
      desc: 'Làng Mai Vàng Bình Lợi, Chùa Thanh Tâm, Công viên văn hóa Láng Le.',
      x: 145,
      y: 165
    },
    {
      id: 'pin-quan-1',
      name: 'Quận 1 & Quận 4',
      tag: 'Trung tâm Di sản',
      desc: 'Bến Nhà Rồng, Dinh Độc Lập, Chợ Bến Thành, Phố đi bộ Nguyễn Huệ.',
      x: 222,
      y: 145
    },
    {
      id: 'pin-thu-duc',
      name: 'TP. Thủ Đức',
      tag: 'Đô thị sáng tạo',
      desc: 'Khu du lịch Suối Tiên, Bảo tàng Áo dài, công viên bờ sông Sài Gòn.',
      x: 288,
      y: 120
    },
    {
      id: 'pin-can-gio',
      name: 'Huyện Cần Giờ',
      tag: 'Khu sinh quyển thế giới',
      desc: 'Rừng ngập mặn Vàm Sát, Đảo Khỉ, mật ong rừng và khô cá dứa OCOP.',
      x: 278,
      y: 252
    }
  ],

  reviews: [
    {
      name: 'Nguyễn Thị Lan',
      city: 'Du khách từ Hà Nội',
      stars: 5,
      text: 'Thành phố Hồ Chí Minh thật sự sôi động và ấm áp! Từ trung tâm Quận 1 hiện đại đến làng mai Bình Lợi, địa đạo Củ Chi — thông tin trên cổng du lịch rất rõ ràng và dễ tra cứu.',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80'
    },
    {
      name: 'Trần Minh Tuấn',
      city: 'Du khách từ Đà Nẵng',
      stars: 5,
      text: 'Chuyến đi rừng ngập mặn Cần Giờ vượt ngoài mong đợi. Nhờ bản đồ địa phương và mục OCOP trên website mà gia đình tôi mua được mật ong rừng và khô cá dứa chính gốc.',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80'
    },
    {
      name: 'Lê Hương Giang',
      city: 'Du khách từ Cần Thơ',
      stars: 5,
      text: 'Giao diện trang web rất trực quan, màu sắc hài hòa và có bản đồ từng khu vực ở TP.HCM. Chỉ mất vài phút là tôi đã lên xong lịch trình cuối tuần cho cả nhóm bạn.',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&q=80'
    }
  ],

  i18n: {
    vi: {
      heroBadge: 'Cổng thông tin Du lịch & OCOP TP.HCM',
      heroTitleStart: 'Khám Phá Du Lịch',
      heroTitleHighlight: 'Thành Phố Hồ Chí Minh',
      heroDesc: 'Điểm đến năng động bậc nhất Việt Nam — nơi giao thoa di sản 300 năm, văn hóa sông nước, sinh thái rừng biển và tinh hoa sản phẩm OCOP địa phương.',
      searchBtn: 'Tìm Kiếm',
      ocopTitle: 'Sản Phẩm OCOP Tiêu Biểu',
      ocopSub: 'Tinh hoa đặc sản địa phương đạt chuẩn 4–5 sao của Thành phố Hồ Chí Minh.',
      destTitle: 'Các Địa Phương Du Lịch',
      destSub: 'Khám phá bản sắc riêng của từng quận, huyện và thành phố Thủ Đức.',
      infoItem1Title: 'Giới Thiệu Cổng Du Lịch TP.HCM',
      infoItem2Title: 'Kết Nối Sản Phẩm OCOP 4–5 Sao',
      infoItem3Title: 'Bản Đồ & Hành Trình 22 Quận/Huyện',
      reviewsTitle: 'Cảm Nhận Du Khách',
      reviewsSub: 'Chia sẻ thực tế từ những du khách đã trải nghiệm Thành phố Hồ Chí Minh.'
    },
    en: {
      heroBadge: 'Ho Chi Minh City Tourism & OCOP Portal',
      heroTitleStart: 'Discover Tourism in',
      heroTitleHighlight: 'Ho Chi Minh City',
      heroDesc: 'Vietnam’s most vibrant metropolis — blending 300 years of heritage, riverfront culture, mangrove eco-reserves, and authentic local OCOP crafts.',
      searchBtn: 'Search',
      ocopTitle: 'Featured OCOP Products',
      ocopSub: 'Signature 4–5 star certified local specialties from Ho Chi Minh City.',
      destTitle: 'Tourism Localities',
      destSub: 'Explore the distinct charm of districts across Ho Chi Minh City & Thu Duc.',
      infoItem1Title: 'About HCMC Tourism Portal',
      infoItem2Title: '4–5 Star OCOP Showcase',
      infoItem3Title: '22 Districts & Interactive Map',
      reviewsTitle: 'Traveler Stories',
      reviewsSub: 'Real experiences shared by visitors exploring Ho Chi Minh City.'
    }
  }
};
