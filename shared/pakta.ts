import type { TerritoryAccount } from './types.ts';

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTerritoryScope(acc: Pick<TerritoryAccount, 'role' | 'rw' | 'rt'>): string {
  if (acc.role === 'ADMIN') {
    return 'Seluruh Wilayah Kelurahan Mekarsari (RW 01 – RW 25 / 99 RT)';
  }
  if (acc.role === 'RW') {
    return `Wilayah RW ${acc.rw} Kelurahan Mekarsari, Kota Banjar`;
  }
  return `Wilayah RT ${acc.rt} / RW ${acc.rw} Kelurahan Mekarsari, Kota Banjar`;
}

function formatRoleLabel(acc: Pick<TerritoryAccount, 'role'>): string {
  if (acc.role === 'ADMIN') return 'Admin / Operator Kelurahan Mekarsari';
  if (acc.role === 'RW') return 'Ketua Rukun Warga (RW)';
  return 'Ketua Rukun Tetangga (RT)';
}

function formatAcceptedDate(iso?: string): string {
  if (!iso) return 'Belum tercatat (menunggu persetujuan penggunaan awal)';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function buildSinglePaktaPageHtml(
  acc: Pick<TerritoryAccount, 'kodeWilayah' | 'role' | 'rw' | 'rt' | 'nama' | 'noHp' | 'jabatan' | 'paktaAcceptedAt'>,
  printedDateLabel: string,
  pageIndex: number,
  totalPages: number
): string {
  const roleSpecificClause =
    acc.role === 'ADMIN'
      ? 'Menjalankan kewenangan persetujuan atau penolakan usulan perubahan data RT/RW, pengelolaan akun wilayah, serta pengelolaan basis data induk secara objektif, transparan, dan dapat dipertanggungjawabkan.'
      : 'Mematuhi tata kelola pengajuan perubahan data melalui Nomor Register resmi dan hanya menggunakan hasil verifikasi lapangan serta dokumen kependudukan yang sah untuk diusulkan kepada Admin Kelurahan.';

  return `<article class="pakta-page">
    <header class="kop">
      <div class="kop-instansi">PEMERINTAH KOTA BANJAR</div>
      <div class="kop-kec">KECAMATAN BANJAR · KELURAHAN MEKARSARI</div>
      <div class="kop-alamat">Portal Data Kependudukan &amp; Bantuan Sosial Terpadu — SAWARGA SEJAHTERA</div>
    </header>

    <div class="judul-blok">
      <h1>PAKTA INTEGRITAS</h1>
      <div class="subjudul">PERNYATAAN PENGGUNAAN AWAL — KEAMANAN &amp; PENGELOLAAN DATA SAWARGA SEJAHTERA</div>
      <div class="nomor-kode">Kode Akses Pengguna: <span class="mono">${escapeHtml(acc.kodeWilayah)}</span></div>
    </div>

    <p class="pembuka">Saya yang bertanda tangan di bawah ini:</p>

    <table class="identitas-table">
      <tr>
        <td class="lbl">Nama Lengkap</td>
        <td class="sep">:</td>
        <td class="val"><strong>${escapeHtml(acc.nama)}</strong></td>
      </tr>
      <tr>
        <td class="lbl">Jabatan</td>
        <td class="sep">:</td>
        <td class="val">${escapeHtml(acc.jabatan)}</td>
      </tr>
      <tr>
        <td class="lbl">Tingkatan Hak Akses</td>
        <td class="sep">:</td>
        <td class="val">${escapeHtml(formatRoleLabel(acc))}</td>
      </tr>
      <tr>
        <td class="lbl">Kode Wilayah Akun</td>
        <td class="sep">:</td>
        <td class="val mono">${escapeHtml(acc.kodeWilayah)}</td>
      </tr>
      <tr>
        <td class="lbl">Wilayah Tugas</td>
        <td class="sep">:</td>
        <td class="val">${escapeHtml(formatTerritoryScope(acc))}</td>
      </tr>
      <tr>
        <td class="lbl">Nomor HP / Kontak</td>
        <td class="sep">:</td>
        <td class="val mono">${escapeHtml(acc.noHp || '-')}</td>
      </tr>
      <tr>
        <td class="lbl">Persetujuan Penggunaan Awal</td>
        <td class="sep">:</td>
        <td class="val">${escapeHtml(formatAcceptedDate(acc.paktaAcceptedAt))}</td>
      </tr>
    </table>

    <p class="intro-pernyataan">
      Sebagai syarat satu kali pada saat pertama kali menggunakan aplikasi <strong>SAWARGA SEJAHTERA</strong> (Sarana Akses Warga Menuju Sejahtera) di lingkungan Pemerintah Kelurahan Mekarsari, dengan ini saya menyatakan kesediaan bertanggung jawab penuh terhadap keamanan dan pengelolaan data sebagaimana mestinya serta tidak menyalahgunakannya:
    </p>

    <ol class="butir-list">
      <li>
        <strong>Menjaga Kerahasiaan Data Pribadi Warga:</strong> Melindungi kerahasiaan seluruh data kependudukan termasuk NIK, Nomor KK, alamat, peringkat Desil, status DTSEN, riwayat program bantuan sosial, serta pengaduan warga, dan tidak membocorkan, menyebarluaskan, atau menggandakan data untuk kepentingan di luar tugas pelayanan kelurahan.
      </li>
      <li>
        <strong>Menggunakan Akses Sesuai Kewenangan Wilayah:</strong> Menggunakan akun dan hak akses (<span class="mono">${escapeHtml(acc.kodeWilayah)}</span>) hanya untuk keperluan pendataan, verifikasi kesejahteraan, dan pelayanan bantuan sosial di wilayah tugas yang ditetapkan.
      </li>
      <li>
        <strong>Mengamankan Kredensial &amp; PIN Masuk:</strong> Menjaga kerahasiaan PIN pribadi, segera mengganti PIN standar setelah menerima akses, serta tidak meminjamkan atau memindahtangankan akun kepada pihak lain yang tidak berwenang.
      </li>
      <li>
        <strong>Menjamin Kejujuran &amp; Akurasi Pengolahan Data:</strong> ${escapeHtml(roleSpecificClause)}
      </li>
      <li>
        <strong>Menghindari Penyalahgunaan &amp; Manipulasi:</strong> Tidak melakukan manipulasi data, penghapusan, maupun pengubahan status penerima bantuan sosial secara melawan hukum demi keuntungan pribadi, keluarga, maupun kelompok tertentu.
      </li>
      <li>
        <strong>Kesiapan Menerima Sanksi:</strong> Apabila di kemudian hari saya terbukti melanggar pernyataan dalam Pakta Integritas ini, saya bersedia menerima pencabutan hak akses aplikasi serta sanksi administratif maupun hukum sesuai ketentuan peraturan perundang-undangan yang berlaku.
      </li>
    </ol>

    <p class="penutup">
      Demikian Pakta Integritas penggunaan awal ini saya buat dan setujui dalam keadaan sadar tanpa paksaan dari pihak mana pun sebagai bentuk pertanggungjawaban atas keamanan, pengelolaan, dan penggunaan data aplikasi SAWARGA SEJAHTERA sebagaimana mestinya.
    </p>

    <div class="ttd-grid">
      <div class="ttd-col">
        <div class="ttd-role">Mengetahui,</div>
        <div class="ttd-jabatan">Lurah Mekarsari</div>
        <div class="ttd-space"></div>
        <div class="ttd-nama">( .................................................... )</div>
        <div class="ttd-nip">NIP. ..............................................</div>
      </div>

      <div class="ttd-col">
        <div class="ttd-role">Banjar, ${escapeHtml(printedDateLabel)}</div>
        <div class="ttd-jabatan">Yang Menyatakan,</div>
        <div class="materai-box">Materai<br/>Rp 10.000</div>
        <div class="ttd-nama">${escapeHtml(acc.nama)}</div>
        <div class="ttd-nip">${escapeHtml(acc.jabatan)} · ${escapeHtml(acc.kodeWilayah)}</div>
      </div>
    </div>

    <footer class="doc-footer">
      <span>Dokumen Pertanggungjawaban Resmi · Aplikasi SAWARGA SEJAHTERA Kelurahan Mekarsari</span>
      <span class="mono">Lembar ${pageIndex + 1} dari ${totalPages}</span>
    </footer>
  </article>`;
}

export function buildPaktaIntegritasDocumentHtml(
  accounts: Array<Pick<TerritoryAccount, 'kodeWilayah' | 'role' | 'rw' | 'rt' | 'nama' | 'noHp' | 'jabatan' | 'paktaAcceptedAt'>>,
  titleLabel: string
): string {
  const printedDateLabel = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const pagesHtml = accounts
    .map((acc, idx) => buildSinglePaktaPageHtml(acc, printedDateLabel, idx, accounts.length))
    .join('\n');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(titleLabel)} — SAWARGA SEJAHTERA</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Times New Roman", Georgia, serif;
      background: #E6F1FC;
      color: #111827;
      line-height: 1.42;
    }
    .toolbar {
      font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
      background: #F8FBFF;
      border-bottom: 1px solid #C7DBF0;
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
    .toolbar-info { font-size: 13px; color: #16324F; }
    .toolbar-info strong { color: #164B7E; }
    .btn-print {
      font: inherit;
      font-size: 12px;
      font-weight: 700;
      background: #164B7E;
      color: #FFFFFF;
      border: none;
      border-radius: 8px;
      padding: 8px 16px;
      cursor: pointer;
    }
    .pages-wrap {
      max-width: 840px;
      margin: 24px auto;
      padding: 0 16px 40px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .pakta-page {
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      padding: 36px 44px;
      box-shadow: 0 6px 20px rgba(15, 23, 42, 0.08);
    }
    .kop {
      text-align: center;
      border-bottom: 3px double #0F172A;
      padding-bottom: 10px;
      margin-bottom: 18px;
    }
    .kop-instansi { font-size: 14px; font-weight: 700; letter-spacing: 0.06em; }
    .kop-kec { font-size: 16px; font-weight: 700; letter-spacing: 0.04em; margin-top: 2px; }
    .kop-alamat { font-size: 11px; color: #334155; margin-top: 3px; font-family: system-ui, sans-serif; }
    .judul-blok { text-align: center; margin-bottom: 16px; }
    .judul-blok h1 {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-decoration: underline;
    }
    .subjudul {
      margin-top: 4px;
      font-size: 11.5px;
      font-weight: 700;
      color: #1E293B;
    }
    .nomor-kode {
      margin-top: 4px;
      font-size: 11px;
      color: #475569;
      font-family: system-ui, sans-serif;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, monospace; font-weight: 600; }
    .pembuka { margin: 0 0 8px 0; font-size: 13px; }
    .identitas-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
      font-size: 12.5px;
    }
    .identitas-table td { padding: 2.5px 4px; vertical-align: top; }
    .identitas-table td.lbl { width: 175px; }
    .identitas-table td.sep { width: 14px; text-align: center; }
    .intro-pernyataan { margin: 0 0 10px 0; font-size: 12.5px; text-align: justify; }
    .butir-list {
      margin: 0 0 12px 0;
      padding-left: 20px;
      font-size: 12px;
      text-align: justify;
    }
    .butir-list li { margin-bottom: 6px; }
    .penutup { margin: 0 0 18px 0; font-size: 12.5px; text-align: justify; }
    .ttd-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 28px;
      margin-top: 12px;
      font-size: 12.5px;
      text-align: center;
    }
    .ttd-col { display: flex; flex-direction: column; align-items: center; }
    .ttd-jabatan { font-weight: 700; margin-top: 2px; }
    .ttd-space { height: 74px; }
    .materai-box {
      width: 92px;
      height: 46px;
      border: 1px dashed #64748B;
      margin: 14px 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      color: #475569;
      font-family: system-ui, sans-serif;
    }
    .ttd-nama { font-weight: 700; text-decoration: underline; }
    .ttd-nip { font-size: 11px; color: #334155; margin-top: 2px; }
    .doc-footer {
      margin-top: 18px;
      padding-top: 8px;
      border-top: 1px solid #E2E8F0;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #64748B;
      font-family: system-ui, sans-serif;
    }
    @page {
      size: A4 portrait;
      margin: 12mm 14mm;
    }
    @media print {
      body { background: #FFFFFF; }
      .toolbar { display: none; }
      .pages-wrap { max-width: none; margin: 0; padding: 0; gap: 0; }
      .pakta-page {
        border: none;
        box-shadow: none;
        padding: 4px 6px;
        page-break-after: always;
        break-after: page;
      }
      .pakta-page:last-child {
        page-break-after: auto;
        break-after: auto;
      }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div class="toolbar-info">
      <strong>${escapeHtml(titleLabel)}</strong> · Total ${accounts.length} lembar Pakta Integritas siap cetak (1 pengguna per halaman A4)
    </div>
    <button type="button" class="btn-print" onclick="window.print()">Cetak Semua / Simpan ke PDF</button>
  </div>
  <main class="pages-wrap">
    ${pagesHtml}
  </main>
</body>
</html>`;
}
