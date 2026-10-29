// Data master konten & destinasi statis berdasarkan desain resmi Informasi Terkini.png & Detail_Informasi_Terkini.png
// Digunakan sebagai referensi tampilan presisi tinggi dan fallback jika backend belum memiliki data lengkap.

export interface DestinationDetailSection {
  dayaTarik: string;
  yangBisaDilihat: string[];
  caraKeSana: string[];
  waktuPerjalanan: string;
  tipsBerkunjung: string;
  quote: string;
}

export interface DestinationItem {
  id: number;
  title: string;
  categoryBadge: string;
  badgeBgColor?: string;
  locationArea: string;
  description: string;
  bottomTag: string;
  bottomValue: string;
  image: string;
  category: "destinasi" | "edukasi" | "fasilitas" | "panduan";
  mapLink?: string;
  content?: string;
  date?: string;
  isRecommended?: boolean;
  detail?: DestinationDetailSection;
}

export interface ArticleItem {
  id: number;
  categoryBadge: string;
  readTime: string;
  date: string;
  topic: string;
  title: string;
  summary: string;
  authorInitials: string;
  authorName: string;
  authorRole: string;
  category: "destinasi" | "edukasi" | "fasilitas" | "panduan";
}

export const OFFICIAL_DESTINATIONS: DestinationItem[] = [
  {
    id: 101,
    title: "Museum of Islamic Art",
    categoryBadge: "Museum & Budaya",
    locationArea: "Doha Corniche, Doha, Qatar",
    date: "23 Agustus 2026",
    isRecommended: true,
    description:
      "Mahakarya arsitektur I.M. Pei yang menyimpan koleksi seni Islam terluas dari tiga benua, menghadap panorama teluk Doha yang menakjubkan.",
    bottomTag: "Tiket Masuk",
    bottomValue: "Tersedia",
    image: "/images/destinations/museum_islamic_art.webp",
    category: "destinasi",
    mapLink: "https://maps.google.com/?q=Museum+of+Islamic+Art+Doha",
    content:
      "Museum of Islamic Art (MIA) di Doha merepresentasikan kemegahan seni Islam dari abad ke-7 hingga ke-20. Didesain oleh arsitek ternama dunia I.M. Pei, museum ini bertengger di atas semenanjung buatan di tepi teluk Corniche dengan interior kubah geometris megah.",
    detail: {
      dayaTarik:
        "Museum of Islamic Art merupakan mahakarya arsitektural dunia yang dirancang oleh I.M. Pei di atas semenanjung buatan Teluk Doha. Menyimpan koleksi manuskrip berharga, keramik, perhiasan emas, tekstil, dan artefak peradaban Islam terlengkap dari 3 benua.",
      yangBisaDilihat: [
        "Koleksi manuskrip Al-Qur'an bersejarah",
        "Atrium kubah geometris bergaya Islam",
        "Panorama teluk Corniche dan West Bay skyline",
        "Taman tepi laut MIA Park",
        "Galeri keramik dan tekstil Persia klasik",
        "Kafe premium berlatar pemandangan laut",
      ],
      caraKeSana: [
        "Dari pusat kota Doha, jamaah dapat menggunakan taksi/Karwa atau Uber menuju Museum Park.",
        "Dapat diakses dengan berjalan kaki santai dari jalur pejalan kaki Doha Corniche.",
      ],
      waktuPerjalanan: "Dari pusat Doha sekitar 10–15 menit, tergantung kondisi jalan.",
      tipsBerkunjung:
        "Sebaiknya berkunjung pada sore hari untuk menikmati keindahan matahari terbenam di MIA Park. Kenakan pakaian sopan dan tertutup.",
      quote: "Mahakarya seni Islam kelas dunia yang memadukan spiritualitas, sejarah, dan estetika arsitektur kontemporer.",
    },
  },
  {
    id: 102,
    title: "Education City Mosque",
    categoryBadge: "Religi & Arsitektur",
    locationArea: "Education City, Al Rayyan, Qatar",
    date: "23 Agustus 2026",
    isRecommended: true,
    description:
      "Masjid futuristik bertumpu pada lima pilar kaligrafi Arab yang merepresentasikan rukun Islam, dengan auditorium dan ruang ibadah berkapasitas ribuan jamaah.",
    bottomTag: "Kapasitas",
    bottomValue: "1.800 Jamaah",
    image: "/images/destinations/education_city_mosque.webp",
    category: "destinasi",
    mapLink: "https://maps.google.com/?q=Education+City+Mosque+Qatar",
    content:
      "Education City Mosque menggabungkan arsitektur Islam kontemporer dengan spiritualitas mendalam. Bangunan ini disangga oleh lima pilar besar berukir ayat-ayat Al-Qur'an dan memiliki menara kembar futuristik yang melambangkan kebersamaan dan ilmu pengetahuan.",
    detail: {
      dayaTarik:
        "Education City Mosque merupakan salah satu masjid terunik di dunia dengan lima pilar besar berukir kaligrafi ayat Al-Qur'an dan menara kembar setinggi 90 meter. Bagian mihrab dihiasi cahaya alami yang menenangkan para jamaah.",
      yangBisaDilihat: [
        "Lima pilar lambang rukun Islam berkaligrafi indah",
        "Menara kembar futuristik menjulang ke angkasa",
        "Taman Al-Qur'an (Quranic Botanic Garden)",
        "Ruang salat utama berkapasitas 1.800 jamaah",
        "Auditorium fakultas studi Islam Qatar",
        "Spot fotografi arsitektur geometris",
      ],
      caraKeSana: [
        "Dapat diakses langsung via Metro Doha Green Line menuju Education City Station.",
        "Dari penginapan atau meeting point transit, gunakan armada bus shuttle MisyKat atau taksi online.",
      ],
      waktuPerjalanan: "Dari pusat Doha sekitar 15–20 menit berkendara.",
      tipsBerkunjung:
        "Datanglah menjelang waktu salat Maghrib untuk merasakan suasana damai dan keindahan tata cahaya fasad masjid di waktu senja.",
      quote: "Masjid futuristik yang menghubungkan kedalaman ibadah dengan kemajuan ilmu pengetahuan dunia Islam.",
    },
  },
  {
    id: 103,
    title: "Education City",
    categoryBadge: "Destinasi Qatar",
    locationArea: "Education City, Doha, Qatar",
    date: "23 Agustus 2026",
    isRecommended: true,
    description:
      "Education City merupakan kawasan pendidikan terbesar dan paling terkenal di Qatar yang dikembangkan oleh Qatar Foundation dengan berbagai universitas internasional dan fasilitas modern.",
    bottomTag: "Pusat Studi",
    bottomValue: "Terbuka",
    image: "/images/destinations/education_city_detail_banner.webp",
    category: "destinasi",
    mapLink: "https://maps.google.com/?q=Education+City+Doha",
    content:
      "Education City merupakan kawasan pendidikan terbesar dan paling terkenal di Qatar yang dikembangkan oleh Qatar Foundation. Kawasan ini menjadi pusat pendidikan, penelitian, inovasi, dan budaya dengan berbagai universitas internasional serta fasilitas modern.",
    detail: {
      dayaTarik:
        "Education City merupakan kawasan pendidikan terbesar dan paling terkenal di Qatar yang dikembangkan oleh Qatar Foundation. Kawasan ini menjadi pusat pendidikan, penelitian, inovasi, dan budaya dengan berbagai universitas internasional serta fasilitas modern.",
      yangBisaDilihat: [
        "Kampus universitas internasional",
        "Bangunan arsitektur modern",
        "Education City Mosque",
        "Ruang hijau dan taman edukasi",
        "Perpustakaan dan pusat penelitian",
        "Spot foto kawasan pendidikan modern",
      ],
      caraKeSana: [
        "Dari pusat Doha, jamaah dapat menggunakan taksi/Karwa atau Uber menuju Education City.",
        "Bisa juga menggunakan Metro Doha menuju Education City Station dan melanjutkan perjalanan dengan kendaraan lokal.",
      ],
      waktuPerjalanan: "Dari pusat Doha sekitar 15–25 menit, tergantung kondisi jalan.",
      tipsBerkunjung:
        "Gunakan pakaian yang nyaman karena area cukup luas untuk berjalan kaki. Waktu terbaik berkunjung adalah pagi atau sore hari agar lebih nyaman menikmati suasana kawasan.",
      quote: "Kawasan pendidikan modern Qatar yang menggabungkan ilmu pengetahuan, teknologi, budaya, dan arsitektur masa kini.",
    },
  },
  {
    id: 104,
    title: "Sheikh Faisal Bin Qassim Al Thani Museum",
    categoryBadge: "Warisan Sejarah",
    locationArea: "Al Samriya, Doha, Qatar",
    date: "23 Agustus 2026",
    isRecommended: false,
    description:
      "Benteng batu tradisional yang memamerkan ribuan koleksi artefak Islam, mobil antik langka, manuskrip kuno, dan senjata tradisional.",
    bottomTag: "Warisan",
    bottomValue: "15.000+ Artefak",
    image: "/images/destinations/sheikh_faisal_museum.webp",
    category: "destinasi",
    mapLink: "https://maps.google.com/?q=FBQ+Museum+Qatar",
    content:
      "Museum Sheikh Faisal (FBQ Museum) adalah salah satu museum pribadi terbesar di Timur Tengah dengan lebih dari 15.000 artefak bersejarah dari masa pra-Islam hingga era modern termasuk rumah tradisional Damaskus yang dibangun kembali secara utuh.",
    detail: {
      dayaTarik:
        "Museum Sheikh Faisal menyajikan koleksi pribadi spektakuler peninggalan peradaban Arab, mulai dari mobil antik Rolls-Royce klasik, pedang dan baju zirah emas, manuskrip berharga, hingga replika rumah tradisional Suriah.",
      yangBisaDilihat: [
        "Ratusan mobil antik dan kendaraan klasik",
        "Koleksi persenjataan tradisional Ottoman & Arab",
        "Rumah tradisional Damaskus asli abad ke-18",
        "Manuskrip Al-Qur'an kuno bertinta emas",
        "Koleksi koin dinar dan dirham kuno",
        "Pusat peternakan kuda Arab Al Samriya",
      ],
      caraKeSana: [
        "Terletak di luar area pusat kota, sangat disarankan menggunakan mobil sewa, taksi Uber, atau armada tur resmi MisyKat.",
      ],
      waktuPerjalanan: "Sekitar 30–35 menit dari pusat kota Doha melalui Jalan Tol Dukhan.",
      tipsBerkunjung:
        "Luangkan waktu minimal 2 jam agar dapat mengeksplorasi seluruh sayap paviliun museum yang sangat luas.",
      quote: "Menyelami lorong waktu peradaban Islam dan khazanah sejarah bangsa Arab dalam satu benteng megah.",
    },
  },
  {
    id: 105,
    title: "Souq Waqif & Gold Souq",
    categoryBadge: "Pasar Tradisional & Belanja",
    locationArea: "Old Doha, Qatar",
    date: "23 Agustus 2026",
    isRecommended: true,
    description:
      "Pasar tradisional berusia seabad dengan lorong bebatuan khas Arab, toko rempah-rempah, cinderamata, dan kafe tepi jalan yang hidup hingga larut malam.",
    bottomTag: "Buka Setiap Hari",
    bottomValue: "Sore - Malam",
    image: "/images/destinations/souq_waqif.webp",
    category: "destinasi",
    mapLink: "https://maps.google.com/?q=Souq+Waqif+Doha",
    content:
      "Souq Waqif adalah pusat denyut tradisi Doha. Anda bisa mencicipi kuliner otentik Timur Tengah, melihat pasar burung falcon, membeli dupa oudh wangi, dan menikmati atmosfer malam ala Timur Tengah yang memikat.",
    detail: {
      dayaTarik:
        "Souq Waqif adalah pasar otentik berusia lebih dari 100 tahun dengan labirin gang berarsitektur lumpur kapur tradisional, toko rempah aromatik, penjual permadani, parfum gaharu oud, dan kandang burung elang (Falcon Souq).",
      yangBisaDilihat: [
        "Pasar rempah, saffron, dan dupa khas Arab",
        "Pasar burung elang (Falcon Souq & Hospital)",
        "Kandang kuda Arab dan unta kerajaan",
        "Deretan kafe terbuka dan kuliner Timur Tengah",
        "Pasar emas Gold Souq dengan ratusan toko perhiasan",
        "Penampilan musik dan seni jalanan tradisional",
      ],
      caraKeSana: [
        "Sangat strategis, dapat dijangkau menggunakan Metro Gold Line dan turun langsung di Souq Waqif Station.",
        "Dari bandara Hamad hanya membutuhkan waktu 15 menit menggunakan metro.",
      ],
      waktuPerjalanan: "Hanya 5–10 menit dari kawasan Corniche atau pelabuhan lama Doha.",
      tipsBerkunjung:
        "Waktu terbaik adalah setelah salat Ashar hingga malam hari saat suhu mulai sejuk dan seluruh pasar mulai ramai menyala terang.",
      quote: "Nadi tradisi dan kehangatan keramahan masyarakat Qatar dalam balutan aroma rempah dan dupa gaharu.",
    },
  },
  {
    id: 106,
    title: "Doha Corniche & Dhow Harbor",
    categoryBadge: "Wisata Bahari & Pemandangan",
    locationArea: "Corniche Promenade, Doha, Qatar",
    date: "23 Agustus 2026",
    isRecommended: true,
    description:
      "Jalur pejalan kaki tepi pantai sepanjang 7 km dengan pemandangan skyline gedung pencakar langit West Bay dan pelayaran kapal kayu tradisional Dhow.",
    bottomTag: "Sunset Dhow Cruise",
    bottomValue: "Rekomendasi",
    image: "/images/destinations/doha_corniche_dhow.webp",
    category: "destinasi",
    mapLink: "https://maps.google.com/?q=Doha+Corniche",
    content:
      "Kawasan tepian laut Doha Corniche membentang melengkung indah sepanjang teluk. Tempat favorit para jamaah transit untuk menikmati hembusan angin laut dan matahari terbenam dengan latar kemilau gedung pencakar langit Doha.",
    detail: {
      dayaTarik:
        "Doha Corniche menawarkan panorama teluk terbaik di Semenanjung Arab dengan latar belakang gedung pencakar langit West Bay yang gemerlap di satu sisi dan kapal kayu tradisional Dhow yang berlabuh di sisi lain.",
      yangBisaDilihat: [
        "Pelayaran kapal kayu tradisional Dhow Cruise",
        "Monumen Mutiara (Pearl Monument)",
        "Panorama skyline West Bay dari seberang teluk",
        "Jalur jogging dan pejalan kaki tepi pantai yang asri",
        "MIA Park dan instalasi patung monumental '7'",
        "Spot foto sunset terfavorit di Doha",
      ],
      caraKeSana: [
        "Dapat diakses dari beberapa stasiun Metro Doha (Souq Waqif, National Museum, atau West Bay).",
      ],
      waktuPerjalanan: "Sekitar 5–15 menit dari penginapan atau hotel transit di Doha.",
      tipsBerkunjung:
        "Sangat disarankan menyewa kapal Dhow saat matahari terbenam untuk menikmati keindahan lampu-lampu kota dari tengah laut teluk.",
      quote: "Perpaduan romantis antara warisan pelaut mutiara masa lalu dan gemerlap metropolis modern Qatar.",
    },
  },
  {
    id: 107,
    title: "Katara Cultural Village",
    categoryBadge: "Pusat Seni & Budaya",
    locationArea: "West Bay Lagoon, Doha, Qatar",
    date: "23 Agustus 2026",
    isRecommended: false,
    description:
      "Pusat festival kebudayaan internasional lengkap dengan amphitheater marmer bergaya Yunani-Romawi, masjid keramik biru Persia, dan pantai pribadi.",
    bottomTag: "Galeri Seni",
    bottomValue: "Kuliner Dunia",
    image: "/images/destinations/katara_cultural_village.webp",
    category: "destinasi",
    mapLink: "https://maps.google.com/?q=Katara+Cultural+Village",
    content:
      "Desa Budaya Katara adalah oasis seni dan kebudayaan Qatar. Memiliki masjid berkubah biru dengan kaligrafi indah, amphiteater terbuka spektakuler, serta deretan restoran internasional tepi laut.",
    detail: {
      dayaTarik:
        "Katara Cultural Village adalah episentrum kesenian dan festival kebudayaan Qatar yang memadukan amfiteater marmer bergaya Yunani dengan menara merpati tradisional dan masjid kubah biru bernuansa Persia.",
      yangBisaDilihat: [
        "Amphitheatre marmer terbuka tepi laut",
        "Masjid Katara (The Blue Mosque) berubin keramik indah",
        "Masjid Emas (Golden Mosque)",
        "Menara Merpati Tradisional (Pigeon Towers)",
        "Pantai Katara Beach dengan olahraga air santai",
        "Pusat perbelanjaan mewah Galeries Lafayette 21 High St",
      ],
      caraKeSana: [
        "Gunakan Metro Red Line dan turun tepat di Stasiun Al Qassar atau Stasiun Katara.",
      ],
      waktuPerjalanan: "Sekitar 15 menit dari pusat West Bay Doha.",
      tipsBerkunjung:
        "Cobalah mencicipi teh karak hangat dan roti chapati khas di kafe legendaris Chapati & Karak di jantung desa Katara.",
      quote: "Titik temu peradaban dunia tempat seni, arsitektur, dan tradisi berpadu harmonis.",
    },
  },
  {
    id: 108,
    title: "The Pearl-Qatar & Mina District",
    categoryBadge: "Kawasan Waterfront",
    locationArea: "Porto Arabia & Old Doha Port, Qatar",
    date: "23 Agustus 2026",
    isRecommended: false,
    description:
      "Pulau buatan mewah dengan kanal marina bergaya Mediterania dan bangunan pastel cantik di Mina District yang instagramable.",
    bottomTag: "Spot Foto",
    bottomValue: "Tepi Pantai",
    image: "/images/destinations/the_pearl_mina_district.webp",
    category: "destinasi",
    mapLink: "https://maps.google.com/?q=The+Pearl+Qatar",
    content:
      "The Pearl-Qatar dijuluki Arabian Riviera dengan deretan kapal pesiar mewah. Sementara Mina District di Old Doha Port menyuguhkan deretan rumah warna pastel cerah dan kafe santai ramah pejalan kaki.",
    detail: {
      dayaTarik:
        "Kawasan waterfront termewah di Qatar yang memadukan kanal air Venesia di Qanat Quartier, marina kapal pesiar Porto Arabia, dan deretan bangunan pastel cerah di Mina District (Old Doha Port).",
      yangBisaDilihat: [
        "Kanal air dan jembatan Rialto mini di Qanat Quartier",
        "Marina kapal pesiar mewah di Porto Arabia",
        "Rumah pastel warna-warni dan kafe tepi laut di Mina District",
        "Pemandangan terminal kapal pesiar megah",
        "Restoran fine dining kelas dunia",
        "Jalur sepeda dan pedestrian ramah keluarga",
      ],
      caraKeSana: [
        "Tersedia bus MetroLink M110 dari Stasiun Metro Legtaifiya menuju The Pearl-Qatar, atau taksi online.",
      ],
      waktuPerjalanan: "Sekitar 20–25 menit berkendara dari pusat kota Doha.",
      tipsBerkunjung:
        "Sangat cocok bagi jamaah yang gemar fotografi arsitektur dan ingin bersantai di kafe tepi kanal air yang tenang.",
      quote: "Sentuhan pesona Mediterania dan kemewahan modern di atas pulau reklamasi mutiara Teluk Arab.",
    },
  },
  {
    id: 109,
    title: "National Museum of Qatar (Desert Rose)",
    categoryBadge: "Museum Nasional",
    locationArea: "Museum Park St, Doha, Qatar",
    date: "23 Agustus 2026",
    isRecommended: true,
    description:
      "Bangunan spektakuler berdesain kepingan mawar gurun karya Jean Nouvel yang menceritakan metamorfosis bangsa Qatar dari masa silam hingga era modern.",
    bottomTag: "Pameran Imersif",
    bottomValue: "Interaktif",
    image: "/images/destinations/national_museum_qatar.webp",
    category: "destinasi",
    mapLink: "https://maps.google.com/?q=National+Museum+of+Qatar",
    content:
      "National Museum of Qatar dirancang menyerupai formasi kristal mineral mawar gurun. Menghadirkan galeri digital interaktif imersif yang memukau tentang sejarah penyelaman mutiara, minyak bumi, hingga Qatar modern.",
    detail: {
      dayaTarik:
        "Didesain oleh arsitek penerima Pritzker Prize Jean Nouvel, museum ini menyerupai formasi kristal mawar gurun yang saling bertaut. Membawa pengunjung dalam perjalanan imersif 11 galeri interaktif melintasi sejarah Qatar.",
      yangBisaDilihat: [
        "Arsitektur spektakuler cakram kelopak mawar gurun",
        "Istana asli Sheikh Abdullah bin Jassim Al Thani",
        "Karpet mutiara Baroda bertahtakan 1,5 juta butir mutiara",
        "Proyeksi video sinematik dinding melengkung raksasa",
        "Koleksi fosil dan ekosistem satwa laut Teluk Arab",
        "Taman botani tanaman asli padang pasir Qatar",
      ],
      caraKeSana: [
        "Dapat diakses langsung via Metro Gold Line dengan turun di National Museum Station.",
      ],
      waktuPerjalanan: "Hanya 10 menit dari Bandara Internasional Hamad (HIA).",
      tipsBerkunjung:
        "Sediakan waktu minimal 2–3 jam untuk menyusuri galeri sepanjang 1,5 kilometer yang kaya akan teknologi visual terkini.",
      quote: "Kisah metamorfosis luar biasa sebuah bangsa yang diabadikan dalam kemegahan mawar gurun kristal.",
    },
  },
];

export const OFFICIAL_ARTICLES: ArticleItem[] = [
  {
    id: 201,
    categoryBadge: "Regulasi Visa",
    readTime: "5 Menit Baca",
    date: "14 Oktober 2026",
    topic: "Regulasi KSA & Qatar",
    title: "Aturan Masa Stay & Re-Entry Visa Umrah 2026: Hal yang Wajib Diketahui Jamaah",
    summary:
      "Panduan lengkap perhitungan masa berlaku visa 90 hari, waktu ideal pelaporan re-aktivasi ke Qatar, dan tata cara verifikasi dokumen di perbatasan Abu Samra.",
    authorInitials: "TK",
    authorName: "Tim Kepatuhan MisyKat",
    authorRole: "Konsultan Legal Transit",
    category: "edukasi",
  },
  {
    id: 202,
    categoryBadge: "Layanan Armada",
    readTime: "4 Menit Baca",
    date: "10 Oktober 2026",
    topic: "Layanan Armada",
    title: "Fasilitas Armada Bus Eksekutif MisyKat: Charger, Reclining Seat, & Snack Khusus",
    summary:
      "Mengenal spesifikasi armada Mercedes-Benz Schultz dan kenyamanan ekstra yang disediakan selama perjalanan 14 jam dari Mekkah ke Doha.",
    authorInitials: "OT",
    authorName: "Operasional Transportasi",
    authorRole: "Divisi Logistik Darat",
    category: "fasilitas",
  },
  {
    id: 203,
    categoryBadge: "Tips Perjalanan",
    readTime: "6 Menit Baca",
    date: "08 Oktober 2026",
    topic: "Tips Perjalanan",
    title: "Checklist Perlengkapan Singgah di Doha: Dari Basecamp Hingga Terminal Penerbangan",
    summary:
      "Daftar bawaan esensial, sim card lokal, penukaran mata uang QAR, dan koordinasi dengan tour leader MisyKat di meeting point.",
    authorInitials: "DP",
    authorName: "Divisi Pelayanan Jamaah",
    authorRole: "Basecamp MisyKat Doha",
    category: "panduan",
  },
];
