export const buku = {
  id: 7,
  kode: 'BOK-007',
  nama: 'Negeri 5 Menara',
  penulis: 'Ahmad Fuadi',
  kategori_id: 1,
  kategoriRel: { id: 1, nama: 'Novel', deskripsi: 'Karya fiksi naratif' },
  status: 'Tersedia',
  lokasi_rak: 'Rak Fiksi-03',
  tahun: 2009,
  cover_bg: 'bg-amber-50',
  deskripsi: 'Kisah enam santri dari berbagai daerah yang menuntut ilmu di Pondok Madani.'
};

export const bukuDipinjam = {
  id: 8,
  kode: 'BOK-008',
  nama: 'Laut Bercerita',
  penulis: 'Leila S. Chudori',
  kategori_id: 2,
  kategoriRel: { id: 2, nama: 'Fiksi Historis', deskripsi: 'Fiksi berlatar sejarah' },
  status: 'Dipinjam',
  lokasi_rak: 'Rak Fiksi-01',
  tahun: 2017,
  cover_bg: 'bg-slate-100',
  deskripsi: 'Kisah aktivis mahasiswa era 1998.'
};

export const katalogList = [buku, bukuDipinjam];

export const kategoriList = [
  { id: 1, nama: 'Novel', deskripsi: 'Karya fiksi naratif' },
  { id: 2, nama: 'Fiksi Historis', deskripsi: 'Fiksi berlatar sejarah' }
];

export const loanActive = {
  id: 1,
  kode: 'LOAN-001',
  produk_id: 8,
  peminjam_nama: 'Naya Aulia',
  tanggal_pinjam: '12 Juni 2025',
  tanggal_kembali: '19 Juni 2025',
  sisa_waktu: '4 hari lagi',
  status: 'Sedang dipinjam',
  catatan: 'Peminjaman reguler',
  produkRel: bukuDipinjam
};

export const loanHistory = {
  id: 2,
  kode: 'LOAN-002',
  produk_id: 7,
  peminjam_nama: 'Naya Aulia',
  tanggal_pinjam: '01 Juni 2025',
  tanggal_kembali: '08 Juni 2025',
  sisa_waktu: 'Selesai',
  status: 'Dikembalikan',
  catatan: 'Dikembalikan tepat waktu',
  produkRel: buku
};

export const pertanyaan = 'Di rak mana buku Negeri 5 Menara?';
