// Logika frontend interaktif dan pencarian
let allBooks = [];
let pendingCancelLoanId = null;

// Mengambil seluruh data produk dari backend database
async function loadBooksData() {
  try {
    const res = await fetch('/api/produk');
    allBooks = await res.json();
  } catch (err) {
    console.error('Gagal memuat data buku:', err);
  }
}

// 1. Pencarian real-time dan filter katalog
function setupLiveSearch() {
  const searchInput = document.getElementById('searchInput');
  const bookGrid = document.getElementById('bookGrid');
  const countPill = document.getElementById('bookCountPill');
  if (!searchInput || !bookGrid) return;

  searchInput.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase().trim();
    if (!query) {
      renderKatalogCards(allBooks);
      if (countPill) countPill.textContent = `${allBooks.length} buku`;
      return;
    }

    const filtered = allBooks.filter(book => {
      const title = (book.nama || book.title || '').toLowerCase();
      const author = (book.penulis || book.author || '').toLowerCase();
      const cat = (book.kategori || book.category || '').toLowerCase();
      const kode = (book.kode || '').toLowerCase();
      return title.includes(query) || author.includes(query) || cat.includes(query) || kode.includes(query);
    });

    renderKatalogCards(filtered);
    if (countPill) countPill.textContent = `${filtered.length} buku`;
  });
}

// Escape karakter HTML untuk mencegah DOM XSS saat merender via innerHTML
function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return String(value).replace(/[&<>"']/g, m => map[m]);
}

function renderKatalogCards(booksList) {
  const bookGrid = document.getElementById('bookGrid');
  if (!bookGrid) return;

  if (booksList.length === 0) {
    bookGrid.innerHTML = `
      <div class="col-span-full py-16 text-center bg-white border border-dashed border-slate-200 rounded-3xl">
        <p class="text-sm text-slate-500 mb-3">Tidak ada buku yang cocok dengan pencarian.</p>
        <button onclick="document.getElementById('searchInput').value=''; renderKatalogCards(allBooks);" class="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl">
          Reset Pencarian
        </button>
      </div>
    `;
    return;
  }

  bookGrid.innerHTML = booksList.map(book => {
    const isAvailable = book.status === 'Tersedia';
    const safeId = escapeHtml(book.id);
    const safeTitle = escapeHtml(book.nama || book.title || '');
    const safeAuthor = escapeHtml(book.penulis || book.author || '');
    const safeCategory = escapeHtml(book.kategori || book.category || 'Umum');
    const safeRak = escapeHtml(book.lokasiRak || book.lokasi_rak || 'Rak Umum');
    const safeKode = escapeHtml(book.kode || '');
    const safeTahun = escapeHtml(book.tahun || 2024);
    const safeCoverBg = escapeHtml(book.coverBg || book.cover_bg || 'bg-slate-100');

    return `
      <div class="bg-white border border-slate-200/90 hover:border-slate-300 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col justify-between gap-3 group book-card" id="card-${safeId}" data-id="${safeId}">
        <div class="space-y-3">
          <div class="h-40 rounded-xl ${safeCoverBg} flex items-center justify-center border border-slate-100">
            <span class="text-xs text-slate-500 font-mono tracking-widest uppercase">Cover Buku</span>
          </div>

          <div class="space-y-2">
            <div>
              ${isAvailable 
                ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                     <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" aria-hidden="true"></span>
                     Tersedia
                   </span>`
                : `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                     <span class="w-1.5 h-1.5 rounded-full bg-slate-400 mr-1.5" aria-hidden="true"></span>
                     Dipinjam
                   </span>`
              }
            </div>

            <div class="space-y-0.5">
              <h3 class="text-base font-bold text-slate-900 leading-snug">
                <button type="button" class="w-full text-left group-hover:text-blue-600 transition-colors line-clamp-2 rounded" data-id="${safeId}" onclick="openDetailModal(this.dataset.id)" title="${safeTitle}">
                  ${safeTitle}
                </button>
              </h3>
              <p class="text-xs text-slate-600 truncate">${safeAuthor} (<span class="tabular-nums">${safeTahun}</span>)</p>
            </div>

            <div class="space-y-1 text-xs">
              <p class="text-slate-700 font-medium truncate">${safeCategory}</p>
              <p class="text-slate-500">Rak: <strong class="text-slate-800">${safeRak}</strong></p>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
          <a href="/jadwal/${safeId}" class="py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold text-center transition-colors">
            Jadwal
          </a>
          ${isAvailable 
            ? `<a href="/jadwal/${safeId}?action=pinjam" class="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold text-center shadow-sm transition-all">
                 Pinjam
               </a>`
            : `<button disabled class="py-2 px-3 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold text-center cursor-not-allowed border border-slate-200">
                 Pinjam
               </button>`
          }
        </div>

      </div>
    `;
  }).join('');
}

// Detail Modal (Melihat rincian produk)
async function openDetailModal(bookId) {
  try {
    const res = await fetch(`/api/produk/${bookId}`);
    const result = await res.json();
    const book = result.data || result;

    if (!book) return;

    document.getElementById('detailKode').textContent = book.kode || `BOK-${book.id}`;
    document.getElementById('detailTitle').textContent = book.nama || book.title;
    document.getElementById('detailAuthor').textContent = book.penulis || book.author;
    document.getElementById('detailCategory').textContent = book.kategori || book.category || 'Umum';
    const statusEl = document.getElementById('detailStatusText');
    if (statusEl) statusEl.textContent = book.status || 'Tersedia';
    document.getElementById('detailRak').textContent = book.lokasi_rak || book.lokasiRak || 'Rak Umum';
    document.getElementById('detailDesc').textContent = book.deskripsi || book.description || 'Tidak ada deskripsi.';
    
    const link = document.getElementById('detailJadwalLink');
    if (link) link.href = `/jadwal/${book.id}`;

    const modal = document.getElementById('modalDetailProduct');
    if (modal) modal.classList.remove('hidden');
  } catch (err) {
    console.error('Error openDetailModal:', err);
  }
}

function closeDetailModal() {
  const modal = document.getElementById('modalDetailProduct');
  if (modal) modal.classList.add('hidden');
}

// Toast Notifikasi Helper
function showToast(title, desc) {
  const toast = document.getElementById('toastNotification');
  const toastTitle = document.getElementById('toastTitle');
  const toastDesc = document.getElementById('toastDesc');
  if (!toast) return;

  if (toastTitle) toastTitle.textContent = title;
  if (toastDesc) toastDesc.textContent = desc;

  toast.classList.remove('hidden');
  setTimeout(() => {
    toast.classList.add('hidden');
  }, 3000);
}

// 6. Interaksi kalender dinamis dan log peminjaman
function setupCalendarInteraction() {
  const daysGrid = document.getElementById('calendarDaysGrid');
  const monthLabel = document.getElementById('calMonthLabel');
  const prevBtn = document.getElementById('calPrevBtn');
  const nextBtn = document.getElementById('calNextBtn');
  const startDateInput = document.getElementById('borrowStartDate');
  const endDateInput = document.getElementById('borrowEndDate');
  if (!daysGrid) return;

  const isBorrowed = daysGrid.dataset.bookStatus === 'Dipinjam';
  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth();
  let selectedStart = new Date(today);
  let selectedEnd = new Date(today);
  selectedEnd.setDate(selectedEnd.getDate() + 7);

  function formatIndoDate(date) {
    return `${date.getDate()} ${monthNames[date.getMonth()]} ${date.getFullYear()}`;
  }

  function updateInputs() {
    if (startDateInput) startDateInput.value = formatIndoDate(selectedStart);
    if (endDateInput) endDateInput.value = formatIndoDate(selectedEnd);
  }

  function renderCalendar() {
    if (monthLabel) monthLabel.textContent = `${monthNames[viewMonth]} ${viewYear}`;
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    let html = '';

    for (let i = firstDay - 1; i >= 0; i--) {
      html += `<span class="p-2 text-slate-300 select-none">${prevMonthDays - i}</span>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const current = new Date(viewYear, viewMonth, day);
      current.setHours(0, 0, 0, 0);
      const time = current.getTime();
      const isToday = time === today.getTime();
      const isPast = time < today.getTime();
      const isStart = !isBorrowed && time === selectedStart.getTime();
      const isEnd = !isBorrowed && time === selectedEnd.getTime();
      const isInRange = !isBorrowed && time > selectedStart.getTime() && time < selectedEnd.getTime();

      let classes = 'p-2 rounded-lg transition-colors select-none ';
      if (isStart) {
        classes += 'bg-slate-900 text-white font-bold rounded-l-lg rounded-r-none cursor-pointer';
      } else if (isEnd) {
        classes += 'bg-slate-900 text-white font-bold rounded-r-lg rounded-l-none cursor-pointer';
      } else if (isInRange) {
        classes += 'bg-slate-800 text-white font-medium rounded-none cursor-pointer';
      } else if (isBorrowed) {
        classes += 'bg-slate-100/70 text-slate-400 line-through cursor-not-allowed';
      } else if (isPast) {
        classes += 'text-slate-300 cursor-not-allowed';
      } else {
        classes += 'text-slate-700 hover:bg-slate-100 cursor-pointer';
      }

      if (isToday && !isStart && !isEnd && !isInRange) {
        classes += ' ring-1 ring-blue-500 font-semibold';
      }

      const clickable = !isBorrowed && !isPast;
      if (clickable) {
        html += `<button type="button" class="${classes}" data-day="${day}" data-clickable="true" aria-label="Pilih tanggal ${day} ${monthNames[viewMonth]} ${viewYear}" aria-pressed="${isStart}">${day}</button>`;
      } else {
        html += `<span class="${classes}" aria-disabled="true">${day}</span>`;
      }
    }

    const totalCells = firstDay + daysInMonth;
    const remainder = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let i = 1; i <= remainder; i++) {
      html += `<span class="p-2 text-slate-300 select-none">${i}</span>`;
    }

    daysGrid.innerHTML = html;
  }

  prevBtn?.addEventListener('click', () => {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderCalendar();
  });

  nextBtn?.addEventListener('click', () => {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderCalendar();
  });

  daysGrid.addEventListener('click', (e) => {
    const dayEl = e.target.closest('button[data-day]');
    if (!dayEl || dayEl.dataset.clickable !== 'true') return;

    const dayNumber = parseInt(dayEl.dataset.day, 10);
    selectedStart = new Date(viewYear, viewMonth, dayNumber);
    selectedStart.setHours(0, 0, 0, 0);
    selectedEnd = new Date(selectedStart);
    selectedEnd.setDate(selectedEnd.getDate() + 7);

    updateInputs();
    renderCalendar();
  });

  if (!isBorrowed) {
    updateInputs();
  }
  renderCalendar();
}

async function handleConfirmBorrow(e) {
  e.preventDefault();
  const bookId = document.getElementById('borrowBookId')?.value;
  const startDate = document.getElementById('borrowStartDate')?.value;
  const endDate = document.getElementById('borrowEndDate')?.value;
  const conflictAlert = document.getElementById('conflictAlert');
  const btn = document.getElementById('btnConfirmBorrow');

  if (conflictAlert && !conflictAlert.classList.contains('hidden')) {
    alert('❌ Peminjaman ditolak karena jadwal bentrok dengan peminjam lain!');
    return;
  }

  try {
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<i class="fa-solid fa-spinner animate-spin mr-1"></i> Memproses...`;
    }

    const res = await fetch('/api/peminjaman', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookId, startDate, endDate })
    });

    const data = await res.json();

    if (res.ok) {
      const toast = document.getElementById('toastNotification');
      if (toast) {
        toast.classList.remove('hidden');
        setTimeout(() => {
          window.location.href = '/log-peminjaman';
        }, 1200);
      } else {
        alert('Buku berhasil dipinjam!');
        window.location.href = '/log-peminjaman';
      }
    } else {
      alert(`Gagal: ${data.message || 'Terjadi kesalahan'}`);
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<span>Konfirmasi peminjaman</span><i class="fa-solid fa-arrow-right text-[11px] ml-1"></i>`;
      }
    }
  } catch (err) {
    alert(`Error: ${err.message}`);
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<span>Konfirmasi peminjaman</span><i class="fa-solid fa-arrow-right text-[11px] ml-1"></i>`;
    }
  }
}

function switchLogTab(tabName) {
  const btnAktif = document.getElementById('tabBtnAktif');
  const btnRiwayat = document.getElementById('tabBtnRiwayat');
  const contentAktif = document.getElementById('tabContentAktif');
  const contentRiwayat = document.getElementById('tabContentRiwayat');

  if (tabName === 'aktif') {
    btnAktif.className = 'pb-3 border-b-2 border-slate-900 text-slate-900 transition-colors';
    btnRiwayat.className = 'pb-3 border-b-2 border-transparent text-slate-500 hover:text-slate-800 transition-colors';
    btnAktif?.setAttribute('aria-selected', 'true');
    btnRiwayat?.setAttribute('aria-selected', 'false');
    contentAktif?.classList.remove('hidden');
    contentRiwayat?.classList.add('hidden');
  } else {
    btnRiwayat.className = 'pb-3 border-b-2 border-slate-900 text-slate-900 transition-colors';
    btnAktif.className = 'pb-3 border-b-2 border-transparent text-slate-500 hover:text-slate-800 transition-colors';
    btnRiwayat?.setAttribute('aria-selected', 'true');
    btnAktif?.setAttribute('aria-selected', 'false');
    contentRiwayat?.classList.remove('hidden');
    contentAktif?.classList.add('hidden');
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeDetailModal?.();
    closeCancelModal?.();
  }
});

function confirmCancelLoan(loanId, title) {
  pendingCancelLoanId = loanId;
  const modal = document.getElementById('cancelConfirmModal');
  const titleEl = document.getElementById('cancelBookTitle');
  if (titleEl) titleEl.textContent = `"${title}"`;
  if (modal) modal.classList.remove('hidden');

  const btnConfirm = document.getElementById('btnConfirmCancel');
  if (btnConfirm) {
    btnConfirm.onclick = executeCancelLoan;
  }
}

function closeCancelModal() {
  const modal = document.getElementById('cancelConfirmModal');
  if (modal) modal.classList.add('hidden');
  pendingCancelLoanId = null;
}

async function executeCancelLoan() {
  if (!pendingCancelLoanId) return;

  try {
    const res = await fetch(`/api/peminjaman/${pendingCancelLoanId}`, {
      method: 'DELETE'
    });

    if (res.ok) {
      const itemEl = document.getElementById(`item-${pendingCancelLoanId}`);
      if (itemEl) itemEl.remove();

      const counter = document.getElementById('activeLoanCounter');
      const tabCount = document.getElementById('tabCountAktif');
      const badge = document.getElementById('sidebarActiveLoanBadge');

      const remaining = document.querySelectorAll('.loan-item').length;
      if (counter) counter.textContent = remaining;
      if (tabCount) tabCount.textContent = remaining;
      if (badge) badge.textContent = remaining;

      showToast('Peminjaman Dibatalkan', 'Buku kembali tersedia di katalog.');
      closeCancelModal();
    }
  } catch (err) {
    alert(`Gagal membatalkan: ${err.message}`);
  }
}

// Inisialisasi DOM
document.addEventListener('DOMContentLoaded', () => {
  loadBooksData();
  setupLiveSearch();
  setupCalendarInteraction();
});
