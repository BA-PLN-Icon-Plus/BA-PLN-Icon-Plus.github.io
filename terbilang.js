/**
 * Utilitas tanggal & angka terbilang Bahasa Indonesia
 * untuk format resmi Berita Acara PLN Icon Plus.
 */
(function (globalScope) {
  const NAMA_HARI = [
    'Minggu',
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
    'Sabtu',
  ];

  const NAMA_BULAN = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];

  const SATUAN = [
    '',
    'satu',
    'dua',
    'tiga',
    'empat',
    'lima',
    'enam',
    'tujuh',
    'delapan',
    'sembilan',
    'sepuluh',
    'sebelas',
  ];

  /**
   * Parse tanggal YYYY-MM-DD secara lokal tanpa pergeseran timezone UTC.
   * @param {string} dateStr
   * @returns {Date|null}
   */
  function parseLocalDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }
    return date;
  }

  /**
   * Mengonversi angka bulat non-negatif menjadi teks terbilang huruf kecil.
   * @param {number} num
   * @returns {string}
   */
  function angkaTerbilangRaw(num) {
    const n = Math.floor(Math.abs(Number(num) || 0));
    if (n === 0) return 'nol';
    if (n < 12) return SATUAN[n];
    if (n < 20) return `${SATUAN[n - 10]} belas`;
    if (n < 100) {
      const tens = Math.floor(n / 10);
      const rest = n % 10;
      return rest ? `${SATUAN[tens]} puluh ${SATUAN[rest]}` : `${SATUAN[tens]} puluh`;
    }
    if (n < 200) {
      const rest = n % 100;
      return rest ? `seratus ${angkaTerbilangRaw(rest)}` : 'seratus';
    }
    if (n < 1000) {
      const hundreds = Math.floor(n / 100);
      const rest = n % 100;
      return rest
        ? `${SATUAN[hundreds]} ratus ${angkaTerbilangRaw(rest)}`
        : `${SATUAN[hundreds]} ratus`;
    }
    if (n < 2000) {
      const rest = n % 1000;
      return rest ? `seribu ${angkaTerbilangRaw(rest)}` : 'seribu';
    }
    if (n < 1000000) {
      const thousands = Math.floor(n / 1000);
      const rest = n % 1000;
      return rest
        ? `${angkaTerbilangRaw(thousands)} ribu ${angkaTerbilangRaw(rest)}`
        : `${angkaTerbilangRaw(thousands)} ribu`;
    }
    if (n < 1000000000) {
      const millions = Math.floor(n / 1000000);
      const rest = n % 1000000;
      return rest
        ? `${angkaTerbilangRaw(millions)} juta ${angkaTerbilangRaw(rest)}`
        : `${angkaTerbilangRaw(millions)} juta`;
    }
    return String(n);
  }

  function angkaTerbilang(num) {
    return angkaTerbilangRaw(num).replace(/\s+/g, ' ').trim();
  }

  function toTitleCase(text) {
    return String(text || '')
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  function pad2(num) {
    return String(num).padStart(2, '0');
  }

  /**
   * Format tanggal panjang Indonesia: "23 September 2026"
   * @param {string} dateStr
   * @returns {string}
   */
  function formatTanggalPanjang(dateStr) {
    const date = parseLocalDate(dateStr);
    if (!date) return '-';
    return `${date.getDate()} ${NAMA_BULAN[date.getMonth()]} ${date.getFullYear()}`;
  }

  /**
   * Format tanggal numerik DD-MM-YYYY: "23-09-2026"
   * @param {string} dateStr
   * @returns {string}
   */
  function formatTanggalNumeric(dateStr) {
    const date = parseLocalDate(dateStr);
    if (!date) return '--';
    return `${pad2(date.getDate())}-${pad2(date.getMonth() + 1)}-${date.getFullYear()}`;
  }

  /**
   * Format kalimat pembuka BA resmi:
   * "Rabu tanggal Dua Puluh Tiga bulan September tahun Dua Ribu Dua Puluh Enam (23-09-2026)"
   * @param {string} dateStr
   * @returns {string}
   */
  function formatTanggalTerbilangLengkap(dateStr) {
    const date = parseLocalDate(dateStr);
    if (!date) {
      return '[Hari] tanggal [Tanggal Terbilang] bulan [Bulan] tahun [Tahun Terbilang] (DD-MM-YYYY)';
    }
    const namaHari = NAMA_HARI[date.getDay()];
    const tglTerbilang = toTitleCase(angkaTerbilang(date.getDate()));
    const namaBulan = NAMA_BULAN[date.getMonth()];
    const tahunTerbilang = toTitleCase(angkaTerbilang(date.getFullYear()));
    const numeric = formatTanggalNumeric(dateStr);

    return `${namaHari} tanggal ${tglTerbilang} bulan ${namaBulan} tahun ${tahunTerbilang} (${numeric})`;
  }

  /**
   * Menghitung selisih hari kalender antara jadwal selesai dan tanggal realisasi.
   * @param {string} jadwalStr
   * @param {string} realisasiStr
   * @returns {{ valid: boolean, terlambat: boolean, hari: number, hariTerbilang: string, pernyataan: string }}
   */
  function hitungKeterlambatan(jadwalStr, realisasiStr) {
    const jadwal = parseLocalDate(jadwalStr);
    const realisasi = parseLocalDate(realisasiStr);

    if (!jadwal || !realisasi) {
      return {
        valid: false,
        terlambat: false,
        hari: 0,
        hariTerbilang: 'nol',
        pernyataan: 'serta tidak mengalami keterlambatan selama 0 (nol) hari kalender.',
      };
    }

    const utcJadwal = Date.UTC(jadwal.getFullYear(), jadwal.getMonth(), jadwal.getDate());
    const utcRealisasi = Date.UTC(
      realisasi.getFullYear(),
      realisasi.getMonth(),
      realisasi.getDate()
    );
    const diffDays = Math.round((utcRealisasi - utcJadwal) / 86400000);

    if (diffDays <= 0) {
      return {
        valid: true,
        terlambat: false,
        hari: 0,
        hariTerbilang: 'nol',
        pernyataan: 'serta tidak mengalami keterlambatan selama 0 (nol) hari kalender.',
      };
    }

    const hariTerbilang = angkaTerbilang(diffDays);
    return {
      valid: true,
      terlambat: true,
      hari: diffDays,
      hariTerbilang,
      pernyataan: `serta mengalami keterlambatan selama ${diffDays} (${hariTerbilang}) hari kalender.`,
    };
  }

  const api = {
    parseLocalDate,
    angkaTerbilang,
    toTitleCase,
    formatTanggalPanjang,
    formatTanggalNumeric,
    formatTanggalTerbilangLengkap,
    hitungKeterlambatan,
  };

  globalScope.BATerbilang = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
