"use strict";

const questions = [
  {
    prompt: "Mengapa gusi ibu hamil bisa lebih mudah bengkak atau berdarah?",
    options: ["Gigi berhenti membentuk email selama hamil.", "Perubahan hormon dapat membuat gusi lebih peka terhadap plak.", "Semua ibu hamil pasti kekurangan kalsium.", "Air liur berhenti melindungi mulut saat hamil."],
    answer: 1,
  },
  {
    prompt: "Seberapa sering Ibu sebaiknya menyikat gigi?",
    options: ["Dua kali sehari.", "Sekali sehari.", "Hanya setelah makan makanan manis.", "Hanya saat gigi terasa kotor."],
    answer: 0,
  },
  {
    prompt: "Pasta gigi apa yang membantu mencegah gigi berlubang?",
    options: ["Pasta gigi yang tidak berbusa.", "Pasta gigi dengan rasa paling kuat.", "Pasta gigi dengan fluorida.", "Pasta gigi tanpa fluorida."],
    answer: 2,
  },
  {
    prompt: "Berapa lama waktu yang dianjurkan untuk menyikat gigi?",
    options: ["Sekitar 15 detik.", "Sekitar 30 detik.", "Sekitar 1 menit.", "Sekitar 2 menit."],
    answer: 3,
  },
  {
    prompt: "Apa yang bisa Ibu gunakan untuk membersihkan sela gigi?",
    options: ["Sikat berbulu keras.", "Benang gigi atau sikat interdental yang sesuai.", "Permen bebas gula sebagai pengganti.", "Air putih saja."],
    answer: 1,
  },
  {
    prompt: "Apa yang sebaiknya dilakukan segera setelah muntah?",
    options: ["Berkumur dengan air terlebih dahulu.", "Langsung menyikat gigi dengan kuat.", "Minum minuman manis untuk menghilangkan rasa asam.", "Langsung menggosok permukaan gigi dengan kain kering."],
    answer: 0,
  },
  {
    prompt: "Kebiasaan mana yang membantu mengurangi risiko gigi berlubang?",
    options: ["Menyeruput minuman manis sepanjang hari.", "Menambah frekuensi camilan manis.", "Membatasi frekuensi makanan dan minuman manis.", "Mengganti air putih dengan minuman bersoda."],
    answer: 2,
  },
  {
    prompt: "Apa yang sebaiknya dilakukan jika gusi sering berdarah atau gigi terasa nyeri?",
    options: ["Berhenti menyikat gigi.", "Tunggu sampai setelah persalinan.", "Obati sendiri tanpa pemeriksaan.", "Periksa ke dokter gigi dan beri tahu bahwa Ibu sedang hamil."],
    answer: 3,
  },
  {
    prompt: "Bagaimana cara menyikat gigi yang dianjurkan untuk menjaga gusi?",
    options: ["Sikat pelan dengan bulu lembut dan bersihkan seluruh permukaan gigi.", "Sikat dengan tekanan kuat agar gusi terbiasa.", "Bersihkan permukaan depan gigi saja.", "Gunakan sikat berbulu keras pada gusi yang bengkak."],
    answer: 0,
  },
  {
    prompt: "Manakah pernyataan yang tepat tentang pemeriksaan gigi saat hamil?",
    options: ["Pemeriksaan gigi rutin harus selalu ditunda sampai setelah melahirkan.", "Pemeriksaan gigi dapat dilakukan selama kehamilan dan dokter gigi dapat menyesuaikan perawatan yang diperlukan.", "Ibu hanya boleh memeriksakan gigi bila wajah sudah bengkak.", "Dokter gigi tidak perlu mengetahui usia kehamilan Ibu."],
    answer: 1,
  },
];

const topics = [
  {
    id: "perubahan", title: "Perubahan mulut dan keluhan saat hamil", icon: "heart", tone: "rose",
    points: [
      "Perubahan hormon dapat membuat gusi lebih peka terhadap plak. Gusi bisa terlihat merah, bengkak, atau lebih mudah berdarah.",
      "Mual dan muntah membuat rongga mulut lebih asam. Perubahan pola makan dan penumpukan plak juga dapat meningkatkan risiko gangguan gigi dan mulut.",
      "Karies adalah kerusakan yang dapat menyebabkan gigi berlubang. Gingivitis adalah radang gusi. Radang yang berkembang menjadi periodontitis dapat merusak jaringan penyangga gigi.",
    ],
  },
  {
    id: "perawatan", title: "Cara menyikat dan membersihkan sela gigi", icon: "dental", tone: "sage",
    image: "assets/cara-menyikat-gigi.webp",
    points: [
      "Sikat gigi dua kali sehari, pagi setelah sarapan dan malam sebelum tidur. Gunakan pasta gigi berfluorida, sikat berbulu lembut, dan tekanan ringan.",
      "Bersihkan bagian luar, bagian dalam, dan permukaan kunyah. Bersihkan sela gigi sekali sehari dengan benang gigi atau sikat interdental yang sesuai.",
    ],
  },
  {
    id: "mual", title: "Saat mual dan memilih camilan", icon: "apple", tone: "gold",
    points: [
      "Asam dari muntah dapat melunakkan permukaan gigi sementara. Berkumurlah dengan air, lalu tunggu sekitar satu jam sebelum menyikat gigi.",
      "Pilih makanan bergizi seimbang, biasakan minum air putih, dan batasi frekuensi camilan serta minuman manis.",
    ],
  },
  {
    id: "pemeriksaan", title: "Kapan perlu ke dokter gigi?", icon: "stethoscope", tone: "sage",
    points: [
      "Pemeriksaan gigi bisa dilakukan selama hamil. Beri tahu dokter gigi tentang kehamilan agar rencana perawatan bisa disesuaikan.",
      "Periksakan diri bila gigi terasa nyeri atau gusi sering berdarah. Jika wajah membengkak atau ada demam, segera hubungi fasilitas kesehatan.",
    ],
  },
];

const videoTranscript = [
  "Sikat gigi dua kali sehari selama sekitar dua menit. Gunakan sikat berbulu lembut dan pasta gigi berfluorida.",
  "Bersihkan bagian luar, bagian dalam, dan permukaan kunyah. Gunakan tekanan ringan di dekat gusi.",
  "Bersihkan sela gigi sekali sehari dengan benang gigi atau sikat interdental yang sesuai.",
  "Setelah muntah, berkumur dengan air. Tunggu sekitar satu jam sebelum menyikat gigi.",
  "Beri tahu dokter gigi bahwa Ibu sedang hamil. Periksa bila gusi sering berdarah atau gigi terasa nyeri.",
];
