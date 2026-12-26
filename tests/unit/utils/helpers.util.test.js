import { describe, expect, it } from 'vitest';
import {
  filterItems,
  formatTimestamp,
  formatUptime,
  getStatusColor,
  sanitizeObject,
  sanitizeText
} from '../../../utils/helpers.util.js';
import { buku } from '../../fixtures/katalog.fixture.js';

describe('Pencarian katalog (filterItems)', () => {
  const katalog = [buku, { nama: 'Pulang', penulis: 'Tere Liye' }];

  it('menemukan penulis meski huruf dan spasi pencarian berbeda', () => {
    expect(filterItems(katalog, '  fUaDi  ')).toEqual([buku]);
  });

  it('mengembalikan daftar kosong bila judul tidak ditemukan', () => {
    expect(filterItems(katalog, 'judul yang belum ada')).toEqual([]);
  });

  it('menampilkan seluruh katalog saat pencarian kosong atau bukan string', () => {
    expect(filterItems(katalog, '')).toEqual(katalog);
    expect(filterItems(katalog, null)).toEqual(katalog);
  });
});

describe('Durasi server aktif (formatUptime)', () => {
  it('menampilkan 0 detik ketika server baru menyala', () => {
    expect(formatUptime(0)).toBe('0 detik');
  });

  it('mengubah 3661 detik menjadi jam, menit, dan detik', () => {
    expect(formatUptime(3661)).toBe('1 jam 1 menit 1 detik');
  });
});

describe('Format timestamp (formatTimestamp)', () => {
  it('memformat tanggal menjadi YYYY-MM-DD HH:mm:ss WIB', () => {
    const sampleDate = new Date(2026, 4, 9, 8, 5, 3);
    expect(formatTimestamp(sampleDate)).toBe('2026-05-09 08:05:03 WIB');
  });
});

describe('Warna status HTTP (getStatusColor)', () => {
  it.each([
    [200, '\x1b[32m'],
    [302, '\x1b[33m'],
    [404, '\x1b[35m'],
    [500, '\x1b[31m'],
    [100, '\x1b[37m']
  ])('mengembalikan kode warna ANSI yang sesuai untuk status %i', (status, color) => {
    expect(getStatusColor(status)).toBe(color);
  });
});

describe('Sanitasi input (sanitizeText & sanitizeObject)', () => {
  it('menghapus spasi tepi, tag HTML, dan blok script tanpa merusak teks valid', () => {
    expect(sanitizeText('  Rizki Ramadan  ')).toBe('Rizki Ramadan');
    expect(sanitizeText(' <b>tes</b> ')).toBe('tes');
    expect(sanitizeText('<script>alert(1)</script>')).toBe('');
    expect(sanitizeText('<img src=x onerror=alert(1)>')).toBe('');
  });

  it('membersihkan field string pada object kecuali password', () => {
    const result = sanitizeObject({
      nama: '  <b>Budi</b>  ',
      password: '<pass>123'
    });

    expect(result.nama).toBe('Budi');
    expect(result.password).toBe('<pass>123');
  });
});
