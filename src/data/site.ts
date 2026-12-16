export interface TourHotspotStep {
  index: number;
  title: string;
  detail: string;
  /** Hash node (nội bộ /tour360/) hoặc URL điểm chạm trực tiếp (nếu có) */
  nodeHash: string;
}

export interface TourStoryBlock {
  heading: string;
  body: string;
}

export interface TourMetric {
  value: string;
  label: string;
}

export interface TourScene {
  id: string;
  number: string;
  title: string;
  tagline: string;
  location: string;
  zone: string;
  zoneColor: string;
  thumbnail: string;
  /** Đường dẫn HTML5 Tour 360° (local /tour360/... hoặc URL ngoài như Panoee / vtour.cloud) */
  tourUrl: string;
  description: string;
  intro: string;
  storyLead: string;
  storyBlocks: TourStoryBlock[];
  steps: TourHotspotStep[];
  metrics: TourMetric[];
  ttsScript: string;
  ttsAudioUrl?: string;
  relatedProductSlugs: string[];
}

export const SITE_CONFIG = {
  brandName: "CANTHO GREEN EXPO 2027",
  shortName: "CANTHO EXPO",
  eyebrow: "CANTHO GREEN EXPO 2027 · Thành phố Cần Thơ · Triển lãm Số 3D / AR / 360°",
  heroTitle: "CANTHO GREEN EXPO 2027",
  heroSubtitle:
    "Không gian triển lãm số Tây Đô — Khám phá 4 khu vực sinh thái xanh qua Tour 360° đa điểm tương tác siêu nét và trải nghiệm 6 sản phẩm trưng bày 3D, AR gắn kết trực tiếp với từng phân khu.",
  eventDates: "19/03 – 26/09/2027",
  venue: "Trung tâm Xúc tiến Đầu tư – Thương mại & Hội chợ Triển lãm Cần Thơ",
  hours: "08:30 – 21:00 hằng ngày (Mở cửa trực tuyến 24/7)",
  organizer: "Ban Tổ chức CANTHO GREEN EXPO 2027 · Phiên bản Demo Tích hợp CMS",
  hashtag: "#CanThoGreenExpo2027 #TayDoXanh #3DAR360",
  defaultTour360Url: "https://tour.panoee.net/lang-son/634c3c6e6f1eac7d24079ed6",
};

export const HOME_STATS = [
  {
    id: "models",
    value: "3D · AR",
    label: "Khớp 100% Web · Android · iOS",
    sub: "GLB chuẩn PBR + Auto USDZ",
    kind: "ring" as const,
    percent: 96,
  },
  {
    id: "tour360",
    value: "4 Khu 360°",
    label: "Tour đa điểm siêu nét",
    sub: "Di chuyển từng cảnh & tương tác trực tiếp",
    kind: "bar" as const,
    percent: 95,
  },
  {
    id: "tts",
    value: "TTS AI",
    label: "Thuyết minh tiếng Việt",
    sub: "Phát nhanh & hỗ trợ cache MP3",
    kind: "bars" as const,
    bars: [42, 68, 95, 76, 88],
  },
  {
    id: "ocop",
    value: "6 Mẫu 3D",
    label: "Gắn kết theo từng khu vực",
    sub: "Xoay 360° & đặt thử AR tỷ lệ 1:1",
    kind: "ring" as const,
    percent: 100,
  },
];

export const TOUR_360_SCENES: TourScene[] = [
  {
    id: "khu-1-di-san-xanh",
    number: "01",
    title: "Khu 1 · Không Gian Di Sản & Kiến Trúc Xanh",
    tagline: "Hành trình 360° đa điểm chạm qua không gian cổng di sản, thảm cây xanh và cảnh quan thiên nhiên",
    location: "Phân khu Triển lãm 01 · Không gian mẫu 360°",
    zone: "Di sản & Cây xanh",
    zoneColor: "var(--agri)",
    thumbnail: "/images/tour-360-1.webp",
    tourUrl: "https://tour.panoee.net/lang-son/634c3c6e6f1eac7d24079ed6",
    description:
      "Tour 360° đa điểm siêu nét tích hợp bản đồ, góc nhìn trên cao và các điểm di chuyển trực tiếp giữa không gian kiến trúc văn hóa và cảnh quan xanh.",
    intro:
      "Khu 1 mở ra không gian thực tế ảo 360° đa điểm chạm với độ phân giải multi-res sắc nét, cho phép khách tham quan tự do di chuyển qua từng lối đi, ngắm toàn cảnh mảng xanh cùng kiến trúc di sản truyền thống. Không gian kết nối trực tiếp với 2 sản phẩm 3D biểu trưng cho văn hóa và di sản Tây Đô.",
    storyLead:
      "Số hóa không gian văn hóa, di sản và cảnh quan xanh bằng Tour 360° đa điểm giúp du khách cảm nhận trọn vẹn chiều sâu triển lãm từ xa.",
    storyBlocks: [
      {
        heading: "Di chuyển đa cảnh mượt mà như ngoài thực tế",
        body: "Hệ thống điểm chạm (hotspot) trực tiếp trên mặt đất và góc nhìn toàn cảnh trên không cho phép chuyển cảnh liên hoàn, phóng to từng chi tiết kiến trúc và tán cây xanh không vỡ nét.",
      },
      {
        heading: "Giao diện tiếng Việt trực quan & giàu tương tác",
        body: "Tích hợp thanh chọn cảnh, bản đồ định vị, thông tin giới thiệu điểm đến và âm thanh không gian, tạo chuẩn mẫu tham chiếu cho hệ thống Tour 360° của CANTHO GREEN EXPO 2027.",
      },
      {
        heading: "Gắn kết tác phẩm 3D Di sản & Mỹ nghệ",
        body: "Từ phân khu di sản xanh này, khách tham quan mở ngay 2 mô hình 3D đặc sắc là Tượng Rồng Ngọc Mỹ Nghệ Cửu Long và Đèn Bão Thương Hồ để xoay ngắm hoặc đặt thử AR.",
      },
    ],
    steps: [
      {
        index: 1,
        title: "Toàn cảnh không gian di sản xanh",
        detail: "Bấm trực tiếp vào các mũi tên tròn trên lối đi trong khung 360° để di chuyển sang từng góc cảnh mới.",
        nodeHash: "#step1",
      },
      {
        index: 2,
        title: "Góc nhìn trên cao & bản đồ điểm chạm",
        detail: "Sử dụng thanh chọn cảnh bên dưới hoặc bản đồ trong tour để chuyển nhanh giữa các điểm dừng tham quan.",
        nodeHash: "#step2",
      },
      {
        index: 3,
        title: "Kết nối sản phẩm 3D Di sản",
        detail: "Kéo xuống bên dưới để trải nghiệm 3D, AR và nghe thuyết minh AI về các tác phẩm mỹ nghệ di sản.",
        nodeHash: "#step3",
      },
    ],
    metrics: [
      { value: "Multi-Res", label: "Ảnh toàn cảnh đa phân giải siêu nét" },
      { value: "Đa điểm", label: "Di chuyển tự do giữa nhiều cảnh thực tế" },
      { value: "2 Mẫu 3D", label: "Tượng Rồng Ngọc & Đèn Bão Di Sản" },
    ],
    ttsScript:
      "Chào mừng bạn đến với Khu 1: Không Gian Di Sản và Kiến Trúc Xanh trong triển lãm số CANTHO GREEN EXPO 2027. Bạn có thể kéo xoay toàn cảnh, bấm trực tiếp vào các điểm mũi tên trên mặt đất để di chuyển qua nhiều góc nhìn khác nhau, và khám phá 2 sản phẩm 3D di sản bên dưới.",
    relatedProductSlugs: [
      "tuong-rong-ngoc-my-nghe-cuu-long",
      "den-bao-thuong-ho-cai-rang",
    ],
  },
  {
    id: "khu-2-sinh-thai-thuc-vat",
    number: "02",
    title: "Khu 2 · Khu Sinh Thái Nguồn Nước & Rừng Xanh",
    tagline: "Khám phá dòng nước tự nhiên nhiều tầng giữa hệ sinh thái rừng nhiệt đới và thảm thực vật xanh",
    location: "Phân khu Triển lãm 02 · Không gian mẫu 360°",
    zone: "Sinh thái rừng nước",
    zoneColor: "var(--forest)",
    thumbnail: "/images/tour-360-2.webp",
    tourUrl: "https://tour.panoee.net/may-waterfall/64ae1436440d4026a95cb137",
    description:
      "Trải nghiệm 360° đa điểm chạm giữa không gian suối thác trong xanh và tán rừng nhiệt đới rợp bóng mát.",
    intro:
      "Khu 2 đưa người xem hòa mình vào bầu không khí mát lành của hệ sinh thái nước tự nhiên và thảm thực vật rừng nhiệt đới xanh mướt. Người dùng có thể bấm chuyển qua lại nhiều vị trí đứng dọc bờ suối và trên cao, kết nối trực tiếp tới 2 sản phẩm 3D gắn với nông nghiệp và thực vật xanh: Chậu Cây Kiểng Sinh Thái và Khay Mây Tre Đan.",
    storyLead:
      "Nguồn nước trong lành và thảm thực vật xanh là nền tảng của du lịch sinh thái và nông nghiệp bền vững.",
    storyBlocks: [
      {
        heading: "Hệ sinh thái nước & rừng nhiệt đới sống động",
        body: "Góc máy 360° đặt tại nhiều cao độ khác nhau dọc theo dòng nước giúp du khách quan sát cận cảnh thềm đá tự nhiên và tán cây rừng xanh mát.",
      },
      {
        heading: "Trải nghiệm đa nền tảng mượt mà",
        body: "Tối ưu hiển thị từ màn hình máy tính độ phân giải cao tới điện thoại cảm ứng, hỗ trợ chế độ toàn màn hình và xoay cảm biến con quay hồi chuyển.",
      },
      {
        heading: "Liên kết sản phẩm 3D Thực vật & Thủ công Xanh",
        body: "Hai mô hình 3D Chậu Cây Kiểng Sinh Thái Phong Điền và Khay Mây Tre Đan Nông Sản Xanh phản ánh trực tiếp tinh thần sống xanh hài hòa cùng tự nhiên.",
      },
    ],
    steps: [
      {
        index: 1,
        title: "Ngắm không gian sinh thái nước 360°",
        detail: "Xoay khung hình và phóng to để quan sát độ sắc nét của dòng nước và tán cây xanh xung quanh.",
        nodeHash: "#step1",
      },
      {
        index: 2,
        title: "Di chuyển dọc các điểm ngắm cảnh",
        detail: "Chạm các điểm nút chuyển cảnh trong tour để đi dọc bờ suối và chuyển lên góc nhìn toàn cảnh.",
        nodeHash: "#step2",
      },
      {
        index: 3,
        title: "Khám phá 2 mẫu 3D Nông nghiệp Xanh",
        detail: "Mở xem 3D & AR cho Chậu Cây Kiểng Sinh Thái và Khay Mây Tre Đan ngay phía dưới.",
        nodeHash: "#step3",
      },
    ],
    metrics: [
      { value: "4K+ 360°", label: "Độ sắc nét chuẩn đa phân giải" },
      { value: "100%", label: "Không gian mặt nước & rừng cây tự nhiên" },
      { value: "2 Mẫu 3D", label: "Cây Kiểng Sinh Thái & Khay Mây Tre" },
    ],
    ttsScript:
      "Chào mừng bạn đến với Khu 2: Khu Sinh Thái Nguồn Nước và Rừng Xanh tại CANTHO GREEN EXPO 2027. Không gian 360 độ tái hiện sống động hệ sinh thái nước trong lành giữa thảm thực vật nhiệt đới. Hãy bấm vào các nút di chuyển trong tour để thay đổi vị trí tham quan và khám phá 2 sản phẩm 3D xanh bên dưới.",
    relatedProductSlugs: [
      "chau-cay-kieng-sinh-thai-phong-dien",
      "khay-may-tre-dan-nong-san-xanh",
    ],
  },
  {
    id: "khu-3-du-lich-sinh-thai-mo",
    number: "03",
    title: "Khu 3 · Không Gian Nghỉ Dưỡng & Đồi Xanh Sinh Thái",
    tagline: "Mô hình du lịch sinh thái bền vững giữa đồi cây xanh, lối dạo tự nhiên và không gian mở",
    location: "Phân khu Triển lãm 03 · Không gian mẫu 360°",
    zone: "Du lịch sinh thái",
    zoneColor: "var(--orn)",
    thumbnail: "/images/tour-360-3.webp",
    tourUrl: "https://tour.panoee.net/destar/99",
    description:
      "Dạo bước 360° qua không gian nghỉ dưỡng sinh thái giữa thiên nhiên xanh với nhiều điểm dừng tham quan từ lối dạo sân vườn đến khu lưu trú mở.",
    intro:
      "Khu 3 giới thiệu xu hướng du lịch sinh thái nghỉ dưỡng gần gũi thiên nhiên với mật độ cây xanh cao, kiến trúc nhẹ thân thiện môi trường và các lối dạo bộ ngoài trời. Khách tham quan có thể bấm di chuyển qua nhiều điểm trong khuôn viên, đồng thời trải nghiệm 2 sản phẩm 3D gắn với không gian dã ngoại và thủ công xanh: Đèn Bão Công Viên Xanh và Khay Mây Tre Đan.",
    storyLead:
      "Kiến trúc mở hài hòa cảnh quan xanh mang đến chuẩn mực mới cho du lịch sinh thái bền vững.",
    storyBlocks: [
      {
        heading: "Không gian nghỉ dưỡng mở giữa thiên nhiên",
        body: "Các khu lưu trú sinh thái và lối dạo được bố trí nương theo cảnh quan tự nhiên, giữ nguyên thảm cỏ và tán cây xanh nhằm giảm tối đa tác động đến môi trường.",
      },
      {
        heading: "Hành trình tham quan đa node linh hoạt",
        body: "Người dùng dễ dàng đi từ khu vực lối vào, sân sinh hoạt ngoài trời đến từng không gian nghỉ dưỡng chỉ bằng một cú chạm vào các điểm mũi tên trên màn hình 360°.",
      },
      {
        heading: "Ứng dụng sản phẩm thủ công & chiếu sáng sinh thái",
        body: "Kết hợp Đèn Bão chiếu sáng ấm áp về đêm cùng các vật dụng Khay Mây Tre Đan thân thiện môi trường giúp nâng tầm trải nghiệm xanh cho du khách.",
      },
    ],
    steps: [
      {
        index: 1,
        title: "Toàn cảnh khuôn viên xanh sinh thái",
        detail: "Xoay 360° quan sát bố cục khuôn viên sinh thái và bấm các điểm chạm để đi sâu vào từng phân khu.",
        nodeHash: "#step1",
      },
      {
        index: 2,
        title: "Khám phá không gian lưu trú sinh thái",
        detail: "Chuyển cảnh vào khu vực nghỉ dưỡng mở, quan sát cách bố trí nội thất gắn kết với cảnh quan bên ngoài.",
        nodeHash: "#step2",
      },
      {
        index: 3,
        title: "Đặt thử 3D/AR phụ kiện sinh thái",
        detail: "Trải nghiệm mô hình 3D Đèn Bão Thương Hồ và Khay Mây Tre Đan với tỷ lệ cầm tay chuẩn xác.",
        nodeHash: "#step3",
      },
    ],
    metrics: [
      { value: "Đa cảnh", label: "Di chuyển tự do từ lối dạo đến khu nghỉ" },
      { value: "Eco Style", label: "Mô hình du lịch sinh thái giảm phát thải" },
      { value: "2 Mẫu 3D", label: "Đèn Bão Sinh Thái & Khay Mây Tre Đan" },
    ],
    ttsScript:
      "Chào mừng bạn đến với Khu 3: Không Gian Nghỉ Dưỡng và Đồi Xanh Sinh Thái. Bạn đang trải nghiệm mô hình du lịch sinh thái gần gũi thiên nhiên qua góc nhìn 360 độ đa điểm sắc nét. Hãy bấm các điểm di chuyển trong tour để tham quan khuôn viên và xem 2 mẫu 3D đặc trưng ở bên dưới.",
    relatedProductSlugs: [
      "den-bao-thuong-ho-cai-rang",
      "khay-may-tre-dan-nong-san-xanh",
    ],
  },
  {
    id: "khu-4-vuon-nhiet-doi-tra-dao",
    number: "04",
    title: "Khu 4 · Vườn Nhiệt Đới & Không Gian Thưởng Trà",
    tagline: "Khu vườn nhiệt đới xanh mướt, mặt hồ thư giãn và nghệ thuật bài trí hoa kiểng – trà đạo",
    location: "Phân khu Triển lãm 04 · Không gian mẫu 360°",
    zone: "Vườn xanh & Trà đạo",
    zoneColor: "var(--craft)",
    thumbnail: "/images/tour-360-4.webp",
    tourUrl: "https://tour.panoee.net/ethanvillatour/garden-3",
    description:
      "Khám phá 360° khu vườn nhiệt đới rợp bóng cây xanh, hồ nước trong vắt và kiến trúc gỗ thanh lịch kết nối tinh hoa hoa kiểng – trà đạo.",
    intro:
      "Khu 4 tái hiện trọn vẹn vẻ đẹp thanh bình của một khu vườn nhiệt đới Á Đông với tán cây xanh dày, lối đi lát đá tự nhiên và không gian thư giãn bên mặt nước. Từ điểm nhìn khu vườn 360° sắc nét này, du khách có thể bước vào từng góc kiến trúc và khám phá 2 sản phẩm 3D tinh tế: Lọ Hoa Thủy Tinh Nghệ Thuật và Tách Trà Sứ Thủ Công Tây Đô.",
    storyLead:
      "Vườn cây nhiệt đới kết hợp mặt nước và kiến trúc mở tạo nên không gian hoàn hảo để thưởng trà và chiêm ngưỡng nghệ thuật hoa kiểng.",
    storyBlocks: [
      {
        heading: "Cảnh quan vườn nhiệt đới nhiều tầng tán",
        body: "Sự kết hợp giữa cây bóng mát, bụi hoa lá nhiệt đới và mặt nước giúp điều hòa vi khí hậu tự nhiên, mang lại sự mát mẻ và thư thái đặc trưng.",
      },
      {
        heading: "Di chuyển mượt mà từ vườn vào không gian trong nhà",
        body: "Các điểm chạm chuyển cảnh cho phép đi dọc khu vườn, ngắm hồ nước và bước thẳng vào không gian tiếp khách thưởng trà với độ chi tiết ánh sáng cực cao.",
      },
      {
        heading: "Tôn vinh nghệ thuật bài trí Hoa & Trà Đạo",
        body: "Hai sản phẩm 3D Lọ Hoa Thủy Tinh Nghệ Thuật và Tách Trà Sứ Thủ Công được số hóa vật liệu xuyên sáng PBR, sẵn sàng để đặt thử AR trên bàn trà thực tế.",
      },
    ],
    steps: [
      {
        index: 1,
        title: "Không gian khu vườn nhiệt đới",
        detail: "Bắt đầu từ lối vườn xanh mướt, xoay 360° để ngắm hệ thực vật nhiệt đới và ánh sáng tự nhiên.",
        nodeHash: "#step1",
      },
      {
        index: 2,
        title: "Hồ nước & không gian nghỉ dưỡng mở",
        detail: "Bấm các nút di chuyển trong tour để bước tới khu vực hồ nước và không gian kiến trúc gỗ bên trong.",
        nodeHash: "#step2",
      },
      {
        index: 3,
        title: "Trải nghiệm 3D Lọ Hoa & Tách Trà Sứ",
        detail: "Mở xem 3D, đặt thử AR và nghe thuyết minh tiếng Việt cho 2 sản phẩm tinh hoa của Khu 4.",
        nodeHash: "#step3",
      },
    ],
    metrics: [
      { value: "HDR 360°", label: "Ánh sáng & chi tiết khu vườn cực sắc nét" },
      { value: "Trong · Ngoài", label: "Di chuyển liền mạch từ vườn vào nội thất" },
      { value: "2 Mẫu 3D", label: "Lọ Hoa Thủy Tinh & Tách Trà Sứ Tây Đô" },
    ],
    ttsScript:
      "Chào mừng bạn đến với Khu 4: Vườn Nhiệt Đới và Không Gian Thưởng Trà tại CANTHO GREEN EXPO 2027. Hãy xoay khung hình 360 độ và bấm vào các điểm di chuyển để dạo quanh khu vườn nhiệt đới xanh mát, hồ nước trong vắt, và khám phá 2 tác phẩm 3D tinh tế của không gian này là Lọ Hoa Thủy Tinh Nghệ Thuật và Tách Trà Sứ Thủ Công Tây Đô.",
    relatedProductSlugs: [
      "lo-hoa-nghe-thuat-lang-hoa-mien-tay",
      "tach-tra-su-miet-vuon-tay-do",
    ],
  },
];

export function getTourSceneById(id: string): TourScene | undefined {
  return TOUR_360_SCENES.find((s) => s.id === id);
}

export function getAdjacentTourScenes(id: string): {
  prev: TourScene;
  next: TourScene;
} {
  const idx = TOUR_360_SCENES.findIndex((s) => s.id === id);
  const safeIdx = idx === -1 ? 0 : idx;
  const total = TOUR_360_SCENES.length;
  return {
    prev: TOUR_360_SCENES[(safeIdx - 1 + total) % total],
    next: TOUR_360_SCENES[(safeIdx + 1) % total],
  };
}
