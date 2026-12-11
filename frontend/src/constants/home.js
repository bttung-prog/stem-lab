export const HERO_FEATURES = [
  {
    icon: "🧪",
    label: "Kéo thả trực quan",
    className: "border-primary/30 bg-primary-light/60 text-primary-dark",
  },
  {
    icon: "⚡",
    label: "Thí nghiệm sinh động",
    className: "border-accent-yellow/50 bg-accent-yellow/15 text-amber-800",
  },
  {
    icon: "🏆",
    label: "Học qua thực hành",
    className: "border-accent-orange/40 bg-accent-orange/10 text-orange-800",
  },
];

export const PROBLEM_SOLUTIONS = [
  {
    id: "visualize",
    problem: {
      icon: "book-x",
      title: "Khó hình dung kiến thức",
      description: "Chỉ học qua lý thuyết và hình ảnh tĩnh",
    },
    solution: {
      icon: "monitor-play",
      title: "Mô phỏng trực quan",
      description: "Minh họa các hiện tượng bằng hình ảnh và hoạt ảnh",
    },
  },
  {
    id: "practice",
    problem: {
      icon: "flask",
      title: "Thiếu cơ hội thực hành",
      description: "Không phải lúc nào cũng có đủ thiết bị thí nghiệm",
    },
    solution: {
      icon: "pointer",
      title: "Thí nghiệm ảo",
      description: "Tương tác với dụng cụ và thực hiện theo kịch bản",
    },
  },
  {
    id: "observe",
    problem: {
      icon: "eye-off",
      title: "Khó quan sát hiện tượng",
      description: "Một số quá trình khó quan sát trực tiếp",
    },
    solution: {
      icon: "scan-eye",
      title: "Quan sát từng bước",
      description: "Theo dõi diễn biến và kết quả của thí nghiệm",
    },
  },
  {
    id: "interact",
    problem: {
      icon: "book-open",
      title: "Thiếu tính tương tác",
      description: "Ít cơ hội chủ động thao tác và khám phá",
    },
    solution: {
      icon: "lightbulb",
      title: "Chủ động khám phá",
      description: "Tự thực hiện thao tác và tìm hiểu kiến thức liên quan",
    },
  },
];

export const BENEFITS = [
  {
    number: "01",
    title: "Học tập trực quan",
    description:
      "Quan sát các hiện tượng khoa học thông qua hình ảnh và mô phỏng sinh động, giúp kiến thức trở nên dễ hiểu hơn.",
    image: "/images/benefits/loi-ich1.png",
  },
  {
    number: "02",
    title: "Tương tác và trải nghiệm",
    description:
      "Chủ động thao tác, thực hiện các bước thí nghiệm và khám phá sự thay đổi của các hiện tượng.",
    image: "/images/benefits/loi-ich2.png",
  },
  {
    number: "03",
    title: "Phát triển tư duy khoa học",
    description:
      "Rèn luyện khả năng quan sát, đặt câu hỏi, phân tích hiện tượng và rút ra kết luận.",
    image: "/images/benefits/loi-ich3.png",
  },
  {
    number: "04",
    title: "Khơi dậy sự sáng tạo",
    description:
      "Khuyến khích học sinh tìm tòi, khám phá và vận dụng kiến thức để giải quyết các vấn đề thực tiễn.",
    image: "/images/benefits/loi-ich4.png",
  },
  {
    number: "05",
    title: "Củng cố kiến thức",
    description:
      "Kết nối kiến thức đã học với các thí nghiệm, giúp ghi nhớ và hiểu sâu nội dung bài học.",
    image: "/images/benefits/loi-ich5.png",
  },
  {
    number: "06",
    title: "Học tập linh hoạt",
    description:
      "Dễ dàng truy cập và trải nghiệm các thí nghiệm mô phỏng thông qua website ở nhiều thời điểm khác nhau.",
    image: "/images/benefits/loi-ich6.png",
  },
];

export const PLATFORM_FEATURES = [
  {
    id: "simulation",
    side: "left",
    icon: "flask-gear",
    title: "Thí nghiệm mô phỏng tương tác",
    description:
      "Thực hiện các thao tác thí nghiệm trong môi trường ảo và quan sát hiện tượng khoa học.",
    borderClass: "border-emerald-400/80 group-hover:border-emerald-500",
    badgeClass: "bg-emerald-500 text-white",
    titleClass: "text-emerald-700",
    dotClass: "bg-emerald-500 ring-emerald-100",
  },
  {
    id: "knowledge",
    side: "right",
    icon: "book-bulb",
    title: "Kiến thức khoa học trực quan",
    description:
      "Tìm hiểu kiến thức nền tảng, mục tiêu và nguyên lý khoa học liên quan đến từng thí nghiệm.",
    borderClass: "border-amber-400/80 group-hover:border-amber-500",
    badgeClass: "bg-amber-500 text-white",
    titleClass: "text-amber-700",
    dotClass: "bg-amber-500 ring-amber-100",
  },
  {
    id: "steps",
    side: "left",
    icon: "clipboard-steps",
    title: "Hướng dẫn thực hiện từng bước",
    description:
      "Làm theo kịch bản thí nghiệm được hướng dẫn rõ ràng, từ chuẩn bị dụng cụ đến quan sát kết quả.",
    borderClass: "border-violet-400/80 group-hover:border-violet-500",
    badgeClass: "bg-violet-600 text-white",
    titleClass: "text-violet-700",
    dotClass: "bg-violet-500 ring-violet-100",
  },
  {
    id: "quiz",
    side: "right",
    icon: "quiz-badge",
    title: "Câu hỏi củng cố kiến thức",
    description:
      "Trả lời các câu hỏi sau thí nghiệm để kiểm tra mức độ hiểu và ghi nhớ kiến thức.",
    borderClass: "border-rose-400/80 group-hover:border-rose-500",
    badgeClass: "bg-rose-500 text-white",
    titleClass: "text-rose-700",
    dotClass: "bg-rose-500 ring-rose-100",
  },
];

export const DISCOVERIES = [
  {
    id: "cau-vong",
    category: "Vật lý & Ánh sáng",
    categoryClass: "bg-primary-light text-primary-dark",
    bannerClass: "from-sky-50/90 via-blue-50/40 to-surface",
    title: "Tại sao cầu vồng lại có 7 màu?",
    subtitle: "Ánh sáng trắng thực sự chứa những gì?",
    image: "/images/discoveries/kham-pha1.png",
    href: "/lop-9",
  },
  {
    id: "sat-bi-gi",
    category: "Hóa học & Vật liệu",
    categoryClass: "bg-orange-100/80 text-orange-700",
    bannerClass: "from-orange-50/90 via-amber-50/40 to-surface",
    title: "Tại sao sắt để lâu lại bị gỉ?",
    subtitle: "Điều gì đang xảy ra bên trong kim loại?",
    image: "/images/discoveries/kham-pha2.png",
    href: "/lop-8",
  },
  {
    id: "quang-hop",
    category: "Sinh học & Tự nhiên",
    categoryClass: "bg-primary-light text-primary-dark",
    bannerClass: "from-emerald-50/90 via-green-50/40 to-surface",
    title: "Thực vật có thể tự tạo ra thức ăn như thế nào?",
    subtitle: "Điều kỳ diệu gì diễn ra trong những chiếc lá?",
    image: "/images/discoveries/kham-pha3.png",
    href: "/lop-7",
  },
  {
    id: "nui-lua",
    category: "Địa chất & Trái đất",
    categoryClass: "bg-orange-100/80 text-orange-700",
    bannerClass: "from-amber-50/90 via-orange-50/40 to-surface",
    title: "Điều gì khiến núi lửa phun trào?",
    subtitle: "Có gì đang ẩn giấu sâu bên dưới lòng đất?",
    image: "/images/discoveries/kham-pha4.png",
    href: "/lop-6",
  },
];

export const GRADE_PROGRAMS = [
  {
    grade: "6",
    subtitle: "Khởi đầu khám phá",
    topics: ["Tế bào", "Chất & hỗn hợp", "Lực & chuyển động"],
    icon: "leaf",
    headerClass: "from-emerald-50 to-emerald-100/70",
    badgeClass: "bg-emerald-500 text-white",
    iconClass: "text-emerald-500",
    tagClass: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    buttonClass: "bg-emerald-500 hover:bg-emerald-600",
    borderClass: "group-hover:border-emerald-300",
  },
  {
    grade: "7",
    subtitle: "Tư duy khoa học",
    topics: ["Nguyên tử", "Ánh sáng & âm thanh", "Quang hợp"],
    icon: "atom",
    headerClass: "from-sky-50 to-sky-100/70",
    badgeClass: "bg-sky-500 text-white",
    iconClass: "text-sky-500",
    tagClass: "bg-sky-50 text-sky-700 ring-sky-200",
    buttonClass: "bg-sky-500 hover:bg-sky-600",
    borderClass: "group-hover:border-sky-300",
  },
  {
    grade: "8",
    subtitle: "Thực hành chuyên sâu",
    topics: ["Phản ứng hóa học", "Acid – Base", "Điện học"],
    icon: "flask",
    headerClass: "from-amber-50 to-amber-100/70",
    badgeClass: "bg-amber-500 text-white",
    iconClass: "text-amber-500",
    tagClass: "bg-amber-50 text-amber-700 ring-amber-200",
    buttonClass: "bg-amber-500 hover:bg-amber-600",
    borderClass: "group-hover:border-amber-300",
  },
  {
    grade: "9",
    subtitle: "Chinh phục kiến thức",
    topics: ["Quang học", "Kim loại & hữu cơ", "Di truyền"],
    icon: "dna",
    headerClass: "from-violet-50 to-violet-100/70",
    badgeClass: "bg-violet-500 text-white",
    iconClass: "text-violet-500",
    tagClass: "bg-violet-50 text-violet-700 ring-violet-200",
    buttonClass: "bg-violet-500 hover:bg-violet-600",
    borderClass: "group-hover:border-violet-300",
  },
];
