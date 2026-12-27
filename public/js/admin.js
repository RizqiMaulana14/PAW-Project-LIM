let adminBooksData = [];
let pendingDeleteAdminId = null;

document.addEventListener('DOMContentLoaded', () => {
  loadAdminProductsData();
  setupAdminSearch();
});

async function loadAdminProductsData() {
  try {
    const res = await fetch('/api/produk');
    adminBooksData = await res.json();
    renderAdminTable(adminBooksData);
    updateAdminStatsCounters();
  } catch (err) {
    console.error('Gagal mengambil data produk:', err);
  }
}

function renderAdminTable(list) {
  const tbody = document.getElementById('adminTableBody');
  const countPill = document.getElementById('adminTableCountPill');
  const footerCount = document.getElementById('adminTableFooterCount');

  if (countPill) countPill.textContent = `${list.length} produk`;
  if (footerCount) footerCount.textContent = list.length;

  if (!tbody) return;

  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center py-10 text-slate-400 text-xs">
          Tidak ada produk yang sesuai dengan kriteria filter atau pencarian.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list.map(b => {
    const isAvail = b.status === 'Tersedia';
    const safeId = escapeHtml(b.id);
    const safeKode = escapeHtml(b.kode || 'BOK-' + b.id);
    const safeTitle = escapeHtml(b.nama || b.title || '');
    const safeAuthor = escapeHtml(b.penulis || b.author || '');
    const safeCategory = escapeHtml(b.kategori || b.category || 'Umum');
    const safeRak = escapeHtml(b.lokasi_rak || b.lokasiRak || 'Rak Umum');
    const safeTahun = escapeHtml(b.tahun || 2024);

    return `
      <tr class="hover:bg-slate-50/70 transition-colors admin-row" id="row-${safeId}">
        <td class="px-5 py-3.5 font-mono whitespace-nowrap w-44 min-w-[150px]">
          <span class="inline-flex items-center px-3 py-1.5 rounded-xl bg-slate-100/90 text-slate-900 font-bold text-xs tracking-wider border border-slate-200/90 shadow-xs">
            <i class="fa-solid fa-barcode text-[11px] text-slate-400 mr-2"></i>
            ${safeKode}
          </span>
        </td>
        <td class="px-4 py-3.5 max-w-xs">
          <div class="font-bold text-slate-900 truncate" title="${safeTitle}">
            ${safeTitle}
          </div>
          <div class="text-[11px] text-slate-400 truncate">
            ${safeAuthor} (${safeTahun})
          </div>
        </td>
        <td class="px-4 py-3.5">
          <span class="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            ${safeCategory}
          </span>
        </td>
        <td class="px-4 py-3.5">
          ${isAvail
            ? `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                 <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
                 Tersedia
               </span>`
            : `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                 <span class="w-1.5 h-1.5 rounded-full bg-slate-400 mr-1.5"></span>
                 Dipinjam
               </span>`
          }
        </td>
        <td class="px-4 py-3.5 font-mono text-[11px] text-slate-500">
          ${safeRak}
        </td>
        <td class="px-4 py-3.5 text-center font-mono text-slate-700">
          ${safeTahun}
        </td>
        <td class="px-4 py-3.5 text-right whitespace-nowrap">
          <div class="inline-flex items-center space-x-1.5">
            <button
              data-id="${safeId}"
              onclick="openDetailAdmin(this.dataset.id)"
              title="Lihat Detail"
              class="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 transition-colors"
            >
              <i class="fa-regular fa-eye text-xs"></i>
            </button>
            <button
              data-id="${safeId}"
              onclick="openEditAdmin(this.dataset.id)"
              title="Ubah Data"
              class="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 border border-slate-200 transition-colors"
            >
              <i class="fa-regular fa-pen-to-square text-xs"></i>
            </button>
            <button
              data-id="${safeId}"
              data-title="${safeTitle}"
              onclick="openDeleteAdmin(this.dataset.id, this.dataset.title)"
              title="Hapus Produk"
              class="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors"
            >
              <i class="fa-regular fa-trash-can text-xs"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function setupAdminSearch() {
  const search = document.getElementById('adminSearchInput');
  if (!search) return;
  search.addEventListener('input', () => filterAdminTable());
}

function filterAdminTable() {
  const query = (document.getElementById('adminSearchInput')?.value || '').toLowerCase().trim();
  const cat = document.getElementById('adminFilterCategory')?.value || 'Semua';
  const status = document.getElementById('adminFilterStatus')?.value || 'Semua';

  const filtered = adminBooksData.filter(b => {
    const title = (b.nama || b.title || '').toLowerCase();
    const author = (b.penulis || b.author || '').toLowerCase();
    const code = (b.kode || '').toLowerCase();
    const shelf = (b.lokasi_rak || b.lokasiRak || '').toLowerCase();
    const bCat = b.kategori || b.category || 'Umum';
    const bStatus = b.status || 'Tersedia';

    const matchQuery = !query || title.includes(query) || author.includes(query) || code.includes(query) || shelf.includes(query);
    const matchCat = cat === 'Semua' || bCat === cat;
    const matchStatus = status === 'Semua' || bStatus === status;

    return matchQuery && matchCat && matchStatus;
  });

  renderAdminTable(filtered);
}

function updateAdminStatsCounters() {
  const total = adminBooksData.length;
  const avail = adminBooksData.filter(b => b.status === 'Tersedia').length;
  const borrowed = total - avail;

  const totalSpan = document.getElementById('adminTotalBooksCount');
  const availSpan = document.getElementById('adminAvailCount');
  const borrowSpan = document.getElementById('adminBorrowCount');

  if (totalSpan) totalSpan.textContent = total;
  if (availSpan) availSpan.textContent = `${avail} Tersedia`;
  if (borrowSpan) borrowSpan.textContent = `${borrowed} Dipinjam`;
}

async function openDetailAdmin(id) {
  try {
    const res = await fetch(`/api/produk/${id}`);
    const result = await res.json();
    const book = result.data || result;

    if (!res.ok || !book) {
      alert('Produk tidak ditemukan di database.');
      return;
    }

    document.getElementById('detailCategory').textContent = book.kategori || book.category || 'Umum';
    document.getElementById('detailTitle').textContent = book.nama || book.title || '-';
    document.getElementById('detailAuthor').textContent = `Penulis: ${book.penulis || book.author || '-'} (${book.tahun || 2024})`;
    document.getElementById('detailCode').textContent = book.kode || `BOK-${book.id}`;
    document.getElementById('detailShelf').textContent = book.lokasi_rak || book.lokasiRak || 'Rak Umum';
    document.getElementById('detailYear').textContent = book.tahun || 2024;
    document.getElementById('detailDesc').textContent = book.deskripsi || book.description || 'Tidak ada deskripsi.';

    const isAvail = book.status === 'Tersedia';
    const badge = document.getElementById('detailStatusBadge');
    if (isAvail) {
      badge.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200';
      badge.textContent = 'Tersedia';
    } else {
      badge.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500 border border-slate-200';
      badge.textContent = 'Dipinjam';
    }

    document.getElementById('modalDetailAdmin').classList.remove('hidden');
  } catch (err) {
    alert('Gagal mengambil detail produk: ' + err.message);
  }
}

function closeDetailAdmin() {
  document.getElementById('modalDetailAdmin').classList.add('hidden');
}

function openAddModalAdmin() {
  document.getElementById('modalAddAdmin').classList.remove('hidden');
}

function closeAddAdmin() {
  document.getElementById('modalAddAdmin').classList.add('hidden');
  document.getElementById('formAddAdmin')?.reset();
}

async function handleCreateAdmin(e) {
  e.preventDefault();
  const form = e.target;
  const btn = document.getElementById('btnSubmitAddAdmin');

  const payload = {
    nama: form.nama.value.trim(),
    penulis: form.penulis.value.trim(),
    kategori_id: Number(form.kategori_id.value),
    tahun: Number(form.tahun.value || 2025),
    lokasi_rak: form.lokasi_rak.value.trim(),
    deskripsi: form.deskripsi.value.trim()
  };

  try {
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> Menyimpan...`;
    }

    const res = await fetch('/api/produk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if (res.ok) {
      showAdminToast('Berhasil Ditambahkan', 'Buku baru berhasil tersimpan ke sistem.');
      closeAddAdmin();
      await loadAdminProductsData();
    } else {
      alert('Gagal: ' + (data.message || 'Terjadi kesalahan saat menambahkan buku.'));
    }
  } catch (err) {
    alert('Error: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-cloud-arrow-up"></i><span>Simpan ke Database</span>`;
    }
  }
}

async function openEditAdmin(id) {
  try {
    const res = await fetch(`/api/produk/${id}`);
    const result = await res.json();
    const book = result.data || result;

    if (!book) {
      alert('Produk tidak ditemukan.');
      return;
    }

    document.getElementById('editAdminId').value = book.id;
    document.getElementById('editAdminNama').value = book.nama || book.title || '';
    document.getElementById('editAdminPenulis').value = book.penulis || book.author || '';
    document.getElementById('editAdminKategoriId').value = book.kategori_id || '1';
    document.getElementById('editAdminStatus').value = book.status || 'Tersedia';
    document.getElementById('editAdminLokasiRak').value = book.lokasi_rak || book.lokasiRak || 'Rak Umum';
    document.getElementById('editAdminTahun').value = book.tahun || 2024;
    document.getElementById('editAdminDeskripsi').value = book.deskripsi || book.description || '';

    document.getElementById('modalEditAdmin').classList.remove('hidden');
  } catch (err) {
    alert('Gagal memuat data buku: ' + err.message);
  }
}

function closeEditAdmin() {
  document.getElementById('modalEditAdmin').classList.add('hidden');
}

async function handleUpdateAdmin(e) {
  e.preventDefault();
  const form = e.target;
  const id = document.getElementById('editAdminId').value;
  const btn = document.getElementById('btnSubmitEditAdmin');

  const payload = {
    nama: form.nama.value.trim(),
    penulis: form.penulis.value.trim(),
    kategori_id: Number(form.kategori_id.value),
    status: form.status.value,
    lokasi_rak: form.lokasi_rak.value.trim(),
    tahun: Number(form.tahun.value || 2024),
    deskripsi: form.deskripsi.value.trim()
  };

  try {
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> Menyimpan...`;
    }

    const res = await fetch(`/api/produk/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if (res.ok) {
      showAdminToast('Perubahan Disimpan', 'Data produk berhasil diperbarui.');
      closeEditAdmin();
      await loadAdminProductsData();
    } else {
      alert('Gagal memperbarui: ' + (data.message || 'Terjadi kesalahan'));
    }
  } catch (err) {
    alert('Error: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-check"></i><span>Simpan Perubahan</span>`;
    }
  }
}

function openDeleteAdmin(id, title) {
  pendingDeleteAdminId = id;
  document.getElementById('deleteAdminBookTitle').textContent = `"${title}" (#${id})`;
  document.getElementById('modalDeleteAdmin').classList.remove('hidden');
}

function closeDeleteAdmin() {
  pendingDeleteAdminId = null;
  document.getElementById('modalDeleteAdmin').classList.add('hidden');
}

async function confirmDeleteAdmin() {
  if (!pendingDeleteAdminId) return;
  const btn = document.getElementById('btnConfirmDeleteAdmin');

  try {
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> Menghapus...`;
    }

    const res = await fetch(`/api/produk/${pendingDeleteAdminId}`, {
      method: 'DELETE'
    });

    const data = await res.json();

    if (res.ok) {
      showAdminToast('Berhasil Dihapus', 'Produk berhasil dihapus dari sistem.');
      closeDeleteAdmin();
      await loadAdminProductsData();
    } else {
      alert('Gagal menghapus: ' + (data.message || 'Terjadi kesalahan'));
    }
  } catch (err) {
    alert('Error: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Ya, Hapus Sekarang';
    }
  }
}

function showAdminToast(title, message) {
  const toast = document.getElementById('toastNotificationAdmin');
  const tTitle = document.getElementById('toastTitleAdmin');
  const tMsg = document.getElementById('toastMessageAdmin');
  if (!toast) return;

  if (tTitle) tTitle.textContent = title;
  if (tMsg) tMsg.textContent = message;

  toast.classList.remove('hidden');
  setTimeout(() => {
    toast.classList.add('hidden');
  }, 4000);
}
