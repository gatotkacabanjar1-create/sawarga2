export interface PresentationPoint {
  index?: string;
  title: string;
  description: string;
  meta?: string;
}

export interface PresentationFlowStep {
  step: string;
  actor: string;
  title: string;
  detail: string;
}

export interface PresentationSlide {
  id: string;
  number: string;
  section: string;
  title: string;
  subtitle: string;
  layout:
    | 'cover'
    | 'grid4'
    | 'pillars'
    | 'roles'
    | 'features_split'
    | 'analytics'
    | 'workflow'
    | 'sari'
    | 'onboarding'
    | 'closing';
  kpis?: Array<{ value: string; label: string; note: string }>;
  points?: PresentationPoint[];
  flowSteps?: PresentationFlowStep[];
  highlights?: string[];
  speakerNotes: string;
}

export const PRESENTATION_SLIDES: PresentationSlide[] = [
  {
    id: 'cover',
    number: '01',
    section: 'Pengenalan Inovasi',
    title: 'SAWARGA SEJAHTERA',
    subtitle:
      'Sarana Akses Warga Menuju Sejahtera — Portal digital yang ramah untuk semua usia, membantu Kelurahan Mekarsari, 25 Ketua RW, dan 99 Ketua RT memastikan bantuan sosial lebih tepat sasaran dan bebas hitung ganda.',
    layout: 'cover',
    kpis: [
      { value: '25 RW', label: 'Wilayah Rukun Warga', note: 'RW 01 sampai RW 25' },
      { value: '99 RT', label: 'Wilayah Rukun Tetangga', note: 'Terpetakan rapi per kode RT' },
      { value: '14+ Program', label: 'Cakupan Bansos 2024–2027', note: 'Pusat, Kota & Rekomendasi' },
      { value: '125 Akun', label: 'Akses Aman Per Wilayah', note: 'Admin, Ketua RW & Ketua RT' },
    ],
    speakerNotes:
      'Selamat datang Bapak/Ibu Lurah, Perangkat Kelurahan, Ketua RW, Ketua RT, dan hadirin sekalian. Hari ini kita memperkenalkan inovasi pelayanan data sosial Kelurahan Mekarsari yaitu SAWARGA SEJAHTERA. Portal ini dirancang sederhana dan ramah bahkan bagi pengurus yang berusia 50 tahun ke atas, agar bantuan sosial semakin tepat sasaran, bebas hitung ganda, dan melibatkan peran aktif dari tingkat RT serta RW.',
  },
  {
    id: 'latar-belakang',
    number: '02',
    section: 'Tantangan di Lapangan',
    title: 'Mengapa Kita Butuh SAWARGA SEJAHTERA?',
    subtitle:
      'Empat persoalan nyata di tingkat kelurahan, RW, dan RT yang selama ini menyulitkan pemetaan bantuan sosial.',
    layout: 'grid4',
    points: [
      {
        index: '01',
        title: 'Rawan Hitung Ganda Penerima',
        description:
          'Satu warga bisa menerima beberapa program sekaligus (PBI-JK, PKH, Sembako, Rastra, APBD, DBHCHT). Jika dijumlah manual, angka penerima terlihat berlipat dari jumlah jiwa sebenarnya.',
        meta: 'Dampak: Angka cakupan tidak mencerminkan warga unik',
      },
      {
        index: '02',
        title: 'Alamat Anomali & Desil Kosong',
        description:
          'Masih ada data warga dengan keterangan RW 00, RT kosong, atau di luar RW 01–25, serta warga yang belum memiliki Desil (#N/A) sehingga sulit diprioritaskan.',
        meta: 'Dampak: Warga yang benar-benar butuh rawan terlewat',
      },
      {
        index: '03',
        title: 'Privasi Data & Perubahan Tak Terkontrol',
        description:
          'Membagikan file Excel mentah berisiko membuka NIK dan Nomor KK warga wilayah lain, serta rawan mengubah data induk tanpa persetujuan resmi kelurahan.',
        meta: 'Dampak: Kerahasiaan data dan arsip kelurahan rentan',
      },
      {
        index: '04',
        title: 'Aduan Warga Belum Tercatat Rapi',
        description:
          'Pertanyaan dan keluhan warga soal DTSEN, Desil, atau bantuan sering disampaikan secara lisan tanpa nomor tiket maupun riwayat tindak lanjut yang jelas.',
        meta: 'Dampak: Koordinasi RT, RW, dan Kelurahan sulit dilacak',
      },
    ],
    speakerNotes:
      'Sebelum ada SAWARGA SEJAHTERA, operator dan pengurus wilayah menghadapi 4 kendala ini: data antar program sering terhitung ganda, ada data anomali RW/RT kosong atau belum ada Desil, pembagian file Excel berisiko membuka NIK warga wilayah lain, serta pengaduan warga belum tercatat dengan nomor tiket resmi.',
  },
  {
    id: 'konsep-inovasi',
    number: '03',
    section: '4 Pilar Inovasi',
    title: '4 Pilar Solusi Terpadu',
    subtitle:
      'Dibangun mengikuti cara kerja sehari-hari di Kelurahan Mekarsari: rapi datanya, aman aksesnya, dan ramah tampilannya.',
    layout: 'pillars',
    points: [
      {
        index: '01',
        title: 'Satu Pintu Sesuai Wilayah Masing-Masing',
        description:
          'Ketua RT hanya melihat warganya di RT tersebut, Ketua RW memantau seluruh RT di RW-nya, dan Admin Kelurahan mengoordinasikan RW 01–25.',
      },
      {
        index: '02',
        title: 'Hitungan Penerima Unik Bebas Ganda',
        description:
          'Sistem otomatis mengurai irisan antar program per tahun (2024, 2025, 2026, Rekomendasi 2027, hingga lintas tahun) dalam satu klik.',
      },
      {
        index: '03',
        title: 'Perbaikan Data Resmi & Terkendali',
        description:
          'Usulan perbaikan dari RT/RW mendapat Nomor Register, ditandai warna oranye-kuning di akun Admin, dan baru mengubah data utama setelah disetujui.',
      },
      {
        index: '04',
        title: 'Tampilan Ramah Usia 50+ & Asisten SARI',
        description:
          'Tombol menu besar, pilihan huruf ekstra jelas, 8 tema warna (tegas & soft), pilihan mode tampilan, serta Asisten SARI.',
      },
    ],
    speakerNotes:
      'Inovasi ini berdiri di atas 4 pilar sederhana: pembatasan wilayah otomatis agar aman, perhitungan irisan bansos bebas hitung ganda, mekanisme usulan perubahan data dengan Nomor Register dan persetujuan Admin, serta tampilan ramah usia 50+ lengkap dengan pendamping Asisten SARI.',
  },
  {
    id: 'ekosistem-peran',
    number: '04',
    section: '125 Akun Wilayah',
    title: 'Pembagian Peran & Keamanan Berlapis',
    subtitle:
      'Setiap tingkat memiliki kewenangan sesuai tugas lapangan, disertai perlindungan data warga dan Pakta Integritas penggunaan awal.',
    layout: 'roles',
    points: [
      {
        index: 'ADMIN',
        title: 'Admin / Operator Kelurahan',
        description:
          'Akses penuh RW 01–25, meninjau & menyetujui ajuan perubahan RT/RW, mengelola 124 akun wilayah, unggah CSV, unduh paket per RW (.ZIP), presentasi, dan memantau Pakta Integritas awal.',
        meta: 'Kode Akses: ADMIN Kelurahan',
      },
      {
        index: 'RW',
        title: '25 Ketua RW (RW01 – RW25)',
        description:
          'Memantau warga dan grafik perbandingan antar RT di wilayah RW-nya, mengajukan perbaikan data ke Admin, serta mengunduh rekap tingkat RW dan paket per RT.',
        meta: 'Kode Akses: RW01 s.d. RW25',
      },
      {
        index: 'RT',
        title: '99 Ketua RT (RW01-RT01 – RW25-RT04)',
        description:
          'Mencari dan memverifikasi warga di RT-nya lewat tampilan kartu di HP, menyaring Desil 1–2 / Belum Ada Desil, mengajukan koreksi, dan mencatat aduan warga.',
        meta: 'Kode Akses: Format RWxx-RTyy',
      },
    ],
    highlights: [
      'Halaman masuk tidak menampilkan daftar akun atau tombol pintas Admin demi kerahasiaan data.',
      'NIK dan Nomor KK otomatis disamarkan di daftar utama; tombol Lihat/Tutup PIN memudahkan saat masuk.',
      'Setiap pengguna dapat mengganti PIN mandiri kapan saja melalui menu Ubah PIN di pojok kanan atas.',
      'Setiap akun wajib menyetujui Pakta Integritas satu kali saat pertama kali masuk sebagai komitmen keamanan & pengelolaan data.',
    ],
    speakerNotes:
      'Pembagian peran dibuat jelas seperti struktur kelurahan kita: Admin Kelurahan sebagai pengendali mutu, 25 Ketua RW mengoordinasikan antar RT, dan 99 Ketua RT memverifikasi warga. Saat pertama kali masuk, setiap pengguna wajib menyetujui Pakta Integritas satu kali sebagai bentuk pertanggungjawaban keamanan dan pengelolaan data.',
  },
  {
    id: 'fitur-data-penduduk',
    number: '05',
    section: 'Ramah Usia 50+ & Tema',
    title: 'Nyaman di Mata dan Terbaca Jelas di HP maupun Laptop',
    subtitle:
      'Menu Beranda tombol besar, huruf yang dapat diperbesar, pilihan mode tampilan (Ramah / Standar / Padat), serta 8 contoh warna tegas & soft.',
    layout: 'features_split',
    points: [
      {
        index: '01',
        title: 'Beranda Tombol Besar untuk RT & RW',
        description:
          'Saat baru masuk, Ketua RT/RW disambut menu sederhana berisi 4 tombol besar yang jelas fungsinya tanpa istilah teknis yang rumit.',
      },
      {
        index: '02',
        title: 'Atur Ukuran Huruf & Mode Tampilan',
        description:
          'Pilih ukuran huruf (Normal / Besar / Besar+) serta mode Tampilan (Ramah kartu besar, Standar, atau Padat) sesuai kenyamanan pengguna.',
      },
      {
        index: '03',
        title: 'Kartu Warga di HP & Filter Sekali Sentuh',
        description:
          'Pada mode Ramah dan layar ponsel, daftar warga tampil sebagai kartu rapi (bukan tabel kecil yang harus digeser).',
      },
      {
        index: '04',
        title: '8 Pilihan Warna Tegas & Soft',
        description:
          'Tombol Warna menampilkan contoh visual untuk 4 pilihan Tegas dan 4 pilihan Soft.',
      },
    ],
    highlights: [
      'Tombol Lihat / Tutup PIN di halaman masuk dan Ubah PIN mencegah salah ketik sandi.',
      '4 Warna Tegas: Biru Tegas, Hijau Tegas, Madu Tegas, Putih 50+ · 4 Warna Soft: Biru Soft, Sage Soft, Pasir Soft, Ungu Soft.',
    ],
    speakerNotes:
      'Kami mendengar masukan bahwa banyak Ketua RT dan RW berusia 50 tahun ke atas dan tidak terbiasa dengan aplikasi rumit. Karena itu halaman RT/RW dibuka dengan Beranda tombol besar, huruf otomatis Besar, mode tampilan bisa dipilih (Ramah, Standar, atau Padat), serta 8 pilihan warna layar tegas dan soft.',
  },
  {
    id: 'fitur-grafik-irisan-unduh',
    number: '06',
    section: 'Grafik & Analisis Irisan',
    title: 'Grafik Hidup, Hitung Unik Bebas Ganda & Paket ZIP',
    subtitle:
      'Klik batang grafik untuk langsung melihat nama warganya dan menguraikan penerima ganda antar program.',
    layout: 'analytics',
    points: [
      {
        index: '01',
        title: 'Grafik Interaktif Langsung ke Data Warga',
        description:
          'Lihat perbandingan antar RW (Admin), antar RT (Ketua RW), atau profil Desil RT. Mengklik batang grafik otomatis membuka daftar nama warga yang dimaksud.',
        meta: '3 Mode: Total vs Aktif · Per Program · Desil 1–2 vs Rekomendasi 2027',
      },
      {
        index: '02',
        title: 'Analisis Irisan Tanpa Hitung Ganda',
        description:
          'Satu tombol menampilkan jumlah Penerima Unik, KK Unik, Total Kepesertaan Kotor, serta rincian kombinasi bantuan agar tidak terjadi klaim ganda.',
        meta: 'Tersedia untuk 2024, 2025, 2026, Rekomendasi 2027 & Lintas Tahun',
      },
      {
        index: '03',
        title: 'Unduhan Terfilter & Paket Per RW (.ZIP)',
        description:
          'Admin dapat menyaring data sesuai kebutuhan dan mengunduh 1 file .ZIP yang sudah tersusun rapi berisi folder tiap RW dan file CSV masing-masing RT.',
        meta: 'Mendukung Rekap Bansos maupun Data Penduduk per RT',
      },
    ],
    speakerNotes:
      'Saat rapat koordinasi, pimpinan tidak perlu lagi menebak angka. Pada grafik batang di layar ini, setiap batang bisa diklik untuk langsung membuka daftar warganya. Diagram irisan di sebelahnya menjelaskan mengapa kita memisahkan Total Kepesertaan Kotor dengan Penerima Unik agar laporan kelurahan akurat.',
  },
  {
    id: 'fitur-alur-perubahan',
    number: '07',
    section: 'Alur & Penanda Box',
    title: 'Ajuan Perubahan Resmi & Box Oranye-Kuning di Admin',
    subtitle:
      'Setiap usulan perbaikan dari Ketua RT/RW mendapat Nomor Register, lalu kolom yang berubah langsung menyala oranye-kuning di layar Admin.',
    layout: 'workflow',
    flowSteps: [
      {
        step: 'Langkah 01',
        actor: 'Ketua RT / RW',
        title: 'Usulkan Koreksi & Alasan',
        detail:
          'Buka detail warga, ubah kolom sesuai kondisi KK/lapangan, tulis alasan singkat, lalu tekan Ajukan Perubahan ke Admin.',
      },
      {
        step: 'Langkah 02',
        actor: 'Sistem Portal',
        title: 'Terbit Nomor Register',
        detail:
          'Sistem menerbitkan nomor resmi (contoh: REG-CHG-202612-0012) dan menyimpannya ke Histori Ajuan Perubahan.',
      },
      {
        step: 'Langkah 03',
        actor: 'Layar Admin',
        title: 'Box Ditandai Oranye-Kuning',
        detail:
          'Kotak kolom yang diminta berubah otomatis menyala oranye-kuning menampilkan nilai lama dan usulan baru secara berdampingan.',
      },
      {
        step: 'Langkah 04',
        actor: 'Admin Kelurahan',
        title: 'Setujui atau Tolak Jelas',
        detail:
          'Admin memeriksa bukti, lalu menekan Setujui & Terapkan atau Tolak disertai catatan agar RT/RW langsung mengetahui hasilnya.',
      },
    ],
    speakerNotes:
      'Inilah pengaman mutu data andalan kita. Usulan dari RT/RW tidak langsung menimpa data induk, melainkan masuk ke histori dengan Nomor Register. Di layar Admin Kelurahan, kotak kolom yang diminta berubah langsung ditandai warna oranye-kuning seperti contoh di bawah sehingga Admin tidak mungkin salah memeriksa kolom.',
  },
  {
    id: 'fitur-asisten-sari',
    number: '08',
    section: 'Asisten SARI',
    title: 'Teman Tanya Jawab & Pencatat Aduan Warga',
    subtitle:
      'Membantu Ketua RT dan RW menjawab pertanyaan warga seputar bansos dengan bahasa santun, sekaligus membuat nomor tiket pengaduan otomatis.',
    layout: 'sari',
    points: [
      {
        index: '01',
        title: 'Mengenal Kondisi Wilayah Setempat',
        description:
          'Asisten SARI memahami konteks RW/RT pengguna, aturan DTSEN, prioritas Desil 1–4, dan jenis bantuan sosial di Kelurahan Mekarsari.',
      },
      {
        index: '02',
        title: 'Langsung Tertaut ke Data Warga',
        description:
          'Dari Detail Warga, cukup tekan satu tombol untuk membawa data usia, Desil, dan status bantuan warga ke halaman aduan tanpa mengetik ulang.',
      },
      {
        index: '03',
        title: 'Tiket Resmi & Langkah Tindak Lanjut',
        description:
          'Menghasilkan Nomor Tiket (SWG-2026-XXXX), tingkat prioritas, tanggapan yang ramah untuk disampaikan ke warga, dan 3–4 langkah praktis.',
      },
    ],
    highlights: [
      'Menjadikan komunikasi RT/RW ke warga lebih tenang, seragam, dan berdasarkan aturan resmi.',
      'Semua tiket tersimpan rapi dan dapat dipantau tindak lanjutnya oleh Ketua RW maupun Admin Kelurahan.',
    ],
    speakerNotes:
      'Bapak/Ibu pengurus sering bingung menjawab pertanyaan warga seperti mengapa bantuan belum cair atau cara mengusulkan lansia tanpa Desil. Asisten SARI hadir seperti staf pendamping yang siap membantu merangkai jawaban ramah sekaligus mencetak nomor tiket pengaduan resmi.',
  },
  {
    id: 'panduan-sosialisasi',
    number: '09',
    section: 'Panduan Hari Pertama',
    title: '4 Langkah Mudah Memulai Setelah Sosialisasi',
    subtitle:
      'Panduan ringkas yang bisa langsung dicoba bersama hari ini oleh seluruh Ketua RT dan Ketua RW.',
    layout: 'onboarding',
    points: [
      {
        index: '01',
        title: 'Masuk dengan Kode Wilayah & PIN',
        description:
          'Ketik kode RW (mis. RW05) atau RT (mis. RW05-RT02) dan PIN resmi dari Kelurahan. Saat pertama kali masuk, setujui Pakta Integritas penggunaan awal.',
        meta: 'Klik Ganti Warna atau Ukuran Huruf bila tampilan terasa kurang nyaman',
      },
      {
        index: '02',
        title: 'Ganti ke PIN Pribadi yang Mudah Diingat',
        description:
          'Tekan menu Ubah PIN di pojok kanan atas untuk mengganti PIN standar demi keamanan data warga di wilayah masing-masing.',
        meta: 'PIN baru langsung aktif untuk kunjungan berikutnya',
      },
      {
        index: '03',
        title: 'Cek Data Warga Prioritas & Anomali',
        description:
          'Dari Beranda tombol besar, pilih menu untuk menyaring warga dengan alamat belum lengkap (anomali), Desil 1–2, atau belum memiliki Desil.',
        meta: 'Cocokkan dengan Kartu Keluarga dan kondisi rumah tangga terbaru',
      },
      {
        index: '04',
        title: 'Ajukan Perbaikan & Pantau Nomor Register',
        description:
          'Jika ada data yang keliru, tekan Detail & Perbaiki, tulis alasan singkat, lalu pantau status persetujuan Admin melalui daftar Histori Ajuan.',
        meta: 'Tanyakan kasus warga tertentu langsung ke Asisten SARI',
      },
    ],
    speakerNotes:
      'Setelah acara pemaparan ini, kita langsung praktik bersama 4 langkah sederhana: masuk memakai kode wilayah masing-masing, ubah PIN pribadi, coba cek warga anomali atau belum ada Desil, lalu praktik mengajukan perbaikan data pertama. Bila ada kesulitan, tim Operator Kelurahan siap mendampingi.',
  },
  {
    id: 'penutup-dampak',
    number: '10',
    section: 'Target Dampak & Penutup',
    title: 'Bersama Mewujudkan Mekarsari Sejahtera Berbasis Data Akurat',
    subtitle:
      'Sinergi Pemerintah Kelurahan, 25 Ketua RW, dan 99 Ketua RT untuk penyaluran bantuan sosial yang adil, transparan, dan terukur.',
    layout: 'closing',
    kpis: [
      { value: 'Tepat Sasaran', label: 'Prioritas Desil 1–2 & Rentan', note: 'Lansia & disabilitas terpantau' },
      { value: 'Nol Ganda', label: 'Perhitungan Penerima Unik', note: 'Irisan program terurai jelas' },
      { value: 'Terlacak', label: 'Register & Pakta Awal', note: 'Persetujuan 1x saat login pertama' },
      { value: 'Ramah 50+', label: 'Nyaman Semua Usia', note: 'Mode Ramah & 8 tema warna' },
    ],
    highlights: [
      'Pendampingan praktik masuk, persetujuan Pakta Integritas awal, dan penggantian PIN bagi 25 Ketua RW & 99 Ketua RT.',
      'Monitoring status persetujuan Pakta Integritas penggunaan awal di menu Akun RT/RW.',
      'Pemutakhiran bertahap data anomali wilayah dan warga belum memiliki Desil.',
    ],
    speakerNotes:
      'Demikian pengenalan inovasi SAWARGA SEJAHTERA Kelurahan Mekarsari, Kota Banjar. Dengan gotong royong Pemerintah Kelurahan, 25 Ketua RW, dan 99 Ketua RT, data kita akan semakin bersih, tepat sasaran, dan benar-benar dirasakan manfaatnya oleh warga yang membutuhkan. Terima kasih atas perhatian Bapak/Ibu sekalian, mari kita lanjutkan dengan sesi tanya jawab dan praktik bersama.',
  },
];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCustomVisualHtml(layout: PresentationSlide['layout']): string {
  if (layout === 'roles') {
    return `<div class="pyramid-wrap">
      <div class="pyr-tier pyr-top"><strong>ADMIN KELURAHAN</strong><span>1 Akun · Kendali penuh RW 01–25, persetujuan ubah data &amp; pantau Pakta Awal</span></div>
      <div class="pyr-tier pyr-mid"><strong>25 KETUA RW</strong><span>RW01 – RW25 · Pantau antar RT, grafik RW &amp; usulan perbaikan</span></div>
      <div class="pyr-tier pyr-bot"><strong>99 KETUA RT</strong><span>RW01-RT01 – RW25-RT04 · Ujung tombak verifikasi warga di lapangan</span></div>
    </div>`;
  }

  if (layout === 'features_split') {
    return `<div class="mockup-box">
      <div class="mockup-head">Contoh Tampilan Beranda Ketua RT / RW (Ramah Usia 50+)</div>
      <div class="mini-home-grid">
        <div class="mini-btn"><span class="mini-dot" style="background:#144A82"></span><strong>Cari Data Warga</strong><small>Nama, NIK, atau alamat</small></div>
        <div class="mini-btn"><span class="mini-dot" style="background:#146238"></span><strong>Cek Bantuan &amp; Grafik</strong><small>Lihat ringkasan wilayah</small></div>
        <div class="mini-btn"><span class="mini-dot" style="background:#B45309"></span><strong>Ajukan Ubah Data</strong><small>Koreksi ke Admin</small></div>
        <div class="mini-btn"><span class="mini-dot" style="background:#0F5B69"></span><strong>Tanya Asisten SARI</strong><small>Bantuan &amp; aduan warga</small></div>
      </div>
      <div class="swatch-head">8 Pilihan Warna (4 Tegas &amp; 4 Soft)</div>
      <div class="swatch-grid" style="grid-template-columns:repeat(4,1fr)">
        <div class="sw-item"><span class="sw-chip" style="background:#0B3F7A;border-color:#D6E7FA"></span>Biru Tegas</div>
        <div class="sw-item"><span class="sw-chip" style="background:#0B4F2B;border-color:#D2ECDD"></span>Hijau Tegas</div>
        <div class="sw-item"><span class="sw-chip" style="background:#6E330B;border-color:#EFE0C7"></span>Madu Tegas</div>
        <div class="sw-item"><span class="sw-chip" style="background:#062242;border-color:#E4E9EF"></span>Putih 50+</div>
        <div class="sw-item"><span class="sw-chip" style="background:#2B6296;border-color:#EEF5FC"></span>Biru Soft</div>
        <div class="sw-item"><span class="sw-chip" style="background:#2F7350;border-color:#EEF6F1"></span>Sage Soft</div>
        <div class="sw-item"><span class="sw-chip" style="background:#82562D;border-color:#F8F3EA"></span>Pasir Soft</div>
        <div class="sw-item"><span class="sw-chip" style="background:#524285;border-color:#F3EFFA"></span>Ungu Soft</div>
      </div>
    </div>`;
  }

  if (layout === 'analytics') {
    return `<div class="analytics-visual-grid">
      <div class="viz-card">
        <div class="viz-title">Ilustrasi Grafik Batang (Klik untuk Daftar Warga)</div>
        <svg viewBox="0 0 360 120" width="100%" height="120" role="img" aria-label="Ilustrasi Grafik Batang Penerima Bansos per RW">
          <rect x="20" y="34" width="38" height="66" rx="5" fill="#8CB6E0"/>
          <rect x="20" y="54" width="38" height="46" rx="5" fill="#144A82"/>
          <text x="39" y="114" text-anchor="middle" font-size="10" fill="#4A6583">RW01</text>

          <rect x="78" y="18" width="38" height="82" rx="5" fill="#8CB6E0"/>
          <rect x="78" y="36" width="38" height="64" rx="5" fill="#144A82"/>
          <text x="97" y="114" text-anchor="middle" font-size="10" fill="#4A6583">RW05</text>

          <rect x="136" y="42" width="38" height="58" rx="5" fill="#8CB6E0"/>
          <rect x="136" y="60" width="38" height="40" rx="5" fill="#144A82"/>
          <text x="155" y="114" text-anchor="middle" font-size="10" fill="#4A6583">RW08</text>

          <rect x="194" y="26" width="38" height="74" rx="5" fill="#8CB6E0"/>
          <rect x="194" y="48" width="38" height="52" rx="5" fill="#144A82"/>
          <text x="213" y="114" text-anchor="middle" font-size="10" fill="#4A6583">RW12</text>

          <rect x="252" y="38" width="38" height="62" rx="5" fill="#8CB6E0"/>
          <rect x="252" y="58" width="38" height="42" rx="5" fill="#144A82"/>
          <text x="271" y="114" text-anchor="middle" font-size="10" fill="#4A6583">RW19</text>

          <rect x="310" y="30" width="38" height="70" rx="5" fill="#8CB6E0"/>
          <rect x="310" y="50" width="38" height="50" rx="5" fill="#144A82"/>
          <text x="329" y="114" text-anchor="middle" font-size="10" fill="#4A6583">RW24</text>
        </svg>
        <div class="viz-caption">Biru muda = Total Penerima · Biru tua = DTSEN Aktif</div>
      </div>
      <div class="viz-card">
        <div class="viz-title">Ilustrasi Irisan Program (Bebas Hitung Ganda)</div>
        <svg viewBox="0 0 320 120" width="100%" height="120" role="img" aria-label="Diagram Venn irisan program bantuan sosial">
          <circle cx="118" cy="60" r="44" fill="#144A82" fill-opacity="0.22" stroke="#144A82" stroke-width="2"/>
          <circle cx="164" cy="60" r="44" fill="#C88312" fill-opacity="0.25" stroke="#B45309" stroke-width="2"/>
          <circle cx="206" cy="60" r="36" fill="#146238" fill-opacity="0.2" stroke="#146238" stroke-width="2"/>
          <text x="92" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="#144A82">PKH</text>
          <text x="160" y="64" text-anchor="middle" font-size="10" font-weight="700" fill="#78350F">Irisan</text>
          <text x="220" y="64" text-anchor="middle" font-size="10" font-weight="700" fill="#146238">PBI</text>
        </svg>
        <div class="viz-caption">Warga yang tercatat di 2–3 program tetap dihitung <strong>1 jiwa unik</strong></div>
      </div>
    </div>`;
  }

  if (layout === 'workflow') {
    return `<div class="amber-demo">
      <div class="amber-demo-top">
        <div>
          <span class="amber-tag">CONTOH TAMPILAN DI AKUN ADMIN</span>
          <strong>REG-CHG-202612-0012</strong> · Warga Contoh (RW 05 / RT 02)
        </div>
        <div class="amber-actions">
          <span class="btn-ok">Setujui &amp; Terapkan</span>
          <span class="btn-no">Tolak</span>
        </div>
      </div>
      <div class="amber-fields">
        <div class="amber-box">
          <div class="amber-lbl">Kolom RW · Diminta Ubah</div>
          <div class="amber-diff"><span class="old">Lama: RW 00</span> → <span class="new">Usulan: RW 05</span></div>
        </div>
        <div class="amber-box">
          <div class="amber-lbl">Kolom RT · Diminta Ubah</div>
          <div class="amber-diff"><span class="old">Lama: Kosong</span> → <span class="new">Usulan: RT 02</span></div>
        </div>
        <div class="amber-box">
          <div class="amber-lbl">Alasan Ketua RT</div>
          <div class="amber-diff">Disesuaikan dengan Kartu Keluarga domisili terbaru warga.</div>
        </div>
      </div>
    </div>`;
  }

  if (layout === 'sari') {
    return `<div class="sari-card">
      <div class="sari-head">Simulasi Percakapan Asisten SARI</div>
      <div class="bubble user"><strong>Ketua RT 02:</strong> Bu SARI, ada warga lansia tinggal sendiri tapi belum masuk Desil. Bagaimana cara membantu melaporkannya?</div>
      <div class="bubble bot"><strong>Asisten SARI:</strong> Baik Pak RT, mari kita dampingi dengan tenang. Pastikan fotokopi KK &amp; KTP warga tersedia, lalu ajukan pencatatan melalui tiket resmi agar Operator Kelurahan dapat meninjau prioritas lansia.</div>
      <div class="sari-ticket">
        <div><strong>Tiket: SWG-2026-0014</strong> · Prioritas: Sedang</div>
        <div>Tindak lanjut: Cek KK · Catat alamat · Teruskan ke Kelurahan</div>
      </div>
    </div>`;
  }

  return '';
}

export function buildStandalonePresentationHtml(): string {
  const totalStr = String(PRESENTATION_SLIDES.length).padStart(2, '0');
  const slidesHtml = PRESENTATION_SLIDES.map((slide, idx) => {
    const isHero = slide.layout === 'cover' || slide.layout === 'closing';
    const visualHtml = renderCustomVisualHtml(slide.layout);

    const kpiHtml = slide.kpis
      ? `<div class="kpi-grid">${slide.kpis
          .map(
            (k) => `<div class="kpi-card ${isHero ? 'hero-kpi' : ''}">
              <div class="kpi-val">${escapeHtml(k.value)}</div>
              <div class="kpi-lbl">${escapeHtml(k.label)}</div>
              <div class="kpi-note">${escapeHtml(k.note)}</div>
            </div>`
          )
          .join('')}</div>`
      : '';

    const pointsHtml = slide.points
      ? `<div class="points-grid ${slide.points.length === 3 ? 'cols-3' : 'cols-2'}">${slide.points
          .map(
            (p) => `<div class="point-card">
              ${p.index ? `<div class="point-idx">${escapeHtml(p.index)}</div>` : ''}
              <div class="point-title">${escapeHtml(p.title)}</div>
              <div class="point-desc">${escapeHtml(p.description)}</div>
              ${p.meta ? `<div class="point-meta">${escapeHtml(p.meta)}</div>` : ''}
            </div>`
          )
          .join('')}</div>`
      : '';

    const flowHtml = slide.flowSteps
      ? `<div class="flow-grid">${slide.flowSteps
          .map(
            (f, i) => `<div class="flow-card ${i === 2 ? 'flow-amber' : ''}">
              <div class="flow-step">${escapeHtml(f.step)} · ${escapeHtml(f.actor)}</div>
              <div class="flow-title">${escapeHtml(f.title)}</div>
              <div class="flow-desc">${escapeHtml(f.detail)}</div>
            </div>`
          )
          .join('')}</div>`
      : '';

    const highlightsHtml = slide.highlights
      ? `<div class="highlights-box ${isHero ? 'hero-hl' : ''}"><div class="highlights-head">${
          slide.layout === 'closing' ? 'Langkah Selanjutnya Bersama' : 'Poin Utama'
        }</div><ul>${slide.highlights
          .map((h) => `<li>${escapeHtml(h)}</li>`)
          .join('')}</ul></div>`
      : '';

    const brandTopHtml = isHero
      ? `<strong style="font-family:'Fraunces',Georgia,serif;letter-spacing:-0.015em"><span style="color:#72C2FF;font-style:italic">S</span><span style="color:#FF7A8F">A</span><span style="color:#5CEB8D">WARGA</span> <span style="color:#FFD84D;font-style:italic">SEJAHTERA</span></strong>`
      : `<strong style="font-family:'Fraunces',Georgia,serif;letter-spacing:-0.015em"><span style="color:#0F47A8;font-style:italic">S</span><span style="color:#C61D3A">A</span><span style="color:#0B7A3A">WARGA</span> <span style="color:#B56500;font-style:italic">SEJAHTERA</span></strong>`;

    const titleHtml =
      slide.layout === 'cover'
        ? `<div style="font-family:'Fraunces',Georgia,serif;line-height:1.02">
             <div><span style="color:#72C2FF;font-style:italic">S</span><span style="color:#FF7A8F">A</span><span style="color:#5CEB8D">WARGA</span></div>
             <div style="font-size:0.78em;letter-spacing:0.04em;color:#FFD84D;font-style:italic;margin-top:4px">SEJAHTERA</div>
           </div>
           <div style="display:flex;align-items:center;gap:6px;max-width:260px;margin:10px 0 8px">
             <span style="height:3px;flex:1;background:#72C2FF;border-radius:99px"></span>
             <span style="height:3px;width:16px;background:#FF7A8F;border-radius:99px"></span>
             <span style="width:8px;height:8px;background:#FFD84D;transform:rotate(45deg);display:inline-block"></span>
             <span style="height:3px;width:16px;background:#5CEB8D;border-radius:99px"></span>
             <span style="height:3px;flex:1;background:#FFD84D;border-radius:99px"></span>
           </div>
           <div style="font-size:15px;font-weight:800;color:#FFFFFF;font-family:'Plus Jakarta Sans',system-ui,sans-serif"><span style="color:#72C2FF">S</span>arana · <span style="color:#FF7A8F">A</span>kses · <span style="color:#5CEB8D">Warga</span> <span style="font-weight:500;font-style:italic">Menuju</span> <span style="color:#FFD84D">Sejahtera</span></div>`
        : escapeHtml(slide.title);

    return `<section class="slide ${isHero ? 'slide-hero' : ''} ${idx === 0 ? 'active' : ''}" data-index="${idx}">
      <div class="slide-top">
        <span>${brandTopHtml} · Kelurahan Mekarsari, Kota Banjar</span>
        <span class="mono">Slide ${escapeHtml(slide.number)} / ${totalStr} · ${escapeHtml(slide.section)}</span>
      </div>
      <div class="slide-body">
        <div class="slide-header">
          <div class="section-label">${escapeHtml(slide.section)}</div>
          <h1>${titleHtml}</h1>
          <p class="subtitle">${escapeHtml(slide.subtitle)}</p>
        </div>
        ${slide.layout === 'roles' ? visualHtml + pointsHtml : ''}
        ${slide.layout === 'analytics' ? visualHtml + pointsHtml : ''}
        ${slide.layout === 'workflow' ? flowHtml + visualHtml : ''}
        ${slide.layout === 'features_split' || slide.layout === 'sari' ? `<div class="split-2">${pointsHtml}${visualHtml}</div>` : ''}
        ${!['roles', 'analytics', 'workflow', 'features_split', 'sari'].includes(slide.layout) ? kpiHtml + pointsHtml + flowHtml : ''}
        ${highlightsHtml}
      </div>
      <div class="slide-notes">
        <strong>Naskah Pembicara:</strong> ${escapeHtml(slide.speakerNotes)}
      </div>
    </section>`;
  }).join('\n');

  const jumpBtnsHtml = PRESENTATION_SLIDES.map(
    (s, i) => `<button type="button" class="jump-btn ${i === 0 ? 'active' : ''}" data-jump="${i}" title="${escapeHtml(s.section)}">${escapeHtml(s.number)}</button>`
  ).join('');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Presentasi Sosialisasi Inovasi — SAWARGA SEJAHTERA</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,700..900;1,9..144,700..900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
      background: #D6E7FA;
      color: #071A2F;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    @keyframes reveal {
      from { opacity: 0.01; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @media (prefers-reduced-motion: reduce) {
      .slide.active { animation: none !important; }
    }
    .toolbar {
      background: #FFFFFF;
      border-bottom: 2px solid #6D97C7;
      padding: 12px 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .toolbar-title { font-weight: 800; color: #0B3F7A; font-size: 14px; }
    .toolbar-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .progress-track { height: 5px; background: #9FC0E3; width: 100%; }
    .progress-fill { height: 100%; background: linear-gradient(90deg, #0B3F7A, #9E5400); width: 10%; transition: width 0.25s ease; }
    button {
      font: inherit;
      font-size: 12px;
      font-weight: 800;
      padding: 7px 14px;
      border-radius: 8px;
      border: 2px solid #6D97C7;
      background: #EBF3FE;
      color: #0B3F7A;
      cursor: pointer;
    }
    button.primary { background: #0B3F7A; color: #fff; border-color: #0B3F7A; }
    button:disabled { opacity: 0.45; cursor: default; }
    .stage {
      flex: 1;
      max-width: 1180px;
      width: 100%;
      margin: 22px auto 12px;
      padding: 0 20px;
    }
    .slide {
      display: none;
      background: #FFFFFF;
      border: 2px solid #6D97C7;
      border-radius: 18px;
      padding: 28px 34px;
      min-height: 590px;
      flex-direction: column;
      justify-content: space-between;
      gap: 18px;
      box-shadow: 0 12px 30px rgba(11, 63, 122, 0.14);
    }
    .slide.active { display: flex; animation: reveal 0.28s ease-out both; }
    .slide.slide-hero {
      background: linear-gradient(135deg, #061D38 0%, #0B3F7A 60%, #10529C 100%);
      color: #FFFFFF;
      border-color: #041528;
    }
    .slide-top {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 12px;
      font-weight: 600;
      color: #213B57;
      padding-bottom: 12px;
      border-bottom: 2px solid #9FC0E3;
    }
    .slide-hero .slide-top { color: #FFFFFF; border-bottom-color: rgba(255,255,255,0.35); }
    .mono { font-family: ui-monospace, SFMono-Regular, monospace; font-weight: 800; color: #0B3F7A; }
    .slide-hero .mono { color: #FFE066; }
    .slide-body { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 18px; }
    .section-label { font-size: 12px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #9E5400; margin-bottom: 4px; }
    .slide-hero .section-label { color: #FFE066; }
    h1 { margin: 0 0 8px 0; font-size: 30px; line-height: 1.18; color: #0B3F7A; }
    .slide-hero h1 { color: #FFFFFF; font-size: 38px; }
    .subtitle { margin: 0; font-size: 15px; line-height: 1.55; color: #213B57; max-width: 78ch; font-weight: 500; }
    .slide-hero .subtitle { color: #FFFFFF; font-size: 16px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 14px; }
    .kpi-card { background: #EBF3FE; border: 2px solid #6D97C7; border-radius: 14px; padding: 16px; }
    .kpi-card.hero-kpi { background: rgba(255,255,255,0.16); border-color: rgba(255,255,255,0.45); }
    .kpi-val { font-size: 24px; font-weight: 800; color: #0B3F7A; }
    .hero-kpi .kpi-val { color: #FFE066; }
    .kpi-lbl { font-size: 13px; font-weight: 800; margin-top: 4px; color: #071A2F; }
    .hero-kpi .kpi-lbl { color: #FFFFFF; }
    .kpi-note { font-size: 12px; color: #213B57; margin-top: 3px; font-weight: 500; }
    .hero-kpi .kpi-note { color: #F1F5F9; }
    .points-grid { display: grid; gap: 12px; }
    .points-grid.cols-2 { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
    .points-grid.cols-3 { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
    .point-card { background: #F2F7FE; border: 1.5px solid #9FC0E3; border-radius: 12px; padding: 14px 16px; }
    .point-idx { font-family: ui-monospace, monospace; font-size: 11px; font-weight: 800; color: #9E5400; margin-bottom: 4px; }
    .point-title { font-size: 14px; font-weight: 800; color: #071A2F; margin-bottom: 4px; }
    .point-desc { font-size: 12.5px; line-height: 1.5; color: #213B57; }
    .point-meta { font-size: 11px; font-weight: 800; color: #0B3F7A; margin-top: 8px; padding-top: 6px; border-top: 1px solid #9FC0E3; }
    .split-2 { display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 16px; align-items: stretch; }
    @media (max-width: 820px) { .split-2 { grid-template-columns: 1fr; } }
    .pyramid-wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; margin-bottom: 4px; }
    .pyr-tier { text-align: center; padding: 10px 18px; border-radius: 10px; display: flex; flex-direction: column; gap: 2px; font-size: 12px; }
    .pyr-top { width: 56%; background: #0B3F7A; color: #fff; border: 2px solid #062242; }
    .pyr-mid { width: 78%; background: #D6E7FA; color: #083870; border: 2px solid #0B3F7A; }
    .pyr-bot { width: 100%; background: #DBF3E5; color: #0B4724; border: 2px solid #166A38; }
    .mockup-box { background: #EBF3FE; border: 2px solid #6D97C7; border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
    .mockup-head, .swatch-head { font-size: 12px; font-weight: 800; color: #0B3F7A; }
    .mini-home-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .mini-btn { background: #fff; border: 1.5px solid #6D97C7; border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: #071A2F; }
    .mini-btn small { color: #213B57; font-size: 11px; }
    .mini-dot { width: 10px; height: 10px; border-radius: 99px; margin-bottom: 4px; }
    .swatch-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .sw-item { background: #fff; border: 1.5px solid #6D97C7; border-radius: 8px; padding: 6px; font-size: 11px; font-weight: 800; color: #071A2F; display: flex; align-items: center; gap: 6px; }
    .sw-chip { width: 16px; height: 16px; border-radius: 4px; border: 2px solid; flex-shrink: 0; }
    .analytics-visual-grid { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 14px; }
    @media (max-width: 820px) { .analytics-visual-grid { grid-template-columns: 1fr; } }
    .viz-card { background: #F2F7FE; border: 2px solid #6D97C7; border-radius: 12px; padding: 12px 14px; }
    .viz-title { font-size: 12px; font-weight: 800; color: #0B3F7A; margin-bottom: 6px; }
    .viz-caption { font-size: 11px; color: #213B57; font-weight: 600; text-align: center; margin-top: 4px; }
    .flow-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
    .flow-card { background: #F2F7FE; border: 2px solid #6D97C7; border-radius: 12px; padding: 14px; }
    .flow-card.flow-amber { background: #FFF1CE; border-color: #B36B00; }
    .flow-step { font-size: 11px; font-weight: 800; color: #9E5400; margin-bottom: 4px; }
    .flow-title { font-size: 14px; font-weight: 800; color: #0B3F7A; margin-bottom: 4px; }
    .flow-amber .flow-title { color: #4A2800; }
    .flow-desc { font-size: 12px; line-height: 1.48; color: #213B57; }
    .flow-amber .flow-desc { color: #5C3400; }
    .amber-demo { background: #FFF1CE; border: 2px solid #B36B00; border-radius: 14px; padding: 14px 16px; }
    .amber-demo-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; color: #4A2800; margin-bottom: 10px; }
    .amber-tag { font-size: 10px; font-weight: 800; color: #5C3400; margin-right: 8px; text-transform: uppercase; letter-spacing: 0.06em; }
    .amber-actions { display: flex; gap: 6px; }
    .btn-ok { background: #0B4F2B; color: #fff; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 6px; }
    .btn-no { background: #fff; color: #7F1D1D; border: 1.5px solid #B91C1C; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 6px; }
    .amber-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }
    .amber-box { background: #FFFFFF; border: 2px solid #C27803; border-radius: 10px; padding: 9px 11px; }
    .amber-lbl { font-size: 10px; font-weight: 800; color: #5C3400; text-transform: uppercase; margin-bottom: 3px; }
    .amber-diff { font-size: 12px; color: #3D2200; font-weight: 700; }
    .amber-diff .old { color: #475569; text-decoration: line-through; }
    .amber-diff .new { color: #0B4F2B; font-weight: 800; }
    .sari-card { background: #EBF3FE; border: 2px solid #6D97C7; border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 10px; justify-content: center; }
    .sari-head { font-size: 12px; font-weight: 800; color: #0B3F7A; }
    .bubble { padding: 10px 12px; border-radius: 12px; font-size: 12.5px; line-height: 1.5; }
    .bubble.user { background: #FFFFFF; border: 1.5px solid #6D97C7; color: #071A2F; align-self: flex-end; max-width: 92%; }
    .bubble.bot { background: #0B3F7A; color: #FFFFFF; align-self: flex-start; max-width: 94%; }
    .sari-ticket { background: #DBF3E5; border: 2px solid #166A38; border-radius: 10px; padding: 9px 12px; font-size: 11.5px; font-weight: 700; color: #0B4724; display: flex; flex-direction: column; gap: 2px; }
    .highlights-box { background: #EBF3FE; border: 2px solid #6D97C7; border-radius: 12px; padding: 12px 16px; }
    .highlights-box.hero-hl { background: rgba(0,0,0,0.28); border-color: rgba(255,255,255,0.45); }
    .highlights-head { font-size: 12px; font-weight: 800; color: #0B3F7A; margin-bottom: 6px; }
    .hero-hl .highlights-head { color: #FFE066; }
    .highlights-box ul { margin: 0; padding-left: 18px; font-size: 12.5px; line-height: 1.55; color: #071A2F; font-weight: 500; }
    .hero-hl ul { color: #FFFFFF; }
    .slide-notes {
      font-size: 12px;
      line-height: 1.55;
      color: #071A2F;
      background: #EBF3FE;
      border: 1.5px solid #6D97C7;
      border-radius: 10px;
      padding: 10px 14px;
    }
    .slide-hero .slide-notes { background: rgba(0,0,0,0.35); border-color: rgba(255,255,255,0.35); color: #FFFFFF; }
    .hide-notes .slide-notes { display: none; }
    .jump-bar {
      max-width: 1180px;
      width: 100%;
      margin: 0 auto 24px;
      padding: 0 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .jump-btn { padding: 5px 10px; font-size: 11px; font-family: ui-monospace, monospace; background: #FFFFFF; border: 1.5px solid #6D97C7; color: #0B3F7A; }
    .jump-btn.active { background: #0B3F7A; color: #fff; border-color: #0B3F7A; }
    @media print {
      body { background: #fff; }
      .toolbar, .progress-track, .jump-bar { display: none; }
      .stage { max-width: none; margin: 0; padding: 0; }
      .slide {
        display: flex !important;
        box-shadow: none;
        margin-bottom: 16px;
        page-break-after: always;
        break-after: page;
        min-height: 92vh;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }
  </style>
</head>
<body class="hide-notes">
  <div class="toolbar">
    <div class="toolbar-title">SAWARGA SEJAHTERA · Presentasi Sosialisasi Kelurahan Mekarsari</div>
    <div class="toolbar-actions">
      <button type="button" id="prevBtn">Sebelumnya</button>
      <span class="mono" id="counter">01 / ${totalStr}</span>
      <button type="button" id="nextBtn" class="primary">Berikutnya</button>
      <button type="button" id="notesBtn">Tampilkan Naskah</button>
      <button type="button" id="fsBtn">Layar Penuh</button>
      <button type="button" onclick="window.print()">Cetak / PDF</button>
    </div>
  </div>
  <div class="progress-track"><div class="progress-fill" id="progressFill"></div></div>
  <main class="stage" id="stage">
    ${slidesHtml}
  </main>
  <nav class="jump-bar" aria-label="Pilih slide">
    ${jumpBtnsHtml}
  </nav>
  <script>
    (function(){
      var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
      var jumps = Array.prototype.slice.call(document.querySelectorAll('.jump-btn'));
      var idx = 0;
      var counter = document.getElementById('counter');
      var progressFill = document.getElementById('progressFill');
      var prevBtn = document.getElementById('prevBtn');
      var nextBtn = document.getElementById('nextBtn');
      var notesBtn = document.getElementById('notesBtn');
      var fsBtn = document.getElementById('fsBtn');
      function show(n) {
        idx = Math.max(0, Math.min(slides.length - 1, n));
        slides.forEach(function(s, i){ s.classList.toggle('active', i === idx); });
        jumps.forEach(function(b, i){ b.classList.toggle('active', i === idx); });
        counter.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
        progressFill.style.width = (((idx + 1) / slides.length) * 100) + '%';
        prevBtn.disabled = idx === 0;
        nextBtn.disabled = idx === slides.length - 1;
      }
      prevBtn.addEventListener('click', function(){ show(idx - 1); });
      nextBtn.addEventListener('click', function(){ show(idx + 1); });
      jumps.forEach(function(b){
        b.addEventListener('click', function(){ show(Number(b.getAttribute('data-jump')) || 0); });
      });
      notesBtn.addEventListener('click', function(){
        var hidden = document.body.classList.toggle('hide-notes');
        notesBtn.textContent = hidden ? 'Tampilkan Naskah' : 'Sembunyikan Naskah';
      });
      fsBtn.addEventListener('click', function(){
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
        } else {
          document.exitFullscreen && document.exitFullscreen();
        }
      });
      document.addEventListener('keydown', function(e){
        if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); show(idx + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
        if (e.key === 'Home') { e.preventDefault(); show(0); }
        if (e.key === 'End') { e.preventDefault(); show(slides.length - 1); }
      });
      show(0);
    })();
  </script>
</body>
</html>`;
}
