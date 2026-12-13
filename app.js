/**
 * Aplikasi Portal Pengisian Biodata & Live Preview BA(ST/PS) PLN Icon Plus
 * Tahap Uji Coba — Terhubung dengan n8n Cloud (Claude AI + PDF.co + Bot Telegram + Transactional Email)
 */
(function () {
  const TB = window.BATerbilang;
  const STORAGE_HISTORY_KEY = 'ba_generator_history_v1';
  const N8N_PROD_WEBHOOK = 'https://buatfile.app.n8n.cloud/webhook/ba-submission';

  const DEFAULT_PIHAK_1 = {
    nama: 'Hasti Triana Putri',
    jabatan: 'Manager Penjualan dan Kemitraan PLN Mobile',
    alamat: 'Jl. KH. Abdul Rochim No. 1 Kuningan Barat, Mampang Jakarta Selatan 12710',
    perusahaan: 'PT Indonesia Comnets Plus',
  };

  const SAMPLE_DATA = {
    jenis_ba: 'BAST',
    nomor_urut_ba: '40197',
    kode_klasifikasi: 'BA/AGA.02.01/IC010205',
    tahun_surat: '2026',
    nama_pekerjaan:
      'Produksi dan Penayangan Filler Tausiah Islami dan Program Dialog Bersama PLN Mobile',
    no_sp2k: '4500028901',
    persentase_pembayaran: '100%',
    jadwal_selesai: '2026-10-27',
    tanggal_realisasi: '2026-09-23',
    sanksi_persen: '0%',
    nama_pelaksana: 'PT Sinergi Makmur Komunika',
    pihak2_nama: 'Adam Nasrullah',
    pihak2_jabatan: 'Direktur',
    pihak2_alamat:
      'South Quarter Tower A, Lt. 18th Unit D-G Jl. R.A Kartini Kav. 8 Kel. Cilandak Barat, Kec. Cilandak Jakarta Selatan DKI Jakarta',
    email_user: 'mitatioayik@gmail.com',
  };

  const state = {
    lampiranItems: [
      { id: 'lamp-1', text: '', checked: true, isAutoFirst: true },
      { id: 'lamp-2', text: 'Dokumentasi Pekerjaan', checked: true, isAutoFirst: false },
    ],
    sanksiManuallyEdited: false,
    settings: {
      mode: 'live',
      webhookUrl: N8N_PROD_WEBHOOK,
      apiToken: '',
    },
    history: [],
    activeSubmission: null,
  };

  // Helper DOM
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    const container = $('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  function generateUUID() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function generateTrackingId(jenisBa) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${jenisBa || 'BA'}-${y}${m}${d}-${rand}`;
  }

  function getJenisBa() {
    return $('jenisBAPS').checked ? 'BAPS' : 'BAST';
  }

  function getJenisLabels(jenisBa) {
    if (jenisBa === 'BAPS') {
      return {
        titleUpper: 'BERITA ACARA PEKERJAAN SELESAI',
        syaratPrefix: 'Berita Acara Pekerjaan Selesai (BAPS)',
      };
    }
    return {
      titleUpper: 'BERITA ACARA SERAH TERIMA',
      syaratPrefix: 'Berita Acara Serah Terima (BAST)',
    };
  }

  function readFormValues() {
    const jenisBa = getJenisBa();
    const realisasiVal = $('tanggalRealisasi').value;
    const tanggalBaVal = $('tanggalBa').value || realisasiVal;
    const tahunSurat = $('tahunSurat').value || '2026';

    return {
      jenis_ba: jenisBa,
      nomor_urut_ba: $('nomorUrutBa').value.trim(),
      kode_klasifikasi: $('kodeKlasifikasi').value.trim() || 'BA/AGA.02.01/IC010205',
      tahun_surat: tahunSurat,
      nama_pekerjaan: $('namaPekerjaan').value.trim(),
      no_sp2k: $('noSp2k').value.trim(),
      no_po_sap: $('noPoSap').value.trim(),
      no_perjanjian: $('noPerjanjian').value.trim(),
      no_amandemen: $('noAmandemen').value.trim(),
      persentase_pembayaran: $('persentasePembayaran').value.trim() || '100%',
      jadwal_selesai: $('jadwalSelesai').value,
      tanggal_realisasi: realisasiVal,
      tanggal_ba: tanggalBaVal,
      sanksi_persen: $('sanksiPersen').value.trim() || '0%',
      nama_pelaksana: $('namaPelaksana').value.trim(),
      pihak2_nama: $('pihak2Nama').value.trim(),
      pihak2_jabatan: $('pihak2Jabatan').value.trim(),
      pihak2_alamat: $('pihak2Alamat').value.trim(),
      pihak1_nama: $('pihak1Nama').value.trim() || DEFAULT_PIHAK_1.nama,
      pihak1_jabatan: $('pihak1Jabatan').value.trim() || DEFAULT_PIHAK_1.jabatan,
      pihak1_alamat: $('pihak1Alamat').value.trim() || DEFAULT_PIHAK_1.alamat,
      pihak1_perusahaan: $('pihak1Perusahaan').value.trim() || DEFAULT_PIHAK_1.perusahaan,
      email_user: $('emailUser').value.trim(),
    };
  }

  function getDefaultFirstLampiranText() {
    const labels = getJenisLabels(getJenisBa());
    const namaPekerjaan = $('namaPekerjaan').value.trim() || '[Nama Pekerjaan]';
    return `${labels.syaratPrefix} ${namaPekerjaan}`;
  }

  function syncAutoFirstLampiran() {
    const autoText = getDefaultFirstLampiranText();
    state.lampiranItems.forEach((item) => {
      if (item.isAutoFirst) {
        item.text = autoText;
      }
    });
  }

  // Render editor daftar lampiran di form kiri (semua baris bisa diedit & dihapus)
  function renderLampiranEditor() {
    syncAutoFirstLampiran();
    const container = $('lampiranEditorList');
    container.innerHTML = '';

    state.lampiranItems.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'lampiran-item';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = item.checked;
      cb.title = `Centang syarat lampiran ke-${idx + 1}`;
      cb.addEventListener('change', () => {
        item.checked = cb.checked;
        renderPreview();
      });

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'lampiran-text-input';
      input.value = item.text;
      input.placeholder = `Syarat lampiran ke-${idx + 1}`;
      input.addEventListener('input', () => {
        item.isAutoFirst = false;
        item.text = input.value;
        renderPreview();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-secondary btn-sm';
      delBtn.textContent = 'Hapus';
      delBtn.addEventListener('click', () => {
        state.lampiranItems.splice(idx, 1);
        renderLampiranEditor();
        renderPreview();
      });

      row.appendChild(cb);
      row.appendChild(input);
      row.appendChild(delBtn);
      container.appendChild(row);
    });
  }

  // Update seluruh tampilan Live Preview dokumen A4
  function renderPreview() {
    const v = readFormValues();
    const labels = getJenisLabels(v.jenis_ba);
    const delayInfo = TB.hitungKeterlambatan(v.jadwal_selesai, v.tanggal_realisasi);

    // Update preview nomor surat di form
    const nomorDisplay = v.nomor_urut_ba || '_____';
    $('nomorSuratPreview').textContent = `No. ${nomorDisplay}.${v.kode_klasifikasi}/${v.tahun_surat}`;

    // Update default sanksi jika tidak terlambat
    if (delayInfo.valid && !delayInfo.terlambat && !state.sanksiManuallyEdited) {
      $('sanksiPersen').value = '0%';
    }

    // Update field di lembar kertas A4
    $('pvTitle').textContent = labels.titleUpper;
    $('pvNomorUrut').textContent = v.nomor_urut_ba || '[No. Urut]';
    $('pvKodeKlasifikasi').textContent = v.kode_klasifikasi;
    $('pvTahun').textContent = v.tahun_surat;

    const pekerjaanText = v.nama_pekerjaan || '[Nama Pekerjaan]';
    $('pvPekerjaanHeader').textContent = pekerjaanText;
    $('pvPekerjaanTabel').textContent = pekerjaanText;
    $('pvNoSp2k').textContent = v.no_sp2k || '[No. SP2K]';

    // Field opsional Form BAPS ver 2.0 (PO SAP, Perjanjian, Amandemen)
    $('pvPoSapCell').style.display = v.no_po_sap ? '' : 'none';
    $('pvNoPoSap').textContent = v.no_po_sap;
    $('pvRowPerjanjian').style.display = v.no_perjanjian ? '' : 'none';
    $('pvNoPerjanjian').textContent = v.no_perjanjian;
    $('pvRowAmandemen').style.display = v.no_amandemen ? '' : 'none';
    $('pvNoAmandemen').textContent = v.no_amandemen;

    const pelaksanaText = v.nama_pelaksana || '[Nama Perusahaan Pelaksana]';
    $('pvPelaksanaHeader').textContent = pelaksanaText;
    $('pvPelaksanaPihak2').textContent = pelaksanaText;
    $('pvPelaksanaPernyataan').textContent = pelaksanaText;
    $('pvSigPelaksana').textContent = pelaksanaText;

    $('pvJadwalSelesai').textContent = v.jadwal_selesai
      ? TB.formatTanggalPanjang(v.jadwal_selesai)
      : '[Jadwal Selesai]';

    const realisasiPanjang = v.tanggal_realisasi
      ? TB.formatTanggalPanjang(v.tanggal_realisasi)
      : '[Tanggal Realisasi]';
    $('pvTanggalRealisasiTabel').textContent = realisasiPanjang;
    $('pvTanggalRealisasiPernyataan').textContent = realisasiPanjang;
    $('pvTanggalTerbilang').textContent = TB.formatTanggalTerbilangLengkap(v.tanggal_ba);

    $('pvPersentasePembayaran').textContent = v.persentase_pembayaran;

    // Pihak 1
    $('pvPihak1Nama').textContent = v.pihak1_nama;
    $('pvPihak1Jabatan').textContent = v.pihak1_jabatan;
    $('pvPihak1Alamat').textContent = v.pihak1_alamat;
    $('pvPihak1Perusahaan').textContent = `${v.pihak1_perusahaan.replace(/\.+$/, '')}.`;
    $('pvSigPihak1Nama').textContent = v.pihak1_nama;
    $('pvSigPihak1Jabatan').textContent = v.pihak1_jabatan;

    // Pihak 2 (tersinkronisasi)
    const pic2Nama = v.pihak2_nama || '[Nama Penandatangan]';
    const pic2Jabatan = v.pihak2_jabatan || '[Jabatan]';
    $('pvPihak2Nama').textContent = pic2Nama;
    $('pvPihak2Jabatan').textContent = pic2Jabatan;
    $('pvPihak2Alamat').textContent = v.pihak2_alamat || '[Alamat Perusahaan Pelaksana]';
    $('pvSigPihak2Nama').textContent = pic2Nama;
    $('pvSigPihak2Jabatan').textContent = pic2Jabatan;

    // Keterlambatan & Sanksi
    $('pvKeterlambatanTeks').innerHTML = `<em>${escapeHtml(delayInfo.pernyataan)}</em>`;
    $('pvSanksiPersen').textContent = $('sanksiPersen').value.trim() || '0%';

    // Syarat Penyerahan & Checklist Lampiran (semua baris dinamis)
    const syaratOl = $('pvSyaratList');
    const checklistCol = $('pvChecklistList');
    syaratOl.innerHTML = '';
    checklistCol.innerHTML = '';

    state.lampiranItems.forEach((item) => {
      const labelTxt = item.text.trim();
      if (!labelTxt) return;
      const li = document.createElement('li');
      li.textContent = labelTxt;
      syaratOl.appendChild(li);

      const cbWrap = document.createElement('div');
      cbWrap.className = 'ba-checkbox-item';
      cbWrap.innerHTML = `<span class="ba-checkbox-box">${item.checked ? '&#10003;' : '&nbsp;'}</span>`;
      checklistCol.appendChild(cbWrap);
    });
  }

  // Validasi form
  function clearErrors() {
    document.querySelectorAll('.field-error').forEach((el) => {
      el.textContent = '';
      el.classList.remove('visible');
    });
    document.querySelectorAll('.form-control.is-invalid').forEach((el) => {
      el.classList.remove('is-invalid');
    });
  }

  function setError(inputId, message) {
    const input = $(inputId);
    const errEl = $(`err_${inputId}`);
    if (input) input.classList.add('is-invalid');
    if (errEl) {
      errEl.textContent = message;
      errEl.classList.add('visible');
    }
  }

  function validateForm(requireEmail = true) {
    clearErrors();
    const v = readFormValues();
    let firstInvalidId = null;

    function fail(id, msg) {
      setError(id, msg);
      if (!firstInvalidId) firstInvalidId = id;
    }

    if (!v.nomor_urut_ba) {
      fail('nomorUrutBa', 'Nomor urut surat wajib diisi.');
    } else if (!/^[A-Za-z0-9./-]+$/.test(v.nomor_urut_ba)) {
      fail('nomorUrutBa', 'Nomor urut surat tidak boleh mengandung spasi atau simbol aneh.');
    }

    if (!v.kode_klasifikasi) fail('kodeKlasifikasi', 'Kode klasifikasi surat wajib diisi.');
    if (!v.nama_pekerjaan) fail('namaPekerjaan', 'Nama pekerjaan wajib diisi.');
    if (!v.no_sp2k) fail('noSp2k', 'Nomor SP2K wajib diisi.');
    if (!v.persentase_pembayaran) fail('persentasePembayaran', 'Persentase pembayaran wajib diisi.');
    if (!v.jadwal_selesai) fail('jadwalSelesai', 'Jadwal selesai wajib dipilih.');
    if (!v.tanggal_realisasi) fail('tanggalRealisasi', 'Tanggal realisasi wajib dipilih.');
    if (!v.sanksi_persen) fail('sanksiPersen', 'Persentase sanksi wajib diisi.');

    if (!v.nama_pelaksana) fail('namaPelaksana', 'Nama perusahaan pelaksana wajib diisi.');
    if (!v.pihak2_nama) fail('pihak2Nama', 'Nama penandatangan (PIC) wajib diisi.');
    if (!v.pihak2_jabatan) fail('pihak2Jabatan', 'Jabatan penandatangan wajib diisi.');
    if (!v.pihak2_alamat || v.pihak2_alamat.length < 10) {
      fail('pihak2Alamat', 'Alamat perusahaan pelaksana wajib diisi dengan lengkap.');
    }

    if (requireEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!v.email_user) {
        fail('emailUser', 'Email tujuan pengiriman wajib diisi.');
      } else if (!emailRegex.test(v.email_user)) {
        fail('emailUser', 'Format email tidak valid.');
      }
    }

    if (firstInvalidId) {
      $(firstInvalidId).focus();
      $(firstInvalidId).scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  }

  function buildPdfFileName(v) {
    const jenis = v.jenis_ba === 'BAPS' ? 'BAPS' : 'BAST';
    const nomor = (v.nomor_urut_ba || 'Draft').replace(/[^A-Za-z0-9-]+/g, '_');
    const slug =
      (v.nama_pelaksana || 'Vendor')
        .replace(/[^A-Za-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'Vendor';
    return `${jenis}_${nomor}_${slug}.pdf`;
  }

  // Download langsung file PDF 1 halaman A4 dari pratinjau dokumen
  let isDownloadingPdf = false;

  async function downloadPdfDirectly(triggerBtn) {
    if (isDownloadingPdf) return;
    if (!validateForm(false)) {
      showToast('Lengkapi biodata dokumen terlebih dahulu sebelum mengunduh PDF.');
      return;
    }

    const v = readFormValues();
    const fileName = buildPdfFileName(v);

    if (typeof window.html2pdf !== 'function') {
      showToast('Pustaka PDF sedang tidak tersedia — menggunakan dialog cetak browser.');
      window.print();
      return;
    }

    isDownloadingPdf = true;
    const prevBtnText = $('btnDownloadPdfText').textContent;
    $('btnDownloadPdf').disabled = true;
    $('btnDownloadPdfText').textContent = 'Menyiapkan PDF...';
    if (triggerBtn && triggerBtn !== $('btnDownloadPdf')) {
      triggerBtn.disabled = true;
    }

    let host = null;
    try {
      const source = $('baPaper');
      host = document.createElement('div');
      host.style.position = 'fixed';
      host.style.left = '0';
      host.style.top = '0';
      host.style.width = '794px';
      host.style.height = '0';
      host.style.overflow = 'hidden';
      host.style.pointerEvents = 'none';
      host.style.zIndex = '-1';

      const clone = source.cloneNode(true);
      clone.removeAttribute('id');
      clone.style.width = '794px';
      clone.style.minHeight = '1118px';
      clone.style.boxShadow = 'none';
      clone.style.margin = '0';
      clone.style.background = '#ffffff';

      // Pada mode lokal file://, gunakan fallback SVG agar canvas tidak kena blokir CORS
      if (window.location.protocol === 'file:') {
        const imgEl = clone.querySelector('#logoOfficialImg');
        const svgEl = clone.querySelector('#logoSvgFallback');
        if (imgEl && svgEl) {
          imgEl.style.display = 'none';
          svgEl.style.display = '';
        }
      }
      clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));

      host.appendChild(clone);
      document.body.appendChild(host);

      // Pastikan konten muat dalam tepat 1 halaman A4 (tinggi maks 1118px pada lebar 794px)
      const naturalH = clone.scrollHeight;
      if (naturalH > 1118) {
        const ratio = 1110 / naturalH;
        clone.style.transformOrigin = 'top left';
        clone.style.transform = `scale(${ratio.toFixed(4)})`;
      }
      clone.style.height = '1118px';

      const opt = {
        margin: 0,
        filename: fileName,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          width: 794,
          height: 1118,
          windowWidth: 794,
          scrollX: 0,
          scrollY: 0,
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      };

      const worker = window.html2pdf().set(opt).from(clone).toPdf();
      const pdf = await worker.get('pdf');
      while (pdf.internal.getNumberOfPages() > 1) {
        pdf.deletePage(pdf.internal.getNumberOfPages());
      }
      pdf.save(fileName);
      showToast(`File ${fileName} berhasil diunduh.`);
    } catch (err) {
      showToast(`Gagal mengunduh PDF otomatis (${err.message}). Membuka dialog cetak...`);
      window.print();
    } finally {
      if (host && host.parentNode) host.parentNode.removeChild(host);
      $('btnDownloadPdf').disabled = false;
      $('btnDownloadPdfText').textContent = prevBtnText;
      if (triggerBtn && triggerBtn !== $('btnDownloadPdf')) {
        triggerBtn.disabled = false;
      }
      isDownloadingPdf = false;
    }
  }

  // Membentuk Payload JSON standar untuk Webhook n8n
  function buildPaperclipPayload(v, trackingId, idempotencyKey) {
    const labels = getJenisLabels(v.jenis_ba);
    const delayInfo = TB.hitungKeterlambatan(v.jadwal_selesai, v.tanggal_realisasi);
    const lampiran = [];
    state.lampiranItems.forEach((item) => {
      if (item.text.trim()) {
        lampiran.push({
          urutan: lampiran.length + 1,
          teks: item.text.trim(),
          dicentang: item.checked,
        });
      }
    });

    return {
      meta: {
        tracking_id: trackingId,
        idempotency_key: idempotencyKey,
        submitted_at: new Date().toISOString(),
        orchestrator: 'n8n-cloud',
        ai_provider: 'anthropic-claude',
        archive_channel: 'telegram-bot',
        delivery_mode: 'auto-zero-click',
        delivery_channel: 'transactional-email',
      },
      dokumen: {
        jenis_ba: v.jenis_ba,
        judul_dokumen: labels.titleUpper,
        nomor_urut_ba: v.nomor_urut_ba,
        kode_klasifikasi: v.kode_klasifikasi,
        tahun_surat: v.tahun_surat,
        nomor_surat_lengkap: `No. ${v.nomor_urut_ba}.${v.kode_klasifikasi}/${v.tahun_surat}`,
      },
      pekerjaan: {
        nama_pekerjaan: v.nama_pekerjaan,
        no_sp2k: v.no_sp2k,
        no_po_sap: v.no_po_sap || null,
        no_perjanjian: v.no_perjanjian || null,
        no_amandemen: v.no_amandemen || null,
        persentase_pembayaran: v.persentase_pembayaran,
        jadwal_selesai_iso: v.jadwal_selesai,
        jadwal_selesai_teks: TB.formatTanggalPanjang(v.jadwal_selesai),
        tanggal_realisasi_iso: v.tanggal_realisasi,
        tanggal_realisasi_teks: TB.formatTanggalPanjang(v.tanggal_realisasi),
        tanggal_ba_iso: v.tanggal_ba,
        tanggal_terbilang_lengkap: TB.formatTanggalTerbilangLengkap(v.tanggal_ba),
        terlambat: delayInfo.terlambat,
        keterlambatan_hari: delayInfo.hari,
        pernyataan_keterlambatan: delayInfo.pernyataan,
        sanksi_persen: v.sanksi_persen,
        checklist_lampiran: lampiran,
      },
      pihak_pertama: {
        nama: v.pihak1_nama,
        jabatan: v.pihak1_jabatan,
        alamat: v.pihak1_alamat,
        instansi: v.pihak1_perusahaan,
      },
      pihak_kedua: {
        nama_pelaksana: v.nama_pelaksana,
        nama_pic: v.pihak2_nama,
        jabatan_pic: v.pihak2_jabatan,
        alamat: v.pihak2_alamat,
      },
      pengiriman: {
        email_user: v.email_user,
        nama_pengaju: v.pihak2_nama,
        no_telepon: null,
      },
    };
  }

  // Modal Helpers
  function openModal(id) {
    $(id).classList.add('open');
  }

  function closeModal(id) {
    $(id).classList.remove('open');
  }

  // Status Overlay (Buffering "Mohon tunggu" -> Ceklis "Berhasil Terkirim")
  let isSubmitting = false;

  function setStatusModal(viewState, errorText) {
    $('statusSpinner').hidden = viewState !== 'loading';
    $('statusCheck').hidden = viewState !== 'success';
    $('statusErrorIcon').hidden = viewState !== 'error';
    $('statusCloseWrap').hidden = viewState === 'loading';
    $('btnDownloadPdfAfterSend').hidden = viewState !== 'success';

    if (viewState === 'loading') {
      $('statusLabel').textContent = 'Mohon tunggu';
      $('statusSub').hidden = true;
      $('statusSub').textContent = '';
    } else if (viewState === 'success') {
      $('statusLabel').textContent = 'Berhasil Terkirim';
      $('statusSub').hidden = true;
      $('statusSub').textContent = '';
    } else {
      $('statusLabel').textContent = 'Gagal Mengirim';
      $('statusSub').textContent = errorText || 'Terjadi kendala koneksi. Silakan coba lagi.';
      $('statusSub').hidden = false;
    }
  }

  // Persistence: History (selalu gunakan Mode Live Webhook n8n)
  function loadStorage() {
    try {
      const hist = JSON.parse(localStorage.getItem(STORAGE_HISTORY_KEY) || '[]');
      if (Array.isArray(hist)) state.history = hist;
    } catch {
      state.history = [];
    }
    state.settings.mode = 'live';
    state.settings.webhookUrl = N8N_PROD_WEBHOOK;
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(state.history.slice(0, 30)));
    } catch {
      // ignore quota errors
    }
  }

  function updateHistoryEntry(sub) {
    const idx = state.history.findIndex((h) => h.trackingId === sub.trackingId);
    if (idx >= 0) {
      state.history[idx] = {
        trackingId: sub.trackingId,
        idempotencyKey: sub.idempotencyKey,
        createdAt: sub.createdAt,
        status: sub.status,
        rejectReason: sub.rejectReason || '',
        resolvedAt: sub.resolvedAt || '',
        payload: sub.payload,
        rawForm: sub.rawForm,
      };
      saveHistory();
    }
  }

  function applyFormData(data) {
    if (!data) return;
    $('jenisBAST').checked = data.jenis_ba !== 'BAPS';
    $('jenisBAPS').checked = data.jenis_ba === 'BAPS';
    $('nomorUrutBa').value = data.nomor_urut_ba || '';
    $('kodeKlasifikasi').value = data.kode_klasifikasi || 'BA/AGA.02.01/IC010205';
    $('tahunSurat').value = data.tahun_surat || '2026';
    $('namaPekerjaan').value = data.nama_pekerjaan || '';
    $('noSp2k').value = data.no_sp2k || '';
    $('noPoSap').value = data.no_po_sap || '';
    $('noPerjanjian').value = data.no_perjanjian || '';
    $('noAmandemen').value = data.no_amandemen || '';
    $('persentasePembayaran').value = data.persentase_pembayaran || '100%';
    $('jadwalSelesai').value = data.jadwal_selesai || '';
    $('tanggalRealisasi').value = data.tanggal_realisasi || '';
    $('tanggalBa').value = data.tanggal_ba && data.tanggal_ba !== data.tanggal_realisasi ? data.tanggal_ba : '';
    $('sanksiPersen').value = data.sanksi_persen || '0%';
    $('namaPelaksana').value = data.nama_pelaksana || '';
    $('pihak2Nama').value = data.pihak2_nama || '';
    $('pihak2Jabatan').value = data.pihak2_jabatan || '';
    $('pihak2Alamat').value = data.pihak2_alamat || '';
    $('pihak1Nama').value = data.pihak1_nama || DEFAULT_PIHAK_1.nama;
    $('pihak1Jabatan').value = data.pihak1_jabatan || DEFAULT_PIHAK_1.jabatan;
    $('pihak1Alamat').value = data.pihak1_alamat || DEFAULT_PIHAK_1.alamat;
    $('pihak1Perusahaan').value = data.pihak1_perusahaan || DEFAULT_PIHAK_1.perusahaan;
    $('emailUser').value = data.email_user || '';

    state.lampiranItems = [
      { id: 'lamp-1', text: '', checked: true, isAutoFirst: true },
      { id: 'lamp-2', text: 'Dokumentasi Pekerjaan', checked: true, isAutoFirst: false },
    ];
    state.sanksiManuallyEdited = false;
    clearErrors();
    renderLampiranEditor();
    renderPreview();
  }

  function resetForm() {
    $('baForm').reset();
    $('jenisBAST').checked = true;
    $('kodeKlasifikasi').value = 'BA/AGA.02.01/IC010205';
    $('tahunSurat').value = '2026';
    $('persentasePembayaran').value = '100%';
    $('sanksiPersen').value = '0%';
    $('pihak1Nama').value = DEFAULT_PIHAK_1.nama;
    $('pihak1Jabatan').value = DEFAULT_PIHAK_1.jabatan;
    $('pihak1Alamat').value = DEFAULT_PIHAK_1.alamat;
    $('pihak1Perusahaan').value = DEFAULT_PIHAK_1.perusahaan;
    state.lampiranItems = [
      { id: 'lamp-1', text: '', checked: true, isAutoFirst: true },
      { id: 'lamp-2', text: 'Dokumentasi Pekerjaan', checked: true, isAutoFirst: false },
    ];
    state.sanksiManuallyEdited = false;
    clearErrors();
    renderLampiranEditor();
    renderPreview();
  }

  // Submit handler: validasi dulu, lalu tampilkan pop-up konfirmasi "Apakah sudah benar?"
  function handleSubmit(event) {
    event.preventDefault();
    if (!validateForm()) {
      showToast('Periksa kembali kolom yang masih belum lengkap atau tidak sesuai.');
      return;
    }

    const v = readFormValues();
    const nomorSurat = `No. ${v.nomor_urut_ba}.${v.kode_klasifikasi}/${v.tahun_surat}`;
    $('confirmSubmitSummary').innerHTML = `
      <div><strong>Jenis &amp; Nomor:</strong> ${escapeHtml(v.jenis_ba)} — ${escapeHtml(nomorSurat)}</div>
      <div><strong>Pelaksana:</strong> ${escapeHtml(v.nama_pelaksana)}</div>
      <div><strong>Email Tujuan:</strong> ${escapeHtml(v.email_user)}</div>
    `;
    openModal('confirmSubmitModal');
  }

  async function executeSubmission() {
    if (isSubmitting) return;
    isSubmitting = true;

    const rawForm = readFormValues();
    const trackingId = generateTrackingId(rawForm.jenis_ba);
    const idempotencyKey = generateUUID();
    const payload = buildPaperclipPayload(rawForm, trackingId, idempotencyKey);

    const submission = {
      trackingId,
      idempotencyKey,
      createdAt: new Date().toLocaleString('id-ID'),
      mode: 'live',
      status: 'waiting',
      resolvedAt: '',
      payload,
      rawForm,
    };

    state.activeSubmission = submission;
    state.history.unshift({
      trackingId: submission.trackingId,
      idempotencyKey: submission.idempotencyKey,
      createdAt: submission.createdAt,
      status: submission.status,
      rejectReason: '',
      resolvedAt: '',
      payload: submission.payload,
      rawForm: submission.rawForm,
    });
    saveHistory();

    setStatusModal('loading');
    openModal('statusModal');

    const startedAt = Date.now();
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (state.settings.apiToken) {
        headers.Authorization = `Bearer ${state.settings.apiToken}`;
      }
      const res = await fetch(state.settings.webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const resBody = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(resBody.message || `HTTP ${res.status}`);
      }

      const elapsed = Date.now() - startedAt;
      if (elapsed < 750) {
        await new Promise((resolve) => setTimeout(resolve, 750 - elapsed));
      }

      submission.status = 'sent';
      submission.resolvedAt = new Date().toLocaleString('id-ID');
      updateHistoryEntry(submission);
      setStatusModal('success');
    } catch (err) {
      submission.status = 'failed';
      submission.errorMessage = err.message;
      updateHistoryEntry(submission);
      setStatusModal('error', err.message);
    } finally {
      isSubmitting = false;
    }
  }

  // Bind Events
  function bindEvents() {
    const liveInputIds = [
      'nomorUrutBa',
      'kodeKlasifikasi',
      'namaPekerjaan',
      'noSp2k',
      'noPoSap',
      'noPerjanjian',
      'noAmandemen',
      'persentasePembayaran',
      'jadwalSelesai',
      'tanggalRealisasi',
      'tanggalBa',
      'sanksiPersen',
      'namaPelaksana',
      'pihak2Nama',
      'pihak2Jabatan',
      'pihak2Alamat',
      'pihak1Nama',
      'pihak1Jabatan',
      'pihak1Alamat',
      'pihak1Perusahaan',
    ];

    liveInputIds.forEach((id) => {
      $(id).addEventListener('input', () => {
        if (id === 'sanksiPersen') state.sanksiManuallyEdited = true;
        if (id === 'namaPekerjaan') renderLampiranEditor();
        renderPreview();
      });
    });

    $('tahunSurat').addEventListener('change', renderPreview);

    $('jenisBAST').addEventListener('change', () => {
      renderLampiranEditor();
      renderPreview();
    });
    $('jenisBAPS').addEventListener('change', () => {
      renderLampiranEditor();
      renderPreview();
    });

    $('btnAddLampiran').addEventListener('click', () => {
      state.lampiranItems.push({
        id: `lamp-${Date.now()}`,
        text: '',
        checked: true,
        isAutoFirst: false,
      });
      renderLampiranEditor();
      renderPreview();
    });

    $('baForm').addEventListener('submit', handleSubmit);

    // Modal Konfirmasi ("Apakah sudah benar?" -> Iya / Tidak)
    $('btnCloseConfirmModal').addEventListener('click', () => closeModal('confirmSubmitModal'));
    $('btnConfirmNo').addEventListener('click', () => closeModal('confirmSubmitModal'));
    $('btnConfirmYes').addEventListener('click', () => {
      closeModal('confirmSubmitModal');
      executeSubmission();
    });

    // Tombol Download PDF langsung (di pratinjau A4 & di pop-up Berhasil Terkirim)
    $('btnDownloadPdf').addEventListener('click', () => downloadPdfDirectly($('btnDownloadPdf')));
    $('btnDownloadPdfAfterSend').addEventListener('click', () =>
      downloadPdfDirectly($('btnDownloadPdfAfterSend'))
    );

    // Modal Status Buffering / Berhasil Terkirim
    $('btnCloseStatusModal').addEventListener('click', () => closeModal('statusModal'));

    // Tutup modal saat klik backdrop
    $('confirmSubmitModal').addEventListener('click', (e) => {
      if (e.target.id === 'confirmSubmitModal') closeModal('confirmSubmitModal');
    });
    $('statusModal').addEventListener('click', (e) => {
      if (e.target.id === 'statusModal' && !isSubmitting) closeModal('statusModal');
    });
  }

  // Init — form dibuka kosong bersih untuk user/vendor publik
  loadStorage();
  bindEvents();
  resetForm();
})();
