import type { PortfolioData } from '../types/portfolio';

export const DEFAULT_PROFILE_PHOTO =
  '/src/assets/images/default_profile_avatar_1798380524298.jpg';

export const DEFAULT_ADMIN_PIN = '123456';

export const DEFAULT_PORTFOLIO_DATA: PortfolioData = {
  profile: {
    name: 'Muhammad Ihya Ulumuddin, M.Pd',
    description:
      'Pendidik dan pengembang aplikasi web sederhana untuk kebutuhan ibadah harian, pencatatan keuangan keluarga, serta efisiensi tata kelola sekolah.',
    photoUrl: DEFAULT_PROFILE_PHOTO,
  },
  apps: [
    {
      id: 'amal-harian-muslim',
      title: 'Amal Harian Muslim',
      description:
        'Catatan ibadah harian yang ringkas dan mudah digunakan untuk membantu menjaga konsistensi amal yaumi setiap hari langsung dari peramban.',
      demoUrl: 'https://ihyacs50x.github.io/amalyaumi-app/',
    },
    {
      id: 'buku-kas-usaha-keluarga',
      title: 'Buku Kas Usaha & Keluarga',
      description:
        'Aplikasi pencatatan pemasukan dan pengeluaran praktis untuk memantau arus kas usaha kecil maupun anggaran rumah tangga secara rapi.',
      demoUrl: 'https://ihyacs50x.github.io/Buku-Kas-SImple/',
    },
    {
      id: 'piket-scan-wajah-smkn1',
      title: 'Piket Scan Wajah SMKN 1 Murung Pudak',
      description:
        'Alat bantu pencatatan ketertiban dan piket harian berbasis pemindaian wajah untuk mendukung kedisiplinan siswa di SMKN 1 Murung Pudak.',
      demoUrl: 'https://ihyacs50x.github.io/lateface/',
    },
  ],
  articles: [
    {
      id: 'membangun-alat-sederhana-dari-kebutuhan-nyata',
      title: 'Membangun Alat Digital Sederhana dari Kebutuhan Nyata',
      date: '2026-12-10',
      content: `Banyak aplikasi yang berguna justru lahir bukan dari proyek besar, melainkan dari persoalan kecil yang kita hadapi setiap hari di kelas, di rumah, atau di lingkungan sekitar.

Ketika merancang sebuah aplikasi web sederhana, fokus utama saya selalu pada satu hal: apakah alat ini benar-benar meringankan pekerjaan penggunanya? Antarmuka yang tenang, ukuran halaman yang ringan, dan alur pakai yang mudah dipahami lewat ponsel sering kali jauh lebih berharga dibanding deretan fitur rumit yang jarang disentuh.

Pendekatan bertahap ini juga memudahkan siapa pun untuk terus belajar. Kita bisa mulai dari versi paling sederhana yang langsung bisa dipakai, menerima masukan dari pengguna sekitar, lalu merapikannya sedikit demi sedikit seiring waktu.`,
    },
    {
      id: 'literasi-digital-dan-kebiasaan-mencatat',
      title: 'Literasi Digital Dimulai dari Kebiasaan Mencatat yang Rapi',
      date: '2026-11-24',
      content: `Teknologi digital di dunia pendidikan tidak selalu berarti perangkat mahal atau sistem yang rumit. Sering kali, perubahan paling terasa datang ketika siswa dan guru terbiasa mendokumentasikan proses secara teratur dan jujur.

Baik itu catatan ibadah harian, pembukuan keuangan sederhana, maupun rekap piket sekolah, kebiasaan mencatat membantu kita melihat pola, mengevaluasi kemajuan, dan mengambil keputusan dengan lebih tenang.

Selama data tetap mudah diakses dan mudah dicadangkan oleh pemiliknya sendiri, alat digital yang sederhana dapat menjadi teman belajar yang tahan lama.`,
    },
  ],
  adminPin: DEFAULT_ADMIN_PIN,
};
