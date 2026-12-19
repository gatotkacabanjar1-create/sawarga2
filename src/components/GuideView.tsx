import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileSignature,
  HelpCircle,
  KeyRound,
  Lock,
  MessageCircleHeart,
  Printer,
  Search,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { UserRole } from '../../shared/types';
import { SawargaTitle } from './SawargaTitle';
import { SawargaLogo } from './SawargaLogo';

export type PortalTabTarget =
  | 'DATA_PENDUDUK'
  | 'REKAPITULASI'
  | 'CURHAT'
  | 'AUDIT'
  | 'ACCOUNTS'
  | 'PRESENTASI';

interface ProcessFlowNode {
  step: string;
  title: string;
  shortDesc: string;
  toneClass: string;
  iconKey: 'login' | 'search' | 'send' | 'check' | 'chart' | 'users' | 'chat';
}

interface VisualStoryCard {
  image: string;
  alt: string;
  stepTag: string;
  title: string;
  caption: string;
  fallbackLabel: string;
}

interface GuideStep {
  number: string;
  title: string;
  summary: string;
  steps: string[];
  actionLabel?: string;
  actionTab?: PortalTabTarget;
}

interface GuideFaq {
  question: string;
  answer: string;
}

interface RoleGuideContent {
  role: UserRole;
  title: string;
  audience: string;
  scopeSummary: string;
  flowIntro: string;
  processFlow: ProcessFlowNode[];
  storyCards: VisualStoryCard[];
  canDo: string[];
  cannotDo: string[];
  tutorials: GuideStep[];
  faqs: GuideFaq[];
}

const IMG_LOGIN = '/src/assets/images/guide_step_login_1797694853962.jpg';
const IMG_VERIFY = '/src/assets/images/guide_step_verify_1797694852555.jpg';
const IMG_APPROVAL = '/src/assets/images/guide_step_approval_1797694854836.jpg';
const IMG_SARI_REPORT = '/src/assets/images/guide_step_sari_report_1797694880056.jpg';

const SafeGuideImage: React.FC<{
  src: string;
  alt: string;
  fallbackLabel: string;
}> = ({ src, alt, fallbackLabel }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-app-alt text-app-primary p-4 text-center">
        <ShieldCheck className="w-8 h-8 mb-1.5 opacity-75" />
        <span className="text-xs font-semibold">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
    />
  );
};

function renderFlowIcon(key: ProcessFlowNode['iconKey']) {
  const cls = 'w-6 h-6';
  switch (key) {
    case 'login':
      return <KeyRound className={cls} />;
    case 'search':
      return <Search className={cls} />;
    case 'send':
      return <Send className={cls} />;
    case 'check':
      return <ClipboardCheck className={cls} />;
    case 'chart':
      return <BarChart3 className={cls} />;
    case 'users':
      return <Users className={cls} />;
    case 'chat':
      return <MessageCircleHeart className={cls} />;
  }
}

const ROLE_GUIDES: Record<UserRole, RoleGuideContent> = {
  RT: {
    role: 'RT',
    title: 'Pedoman Penggunaan Ketua RT',
    audience: 'Khusus Pengurus RT (99 Wilayah RT Kelurahan Mekarsari)',
    scopeSummary:
      'Akun Ketua RT hanya menampilkan warga di wilayah RT Anda sendiri.',
    flowIntro: '5 langkah penggunaan akun Ketua RT:',
    processFlow: [
      {
        step: '1',
        title: 'Masuk, Pakta Awal & PIN',
        shortDesc: 'Masuk kode RT, setujui Pakta Integritas awal (1x), lalu ganti PIN pribadi.',
        toneClass: 'bg-[#DFEEFF] text-[#083870] border-[#1A5699]',
        iconKey: 'login',
      },
      {
        step: '2',
        title: 'Cari Data Warga',
        shortDesc: 'Ketik nama warga atau tekan Cek Anomali & Belum Ada Desil.',
        toneClass: 'bg-[#F8E7CF] text-[#5C2906] border-[#9A4D18]',
        iconKey: 'search',
      },
      {
        step: '3',
        title: 'Usulkan Perbaikan',
        shortDesc: 'Jika ada data keliru, perbaiki lalu kirim alasan ke Admin Kelurahan.',
        toneClass: 'bg-[#FFF0CC] text-[#613600] border-[#B36B00]',
        iconKey: 'send',
      },
      {
        step: '4',
        title: 'Cek Hasil Admin',
        shortDesc: 'Simpan Nomor Register dan pantau status Disetujui atau Ditolak.',
        toneClass: 'bg-[#DBF3E5] text-[#0B4724] border-[#166A38]',
        iconKey: 'check',
      },
      {
        step: '5',
        title: 'Grafik & Tanya SARI',
        shortDesc: 'Lihat jumlah penerima unik, simpan laporan, atau catat aduan warga.',
        toneClass: 'bg-[#E3E7FC] text-[#1D2973] border-[#3948A6]',
        iconKey: 'chat',
      },
    ],
    storyCards: [
      {
        image: IMG_LOGIN,
        alt: 'Ilustrasi pengurus senior tersenyum memegang tablet bergambar perisai dan kunci emas',
        stepTag: 'Langkah 1',
        title: 'Masuk Aman & Pakta Awal',
        caption: 'Masukkan kode RT dan PIN. Saat pertama kali masuk, setujui Pakta Integritas penggunaan awal satu kali.',
        fallbackLabel: 'Masuk Aman & Pakta Awal',
      },
      {
        image: IMG_VERIFY,
        alt: 'Ilustrasi dua pengurus warga memeriksa daftar kartu warga dengan kaca pembesar dan centang hijau',
        stepTag: 'Langkah 2',
        title: 'Periksa Warga di RT Anda',
        caption: 'Di HP, data tampil dalam bentuk kartu. Gunakan kolom pencarian untuk menemukan nama warga.',
        fallbackLabel: 'Periksa Daftar Warga',
      },
      {
        image: IMG_APPROVAL,
        alt: 'Ilustrasi amplop usulan perbaikan berjalan dari rumah warga ke kantor kelurahan dengan perisai centang hijau',
        stepTag: 'Langkah 3–4',
        title: 'Usulan Dicek Admin Kelurahan',
        caption: 'Setiap perbaikan dikirim terlebih dahulu ke Kelurahan untuk diverifikasi dan disetujui resmi.',
        fallbackLabel: 'Persetujuan Admin Kelurahan',
      },
      {
        image: IMG_SARI_REPORT,
        alt: 'Ilustrasi ibu pengurus tersenyum memegang grafik berwarna dan balon percakapan berbintang',
        stepTag: 'Langkah 5',
        title: 'Grafik & Bantuan Asisten SARI',
        caption: 'Lihat grafik bantuan tanpa hitung ganda dan tanyakan aturan bansos kapan saja ke Asisten SARI.',
        fallbackLabel: 'Grafik & Asisten SARI',
      },
    ],
    canDo: [
      'Melihat dan mencari daftar warga di RT Anda beserta status Desil TW 4, DTSEN, dan bantuan sosialnya.',
      'Mengatur Ukuran Huruf (Normal / Besar / Sangat Besar), mode tampilan, dan 8 pilihan warna layar.',
      'Membuka NIK dan Nomor KK lengkap saat dibutuhkan melalui tombol Buka NIK/KK di detail warga.',
      'Mengajukan usulan perbaikan data warga ke Admin Kelurahan lengkap dengan Nomor Register.',
      'Melihat grafik, irisan program (tanpa hitung ganda), dan mengunduh rekap bansos khusus RT Anda.',
      'Berkonsultasi dengan Asisten SARI dan membuat tiket pengaduan warga di RT Anda.',
    ],
    cannotDo: [
      'Tidak dapat melihat data warga milik RT atau RW lain.',
      'Tidak dapat mengubah data utama warga secara langsung sebelum disetujui Admin Kelurahan.',
      'Tidak dapat mengakses menu Pengaturan Akun RT/RW, Kelola CSV, maupun Slide Presentasi Admin.',
    ],
    tutorials: [
      {
        number: '01',
        title: 'Amankan Akun dengan Ganti PIN',
        summary: 'Setelah pertama kali masuk, segera ubah PIN standar RT agar akun hanya diakses pengurus RT.',
        steps: [
          'Klik tombol Ganti PIN di pojok kanan atas layar (atau dari Beranda).',
          'Masukkan PIN saat ini, ketik PIN baru (4–24 karakter), lalu ulangi pada kolom konfirmasi.',
          'Gunakan tombol Lihat bila ingin mengecek ketikan, lalu tekan Simpan PIN Baru.',
        ],
      },
      {
        number: '02',
        title: 'Cari & Sisir Warga Prioritas di RT Anda',
        summary: 'Temukan warga penerima bantuan, lansia, atau data bermasalah dalam beberapa detik.',
        steps: [
          'Buka menu Data Warga dan ketik nama warga, alamat, NIK, atau KK di kotak pencarian.',
          'Gunakan filter Kondisi Warga untuk menyaring Desil 1–2, Belum Ada Desil, Lansia (60+), atau Disabilitas.',
          'Tekan tombol Cek Anomali bila ingin menemukan warga yang RW/RT-nya masih tercatat kosong atau 00.',
        ],
        actionLabel: 'Buka Data Warga',
        actionTab: 'DATA_PENDUDUK',
      },
      {
        number: '03',
        title: 'Ajukan Perbaikan Data Warga ke Admin',
        summary: 'Jika ada data wilayah, Desil, atau status bantuan yang tidak sesuai kondisi lapangan, ajukan koreksi resmi.',
        steps: [
          'Klik kartu/baris warga atau tombol Detail & Perbaiki pada menu Data Warga.',
          'Perbaiki kolom yang keliru (misalnya RW, RT, alamat, atau keterangan lainnya).',
          'Isi kolom Alasan Pengajuan Perubahan Data dengan jelas (misal: sesuai KK terbaru), lalu klik Ajukan Perubahan ke Admin.',
          'Catat Nomor Register (format REG-CHG-...) yang muncul sebagai bukti pengajuan.',
        ],
        actionLabel: 'Cek Daftar Warga',
        actionTab: 'DATA_PENDUDUK',
      },
      {
        number: '04',
        title: 'Pantau Status Ajuan Perubahan',
        summary: 'Pastikan Anda mengetahui apakah usulan sudah disetujui atau perlu diperbaiki ulang.',
        steps: [
          'Buka menu Status Usulan di bagian atas (atau dari tombol besar di Beranda).',
          'Lihat daftar histori ajuan Anda beserta Nomor Register dan statusnya: Menunggu, Disetujui, atau Ditolak.',
          'Jika ditolak, baca Catatan Admin pada kartu ajuan untuk mengetahui data yang perlu dilengkapi.',
        ],
        actionLabel: 'Buka Status Usulan',
        actionTab: 'AUDIT',
      },
      {
        number: '05',
        title: 'Lihat Grafik, Irisan Program & Unduh Rekap RT',
        summary: 'Dapatkan ringkasan jumlah penerima bantuan yang akurat tanpa terhitung ganda.',
        steps: [
          'Buka menu Grafik & Laporan untuk melihat profil bansos di RT Anda. Klik batang grafik bila ingin langsung melihat daftar warganya.',
          'Klik tombol Tampilkan Analisis Irisan Program untuk melihat jumlah penerima unik bebas hitung ganda.',
          'Gunakan tombol Download Rekap Bansos RT untuk mengunduh laporan CSV siap pakai.',
        ],
        actionLabel: 'Buka Grafik & Laporan',
        actionTab: 'REKAPITULASI',
      },
      {
        number: '06',
        title: 'Konsultasi & Buat Tiket Aduan ke Asisten SARI',
        summary: 'Catat keluhan warga tentang bansos atau Desil agar mendapat langkah tindak lanjut yang rapi.',
        steps: [
          'Buka menu Tanya SARI, lalu tanyakan kendala warga dengan bahasa biasa sehari-hari.',
          'Untuk membuat tiket resmi, pilih warga terkait (atau klik tombol Adukan ke Asisten SARI dari Detail Warga), tulis keluhannya, lalu kirim.',
          'Sistem otomatis menerbitkan Nomor Tiket (SWG-2026-...) lengkap dengan prioritas dan langkah tindak lanjut.',
        ],
        actionLabel: 'Buka Tanya SARI',
        actionTab: 'CURHAT',
      },
    ],
    faqs: [
      {
        question: 'Bagaimana jika tulisan terasa terlalu kecil atau warna layar kurang nyaman?',
        answer:
          'Klik tombol Huruf (Normal / Besar / Sangat Besar) di pita atas atau tombol Ganti Warna di kanan atas. Ada 6 pilihan warna ramah seperti Biru Langit, Hijau Taman, Krem Madu, Toska Sejuk, Biru Bunga, dan Putih Terang (paling jelas untuk usia 50+).',
      },
      {
        question: 'Mengapa data warga belum berubah setelah saya mengirim perbaikan?',
        answer:
          'Demi menjaga keaslian data induk kelurahan, setiap perubahan dari Ketua RT harus diperiksa dan disetujui Admin Kelurahan terlebih dahulu. Pantau prosesnya di menu Status Usulan.',
      },
      {
        question: 'Bagaimana jika saya lupa PIN masuk Ketua RT?',
        answer:
          'Tidak perlu khawatir. Silakan hubungi Admin / Operator Kelurahan Mekarsari untuk mengatur ulang PIN akun RT Anda.',
      },
      {
        question: 'Mengapa jumlah penerima per program jika dijumlahkan lebih besar dari total penerima?',
        answer:
          'Karena satu warga bisa menerima lebih dari satu program (misalnya PBI-JK dan PKH sekaligus). Gunakan tombol Analisis Irisan Program di menu Grafik & Laporan untuk melihat angka penerima unik.',
      },
    ],
  },

  RW: {
    role: 'RW',
    title: 'Pedoman Penggunaan Ketua RW',
    audience: 'Khusus Ketua RW (RW 01 sampai RW 25 Kelurahan Mekarsari)',
    scopeSummary:
      'Akun Ketua RW mencakup seluruh warga dan seluruh RT di dalam wilayah RW Anda, lengkap dengan perbandingan antar RT.',
    flowIntro: '5 langkah pemantauan wilayah RW:',
    processFlow: [
      {
        step: '1',
        title: 'Masuk, Pakta Awal & Layar',
        shortDesc: 'Masuk kode RW, setujui Pakta Integritas awal (1x), lalu ganti PIN pribadi.',
        toneClass: 'bg-[#DFEEFF] text-[#083870] border-[#1A5699]',
        iconKey: 'login',
      },
      {
        step: '2',
        title: 'Pantau Warga Se-RW',
        shortDesc: 'Pilih filter per RT, cari nama warga, atau cek data anomali/kosong.',
        toneClass: 'bg-[#F8E7CF] text-[#5C2906] border-[#9A4D18]',
        iconKey: 'search',
      },
      {
        step: '3',
        title: 'Bandingkan Antar RT',
        shortDesc: 'Klik batang grafik RT untuk langsung membuka daftar warganya.',
        toneClass: 'bg-[#E3E7FC] text-[#1D2973] border-[#3948A6]',
        iconKey: 'chart',
      },
      {
        step: '4',
        title: 'Usul & Pantau Koreksi',
        shortDesc: 'Ajukan perbaikan data dan pantau status seluruh ajuan RT di RW Anda.',
        toneClass: 'bg-[#DBF3E5] text-[#0B4724] border-[#166A38]',
        iconKey: 'check',
      },
      {
        step: '5',
        title: 'Unduh Paket & SARI',
        shortDesc: 'Simpan Paket RW (.ZIP) per RT dan koordinasikan aduan warga.',
        toneClass: 'bg-[#D7F0F3] text-[#063E45] border-[#0F6B76]',
        iconKey: 'chat',
      },
    ],
    storyCards: [
      {
        image: IMG_LOGIN,
        alt: 'Ilustrasi Ketua RW memegang tablet dengan perisai dan kunci emas',
        stepTag: 'Langkah 1',
        title: 'Masuk Kode RW & Ganti PIN',
        caption: 'Gunakan kode RW01–RW25 dan segera ubah ke PIN pribadi. Pilih tema warna yang paling nyaman di mata.',
        fallbackLabel: 'Masuk Kode RW & Ganti PIN',
      },
      {
        image: IMG_VERIFY,
        alt: 'Ilustrasi pengurus warga memeriksa daftar kartu warga dengan kaca pembesar',
        stepTag: 'Langkah 2',
        title: 'Sisir Warga Tiap RT di RW Anda',
        caption: 'Saring berdasarkan RT, Desil 1–2, Belum Ada Desil, atau data anomali dalam satu sentuhan.',
        fallbackLabel: 'Pantau Warga Tiap RT',
      },
      {
        image: IMG_APPROVAL,
        alt: 'Ilustrasi amplop usulan dikirim dari rumah warga ke kantor kelurahan',
        stepTag: 'Langkah 3–4',
        title: 'Pantau Koreksi Data Semua RT',
        caption: 'Setiap ajuan dari Ketua RT di wilayah Anda muncul di Status Usulan lengkap dengan Nomor Register.',
        fallbackLabel: 'Pantau Usulan Se-RW',
      },
      {
        image: IMG_SARI_REPORT,
        alt: 'Ilustrasi grafik perbandingan dan balon bantuan Asisten SARI',
        stepTag: 'Langkah 5',
        title: 'Grafik Antar RT & Paket .ZIP',
        caption: 'Unduh laporan satu RW sekaligus file terpisah tiap RT untuk bahan rapat warga.',
        fallbackLabel: 'Grafik & Paket RW',
      },
    ],
    canDo: [
      'Melihat data seluruh warga di wilayah RW Anda dan menyaringnya per RT.',
      'Memantau grafik perbandingan cakupan bansos antar RT di wilayah RW Anda.',
      'Mengajukan usulan perubahan data warga ke Admin Kelurahan serta memantau ajuan para Ketua RT di RW Anda.',
      'Mengunduh rekapitulasi tingkat RW maupun Paket File Per RT (.ZIP) khusus RW Anda.',
      'Memantau seluruh tiket pengaduan Asisten SARI yang berasal dari RT-RT di wilayah RW Anda.',
      'Mengubah PIN, ukuran huruf (Normal / Besar / Sangat Besar), dan 6 tema warna layar.',
    ],
    cannotDo: [
      'Tidak dapat melihat data warga atau laporan wilayah RW lain.',
      'Tidak dapat menyetujui ajuan perubahan data atau mengubah data utama tanpa persetujuan Admin Kelurahan.',
      'Tidak dapat mengakses menu Akun RT/RW, Kelola CSV, maupun Slide Presentasi Admin.',
    ],
    tutorials: [
      {
        number: '01',
        title: 'Amankan Akun & Atur Tampilan',
        summary: 'Atur keamanan akun RW dan tampilan layar.',
        steps: [
          'Klik Ganti PIN di kanan atas untuk mengganti PIN bawaan RW menjadi PIN pribadi Anda.',
          'Klik Warna untuk memilih 4 pilihan warna Tegas atau 4 pilihan warna Soft.',
          'Atur tombol Huruf (Normal / Besar / Sangat Besar) sesuai kebutuhan.',
        ],
      },
      {
        number: '02',
        title: 'Pantau Warga Se-RW & Sisir Per RT',
        summary: 'Periksa pemerataan bantuan dan temukan data bermasalah antar RT di RW Anda.',
        steps: [
          'Buka menu Data Warga. Gunakan pilihan Filter RT untuk berpindah antar RT di wilayah RW Anda.',
          'Gunakan filter Tahun, Program, Kondisi (seperti Desil 1–2 atau Belum Ada Desil), serta tombol Cek Anomali.',
          'Klik Detail & Perbaiki pada warga untuk mengecek rincian 3 kelompok kolom (Identitas, Desil, Bantuan 2024–2027).',
        ],
        actionLabel: 'Buka Data Warga',
        actionTab: 'DATA_PENDUDUK',
      },
      {
        number: '03',
        title: 'Bandingkan Antar RT via Grafik & Unduh Paket RW (.ZIP)',
        summary: 'Siapkan bahan rapat RW dengan cepat dari grafik interaktif dan file laporan per RT.',
        steps: [
          'Buka menu Grafik & Laporan untuk melihat grafik perbandingan antar RT di RW Anda.',
          'Klik salah satu batang grafik RT untuk langsung membuka daftar warga pada RT tersebut.',
          'Klik Analisis Irisan Program untuk mengecek penerima unik tanpa hitung ganda di wilayah RW.',
          'Klik Download Paket RW (Per RT .ZIP) untuk mengunduh arsip berisi rekap RW serta file masing-masing RT.',
        ],
        actionLabel: 'Buka Grafik & Laporan',
        actionTab: 'REKAPITULASI',
      },
      {
        number: '04',
        title: 'Ajukan Koreksi & Pantau Histori Ajuan Wilayah RW',
        summary: 'Koordinasikan perbaikan data dari seluruh RT di RW Anda bersama Admin Kelurahan.',
        steps: [
          'Untuk mengusulkan koreksi data, buka detail warga, ubah kolom yang diperlukan, isi alasan, lalu klik Ajukan Perubahan ke Admin.',
          'Buka menu Status Usulan untuk melihat Nomor Register dan status semua ajuan yang berasal dari RW dan RT di wilayah Anda.',
        ],
        actionLabel: 'Buka Status Usulan',
        actionTab: 'AUDIT',
      },
      {
        number: '05',
        title: 'Koordinasi Aduan Warga Se-RW dengan Asisten SARI',
        summary: 'Pantau aduan warga dari seluruh RT dan dapatkan panduan tindak lanjut.',
        steps: [
          'Buka menu Tanya SARI untuk berkonsultasi mengenai aturan DTSEN maupun bansos.',
          'Pantau daftar tiket pengaduan warga dari seluruh RT di wilayah RW Anda pada panel sebelah kanan.',
        ],
        actionLabel: 'Buka Tanya SARI',
        actionTab: 'CURHAT',
      },
    ],
    faqs: [
      {
        question: 'Apakah Ketua RW bisa memantau ajuan perbaikan data yang dikirim oleh Ketua RT?',
        answer:
          'Ya. Di menu Status Usulan, Ketua RW dapat melihat seluruh histori ajuan beserta Nomor Register dan statusnya untuk semua RT di wilayah RW-nya.',
      },
      {
        question: 'Apa isi file Paket RW (.ZIP)?',
        answer:
          'Paket tersebut berisi ringkasan rekap RW ditambah file CSV terpisah untuk masing-masing RT di RW Anda, sehingga mudah dibagikan ke tiap Ketua RT.',
      },
      {
        question: 'Apakah Ketua RW bisa mereset PIN Ketua RT yang lupa?',
        answer:
          'Pembaruan atau pengaturan ulang PIN akun RT/RW dilakukan terpusat oleh Admin / Operator Kelurahan Mekarsari demi keamanan akses.',
      },
    ],
  },

  ADMIN: {
    role: 'ADMIN',
    title: 'Pedoman Penggunaan Admin / Operator Kelurahan',
    audience: 'Khusus Admin Kelurahan Mekarsari (Akses Penuh RW 01–25 & 99 RT)',
    scopeSummary:
      'Akun Admin memegang kendali penuh atas seluruh data kependudukan Kelurahan Mekarsari, persetujuan perubahan data RT/RW, manajemen 124 akun wilayah, pemantauan Pakta Integritas awal, basis data CSV, serta materi presentasi sosialisasi.',
    flowIntro: 'Alur kerja utama pengelolaan dan persetujuan data di akun Admin:',
    processFlow: [
      {
        step: '1',
        title: 'Cek Ajuan Masuk',
        shortDesc: 'Pantau pengingat oranye-kuning untuk usulan perubahan dari RT/RW.',
        toneClass: 'bg-[#FFF0CC] text-[#613600] border-[#B36B00]',
        iconKey: 'send',
      },
      {
        step: '2',
        title: 'Tinjau Box Ubah',
        shortDesc: 'Klik Hanya Box Diminta Ubah untuk melihat nilai lama vs usulan baru.',
        toneClass: 'bg-[#F8E7CF] text-[#5C2906] border-[#9A4D18]',
        iconKey: 'search',
      },
      {
        step: '3',
        title: 'Setujui / Tolak',
        shortDesc: 'Terapkan perubahan resmi atau tolak dengan catatan perbaikan jelas.',
        toneClass: 'bg-[#DBF3E5] text-[#0B4724] border-[#166A38]',
        iconKey: 'check',
      },
      {
        step: '4',
        title: 'Kelola Akun & CSV',
        shortDesc: 'Atur 124 akun RT/RW, pantau status Pakta awal, atau perbarui CSV induk.',
        toneClass: 'bg-[#DFEEFF] text-[#083870] border-[#1A5699]',
        iconKey: 'users',
      },
      {
        step: '5',
        title: 'Laporan & Presentasi',
        shortDesc: 'Unduh paket .ZIP per RW/RT serta buka slide presentasi sosialisasi.',
        toneClass: 'bg-[#E3E7FC] text-[#1D2973] border-[#3948A6]',
        iconKey: 'chart',
      },
    ],
    storyCards: [
      {
        image: IMG_LOGIN,
        alt: 'Ilustrasi pengamanan akun dengan perisai dan kunci emas',
        stepTag: 'Keamanan',
        title: 'Kelola 124 Akun & Pakta Awal',
        caption: 'Perbarui data/PIN pengurus RW/RT, pantau persetujuan Pakta Integritas penggunaan awal, dan cetak dokumennya.',
        fallbackLabel: 'Kelola Akun & Pakta Awal',
      },
      {
        image: IMG_VERIFY,
        alt: 'Ilustrasi pemeriksaan data warga dengan kaca pembesar dan tanda centang hijau',
        stepTag: 'Verifikasi',
        title: 'Periksa Box Oranye-Kuning',
        caption: 'Setiap kolom yang diminta berubah otomatis diberi tanda mencolok agar Admin cepat dan tepat memeriksa.',
        fallbackLabel: 'Tinjau Box Perubahan',
      },
      {
        image: IMG_APPROVAL,
        alt: 'Ilustrasi dokumen dari rumah warga menuju kantor kelurahan bertanda centang hijau',
        stepTag: 'Persetujuan',
        title: 'Setujui atau Tolak Berdasar Bukti',
        caption: 'Status berubah seketika di akun Ketua RT/RW pengaju lengkap dengan riwayat resmi.',
        fallbackLabel: 'Setujui / Tolak Usulan',
      },
      {
        image: IMG_SARI_REPORT,
        alt: 'Ilustrasi grafik laporan berwarna dan bantuan digital',
        stepTag: 'Pelaporan',
        title: 'Unduhan .ZIP & Slide Presentasi',
        caption: 'Ekspor laporan rapi per RW/RT dan paparkan program lewat slide presentasi interaktif maupun offline.',
        fallbackLabel: 'Laporan & Presentasi',
      },
    ],
    canDo: [
      'Melihat, mencari, dan menyunting data seluruh warga dari RW 01 hingga RW 25 beserta data anomali.',
      'Meninjau, menyetujui, atau menolak usulan perubahan data dari Ketua RT/RW (dilengkapi penanda box oranye-kuning).',
      'Mengelola daftar 25 akun Ketua RW dan 99 akun Ketua RT, memantau status Pakta Integritas penggunaan awal, serta mengunduh arsip cetaknya.',
      'Mengunduh data terfilter, rekap satu kelurahan, dan paket .ZIP per RW dengan file terpisah tiap RT.',
      'Mengunggah database CSV baru, mengosongkan sementara, atau memulihkan database resmi Mekarsari.',
      'Mengakses menu Presentasi Sosialisasi Program Inovasi (eksklusif hanya untuk Admin).',
    ],
    cannotDo: [
      'Setiap pembaruan data langsung oleh Admin tetap wajib mencantumkan alasan agar terekam di Catatan Perubahan Resmi.',
      'Pengosongan atau pemulihan CSV induk memerlukan verifikasi ulang PIN Admin dan kata konfirmasi tertulis.',
    ],
    tutorials: [
      {
        number: '01',
        title: 'Tinjau & Setujui Box Perubahan dari Ketua RT/RW',
        summary: 'Kenali penanda khusus agar usulan koreksi dari RT/RW dapat diproses cepat tanpa salah kolom.',
        steps: [
          'Perhatikan pengingat di bagian atas atau buka tab Ajuan Perubahan. Baris dan kartu usulan yang menunggu ditandai aksen oranye-kuning beserta Nomor Register.',
          'Klik Detail & Box Warga / Tinjau Box Ubah untuk memeriksa warga terkait.',
          'Di dalam Detail Warga, kolom yang diminta ubah ditandai bingkai oranye-kuning bertuliskan DIMINTA UBAH. Gunakan tombol Hanya Box Diminta Ubah agar fokus.',
          'Klik Setujui & Terapkan untuk memberlakukan perubahan ke data resmi, atau isi catatan lalu klik Tolak Usulan.',
        ],
        actionLabel: 'Buka Ajuan Perubahan',
        actionTab: 'AUDIT',
      },
      {
        number: '02',
        title: 'Edit Data Langsung & Pantau Catatan Resmi',
        summary: 'Admin dapat langsung memperbarui data warga hasil verifikasi kantor kelurahan.',
        steps: [
          'Buka warga melalui tab Data Penduduk, ubah kolom yang diperlukan, isi Alasan Pembaruan Data, lalu klik Simpan Pembaruan Data.',
          'Seluruh perubahan langsung tersimpan dan tercatat rapi di bagian Catatan Perubahan Data Warga Resmi.',
        ],
        actionLabel: 'Buka Data Penduduk',
        actionTab: 'DATA_PENDUDUK',
      },
      {
        number: '03',
        title: 'Rekapitulasi Kelurahan, Irisan & Unduh Paket Per RW',
        summary: 'Buat laporan terfilter per RW, per RT, hingga satu kelurahan secara otomatis.',
        steps: [
          'Buka menu Rekapitulasi untuk melihat grafik seluruh RW 01–25. Klik batang grafik RW untuk menelusuri warganya.',
          'Gunakan panel Menu Download & Filter Admin untuk menyaring tahun, program, kondisi, dan wilayah sebelum mengunduh.',
          'Pilih Semua RW atau RW tertentu lalu klik Download Paket Per RW (.ZIP) untuk menghasilkan folder RW dengan file masing-masing RT.',
          'Gunakan tombol Tampilkan Analisis Irisan Program untuk mendapatkan angka penerima unik tanpa hitung ganda.',
        ],
        actionLabel: 'Buka Rekapitulasi',
        actionTab: 'REKAPITULASI',
      },
      {
        number: '04',
        title: 'Kelola Daftar, PIN & Pakta Awal 125 Akun',
        summary: 'Perbarui data pengurus bila ada pergantian Ketua RW/RT, reset akun agar menyetujui ulang Pakta awal, atau cetak arsip.',
        steps: [
          'Buka menu Akun RT/RW untuk melihat seluruh 25 akun Ketua RW dan 99 akun Ketua RT beserta status Pakta Integritas awal.',
          'Cari kode wilayah atau nama pejabat, lalu klik Ubah Akun untuk memperbarui nama, jabatan, nomor HP, atau PIN.',
          'Saat ada pergantian pengurus, gunakan Reset & Minta Pakta Ulang agar pejabat baru menyetujui Pakta Integritas saat login pertama.',
        ],
        actionLabel: 'Buka Akun RT/RW',
        actionTab: 'ACCOUNTS',
      },
      {
        number: '05',
        title: 'Kelola Database CSV Induk',
        summary: 'Unggah pembaruan data DTSEN/Kependudukan berkala atau pulihkan database resmi.',
        steps: [
          'Pada menu Data Penduduk, klik tombol Kelola CSV.',
          'Pilih Unggah CSV Baru untuk mengganti data aktif dengan file CSV terbaru, atau Pulihkan Database Resmi bila diperlukan.',
          'Demi keamanan, aksi Kosongkan dan Pulihkan memerlukan PIN Admin serta mengetik kata konfirmasi.',
        ],
        actionLabel: 'Buka Data Penduduk',
        actionTab: 'DATA_PENDUDUK',
      },
      {
        number: '06',
        title: 'Gunakan Slide Presentasi Sosialisasi (Khusus Admin)',
        summary: 'Paparkan program inovasi SAWARGA SEJAHTERA pada rapat kelurahan atau forum RW/RT.',
        steps: [
          'Buka menu Presentasi (hanya muncul pada akun Admin).',
          'Gunakan tombol Layar Penuh dan Tampilkan Naskah sebagai panduan bicara tiap slide.',
          'Klik Unduh Slide (.HTML) untuk membawa salinan presentasi offline atau Cetak / PDF untuk bahan paparan.',
        ],
        actionLabel: 'Buka Slide Presentasi',
        actionTab: 'PRESENTASI',
      },
    ],
    faqs: [
      {
        question: 'Apakah Ketua RT atau Ketua RW bisa membuka slide presentasi?',
        answer:
          'Tidak. Menu Presentasi dibatasi khusus hanya untuk akun Admin Kelurahan setelah masuk.',
      },
      {
        question: 'Bagaimana cara melihat dengan cepat kolom apa saja yang diminta diubah oleh RT/RW?',
        answer:
          'Di Detail Warga, sistem otomatis menandai box kolom terkait dengan bingkai oranye-kuning bertuliskan DIMINTA UBAH dan menyediakan tombol filter Hanya Box Diminta Ubah.',
      },
      {
        question: 'Apakah riwayat perubahan data yang disetujui tetap tersimpan jika dilihat kembali?',
        answer:
          'Ya. Setiap ajuan yang disetujui terekam di Histori Ajuan Perubahan sekaligus masuk ke Catatan Perubahan Data Warga Resmi beserta Nomor Register, nama pengaju, dan nama Admin penyetuju.',
      },
    ],
  },
};

interface GuideViewProps {
  userRole: UserRole;
  kodeWilayah: string;
  onNavigateTab: (tab: PortalTabTarget) => void;
}

export const GuideView: React.FC<GuideViewProps> = ({
  userRole,
  kodeWilayah,
  onNavigateTab,
}) => {
  const availableRoles: UserRole[] = useMemo(() => {
    if (userRole === 'ADMIN') return ['ADMIN', 'RW', 'RT'];
    if (userRole === 'RW') return ['RW', 'RT'];
    return ['RT'];
  }, [userRole]);

  const [selectedRole, setSelectedRole] = useState<UserRole>(userRole);
  const activeGuide = ROLE_GUIDES[availableRoles.includes(selectedRole) ? selectedRole : userRole];

  return (
    <div className="space-y-5">
      {/* Header & Role Selector */}
      <div className="bg-app-surface border border-app-border rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-lg sm:text-xl font-bold text-app-primary flex flex-wrap items-center gap-2.5">
              <SawargaLogo size={52} />
              <BookOpen className="w-5 h-5 text-app-accent shrink-0 hidden sm:block" />
              <span>Pedoman Penggunaan</span>
              <SawargaTitle variant="artistic" />
            </h2>
            <p className="text-sm font-medium text-app-text max-w-3xl leading-relaxed">
              <span className="font-extrabold text-[#0F47A8]">S</span>arana{' '}
              <span className="font-extrabold text-[#C61D3A]">A</span>kses{' '}
              <span className="font-extrabold text-[#0B7A3A]">Warga</span> Menuju{' '}
              <span className="font-extrabold text-[#B56500]">Sejahtera</span> — panduan penggunaan untuk akun <strong className="font-mono text-app-primary">{kodeWilayah}</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="print:hidden inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            <Printer className="w-4 h-4" />
            Cetak / Simpan PDF Pedoman
          </button>
        </div>

        {availableRoles.length > 1 && (
          <div className="print:hidden pt-3 border-t border-app-border-soft flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-medium text-app-muted mr-1">Pilih Pedoman:</span>
            {availableRoles.map((r) => {
              const label =
                r === 'ADMIN'
                  ? 'Admin Kelurahan'
                  : r === 'RW'
                  ? 'Ketua RW'
                  : 'Ketua RT';
              const active = activeGuide.role === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedRole(r)}
                  className={`px-4 py-2.5 text-sm font-bold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] ${
                    active
                      ? 'bg-app-primary text-white border-app-primary'
                      : 'bg-app-input text-app-text border-app-border hover:bg-app-hover'
                  }`}
                >
                  {label}
                  {r === userRole ? ' (Peran Anda)' : ''}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Visual Process Flow (Alur Proses Utama) */}
      <section className="bg-app-surface border border-app-border rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-extrabold text-app-primary">
            Alur Proses Penggunaan ({activeGuide.role === 'ADMIN' ? 'Admin Kelurahan' : `Ketua ${activeGuide.role}`})
          </h3>
          <p className="text-sm text-app-muted">{activeGuide.flowIntro}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-stretch">
          {activeGuide.processFlow.map((node, idx) => (
            <div key={node.step} className="relative flex flex-col">
              <div
                className={`flex-1 rounded-2xl border-2 p-4 flex flex-col gap-2.5 ${node.toneClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="w-7 h-7 rounded-full bg-white/90 border border-current/25 font-mono text-xs font-extrabold flex items-center justify-center shrink-0">
                    {node.step}
                  </span>
                  <div className="opacity-90">{renderFlowIcon(node.iconKey)}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-extrabold leading-snug">{node.title}</div>
                  <p className="text-xs leading-relaxed opacity-90">{node.shortDesc}</p>
                </div>
              </div>

              {idx < activeGuide.processFlow.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-app-surface border border-app-border text-app-primary items-center justify-center shadow-xs"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Friendly Visual Storyboard Illustrations */}
      <section className="space-y-3">
        <div className="px-1">
          <h3 className="text-base sm:text-lg font-extrabold text-app-primary">
            Panduan Cara Kerja Aplikasi
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {activeGuide.storyCards.map((card) => (
            <article
              key={card.title}
              className="bg-app-surface border border-app-border rounded-2xl overflow-hidden flex flex-col shadow-2xs"
            >
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-app-border-soft bg-app-alt">
                <SafeGuideImage
                  src={card.image}
                  alt={card.alt}
                  fallbackLabel={card.fallbackLabel}
                />
              </div>
              <div className="p-4 space-y-1.5 flex-1 flex flex-col">
                <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-app-accent">
                  {card.stepTag}
                </span>
                <h4 className="text-sm sm:text-base font-extrabold text-app-primary leading-snug">
                  {card.title}
                </h4>
                <p className="text-xs sm:text-sm text-app-muted leading-relaxed">
                  {card.caption}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Role Scope & Capabilities Overview */}
      <div className="bg-app-surface border border-app-border rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-app-border-soft">
          <div>
            <h3 className="text-lg font-bold text-app-primary">{activeGuide.title}</h3>
            <p className="text-sm text-app-muted mt-0.5">{activeGuide.audience}</p>
          </div>
          <span className="text-sm font-mono font-semibold text-app-primary">
            Hak Akses: {activeGuide.role}
          </span>
        </div>

        <p className="text-sm sm:text-base text-app-text leading-relaxed">
          {activeGuide.scopeSummary}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="p-5 bg-[#E0F5E9] border-2 border-[#166A38] rounded-xl space-y-3">
            <div className="text-sm font-extrabold text-[#0B4724] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              Hal yang Dapat Dilakukan
            </div>
            <ul className="space-y-2.5">
              {activeGuide.canDo.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-app-text leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#1B7A43] shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-5 bg-app-alt border border-app-border rounded-xl space-y-3">
            <div className="text-sm font-bold text-app-primary flex items-center gap-2">
              {activeGuide.role === 'ADMIN' ? (
                <FileSignature className="w-5 h-5 shrink-0" />
              ) : (
                <Lock className="w-5 h-5 shrink-0" />
              )}
              Batasan Akses &amp; Keamanan
            </div>
            <ul className="space-y-2.5">
              {activeGuide.cannotDo.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-app-muted leading-relaxed">
                  <span aria-hidden="true" className="font-bold text-app-primary mt-0.5">
                    ·
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Step-by-step Easy Tutorials */}
      <div className="space-y-3.5">
        <h3 className="text-base sm:text-lg font-extrabold text-app-primary px-1">
          Rincian Langkah demi Langkah ({activeGuide.tutorials.length} Bagian)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeGuide.tutorials.map((tut) => (
            <div
              key={tut.number}
              className="bg-app-surface border border-app-border rounded-2xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="text-xs font-mono font-bold text-app-accent tabular-nums">
                    Bagian {tut.number}
                  </div>
                  <h4 className="text-base sm:text-lg font-bold text-app-text">{tut.title}</h4>
                  <p className="text-sm text-app-muted leading-relaxed">{tut.summary}</p>
                </div>

                <ol className="space-y-2 pt-3 border-t border-app-border-soft">
                  {tut.steps.map((st, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-app-text leading-relaxed">
                      <span className="font-mono font-bold text-app-primary tabular-nums shrink-0">
                        {idx + 1}.
                      </span>
                      <span>{st}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {tut.actionLabel && tut.actionTab && (
                <div className="print:hidden pt-3 border-t border-app-border-soft flex justify-end">
                  <button
                    type="button"
                    onClick={() => onNavigateTab(tut.actionTab!)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-app-primary bg-app-alt hover:bg-app-hover border border-app-border rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
                  >
                    {tut.actionLabel}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Role-Specific FAQs */}
      <div className="bg-app-surface border border-app-border rounded-2xl p-6 space-y-4">
        <h3 className="text-base sm:text-lg font-extrabold text-app-primary flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-app-accent shrink-0" />
          Pertanyaan yang Sering Ditanyakan
        </h3>
        <div className="divide-y divide-app-border-soft">
          {activeGuide.faqs.map((faq) => (
            <div key={faq.question} className="py-3.5 first:pt-1 last:pb-1 space-y-1.5">
              <div className="text-sm sm:text-base font-bold text-app-text">{faq.question}</div>
              <p className="text-sm text-app-muted leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
