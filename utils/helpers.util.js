/**
 * Memformat objek Date menjadi string waktu lokal berformat `YYYY-MM-DD HH:mm:ss WIB`.
 * @param {Date|string|number} [date=new Date()] - Nilai tanggal yang akan diformat.
 * @returns {string} String timestamp terformat WIB.
 */
export const formatTimestamp = (date = new Date()) => {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');

  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  const seconds = pad(d.getSeconds());

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds} WIB`;
};

/**
 * Mengubah durasi uptime server dalam detik menjadi format baca manusia (jam, menit, detik).
 * @param {number} uptimeSeconds - Lama server aktif dalam satuan detik.
 * @returns {string} String durasi uptime terformat.
 */
export const formatUptime = (uptimeSeconds) => {
  const seconds = Math.floor(uptimeSeconds % 60);
  const minutes = Math.floor((uptimeSeconds / 60) % 60);
  const hours = Math.floor(uptimeSeconds / 3600);

  const parts = [];
  if (hours > 0) parts.push(`${hours} jam`);
  if (minutes > 0) parts.push(`${minutes} menit`);
  parts.push(`${seconds} detik`);

  return parts.join(' ');
};

/**
 * Menyaring daftar objek berdasarkan kecocokan substring (case-insensitive) pada field tertentu.
 * @param {Array<Object>} items - Array data yang akan disaring.
 * @param {string} query - Kata kunci pencarian.
 * @param {string[]} [fields=['title', 'author', 'category', 'nama', 'penulis', 'kategori']] - Daftar nama properti yang dicari.
 * @returns {Array<Object>} Array item yang memenuhi kriteria pencarian.
 */
export const filterItems = (items, query, fields = ['title', 'author', 'category', 'nama', 'penulis', 'kategori']) => {
  if (!query || typeof query !== 'string') return items;
  const lowerQuery = query.toLowerCase().trim();

  return items.filter(item => {
    return fields.some(field => {
      const val = item[field];
      if (!val) return false;
      return String(val).toLowerCase().includes(lowerQuery);
    });
  });
};

/**
 * Mengembalikan kode warna ANSI terminal berdasarkan kategori status HTTP.
 * @param {number} statusCode - Kode status HTTP respons.
 * @returns {string} Escape sequence warna ANSI.
 */
export const getStatusColor = (statusCode) => {
  if (statusCode >= 200 && statusCode < 300) return '\x1b[32m';
  if (statusCode >= 300 && statusCode < 400) return '\x1b[33m';
  if (statusCode >= 400 && statusCode < 500) return '\x1b[35m';
  if (statusCode >= 500) return '\x1b[31m';
  return '\x1b[37m';
};

/**
 * Membersihkan teks input dari null byte, blok script/style, dan tag HTML berbahaya.
 * @param {string|*} value - Nilai input yang akan disanitasi.
 * @returns {string|*} Teks yang telah dibersihkan, atau nilai asli apabila bukan string.
 */
export const sanitizeText = (value) => {
  if (typeof value !== 'string') return value;
  return value
    .replace(/\0/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]*>?/g, '')
    .replace(/[<>]/g, '')
    .trim();
};

/**
 * Melakukan sanitasi pada seluruh properti string dari sebuah objek payload,
 * dengan pengecualian field sensitif seperti password agar karakter khusus tetap utuh.
 * @param {Object} data - Objek payload request yang akan disanitasi.
 * @param {string[]} [excludedKeys=['password']] - Daftar nama field yang tidak disanitasi.
 * @returns {Object} Objek baru berisi nilai yang sudah disanitasi.
 */
export const sanitizeObject = (data, excludedKeys = ['password']) => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return data;
  const cleaned = {};
  for (const [key, val] of Object.entries(data)) {
    if (typeof val === 'string' && !excludedKeys.includes(key)) {
      cleaned[key] = sanitizeText(val);
    } else {
      cleaned[key] = val;
    }
  }
  return cleaned;
};

/**
 * Menormalkan record model Produk Sequelize menjadi objek DTO yang konsisten untuk API dan view.
 * @param {Object|null} item - Instance model Produk atau plain object dari database.
 * @returns {Object|null} Objek buku terformat atau `null` apabila input kosong.
 */
export const formatProduct = (item) => {
  if (!item) return null;
  const raw = item.toJSON ? item.toJSON() : item;
  const kategoriNama = raw.kategoriRel?.nama || 'Umum';

  return {
    id: raw.id,
    kode: raw.kode || `BOK-${String(raw.id).padStart(3, '0')}`,
    nama: raw.nama,
    title: raw.nama,
    penulis: raw.penulis,
    author: raw.penulis,
    kategori_id: raw.kategori_id,
    kategori: kategoriNama,
    category: kategoriNama,
    status: raw.status || 'Tersedia',
    lokasi_rak: raw.lokasi_rak || 'Rak Umum',
    lokasiRak: raw.lokasi_rak || 'Rak Umum',
    tahun: Number(raw.tahun || 2024),
    cover_bg: raw.cover_bg || 'bg-slate-100',
    coverBg: raw.cover_bg || 'bg-slate-100',
    deskripsi: raw.deskripsi || '',
    description: raw.deskripsi || '',
    created_at: raw.createdAt || raw.created_at,
    updated_at: raw.updatedAt || raw.updated_at
  };
};

export default {
  formatTimestamp,
  formatUptime,
  filterItems,
  getStatusColor,
  sanitizeText,
  sanitizeObject,
  formatProduct
};
