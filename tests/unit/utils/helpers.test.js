import { describe, expect, it } from 'vitest';
import { filterItems, formatUptime } from '../../../utils/helpers.js';
import { buku } from '../../fixtures/katalog.js';

describe('Pencarian katalog', () => {
  const katalog = [buku, { nama: 'Pulang', penulis: 'Tere Liye' }];

  it('menemukan penulis meski huruf dan spasi pencarian berbeda', () => {
    expect(filterItems(katalog, '  fUaDi  ')).toEqual([buku]);
  });

  it('mengembalikan daftar kosong bila judul tidak ditemukan', () => {
    expect(filterItems(katalog, 'judul yang belum ada')).toEqual([]);
  });

  it('menampilkan seluruh katalog saat pencarian kosong', () => {
    expect(filterItems(katalog, '')).toEqual(katalog);
  });
});

describe('Durasi server aktif', () => {
  it('menampilkan 0 detik ketika server baru menyala', () => {
    expect(formatUptime(0)).toBe('0 detik');
  });

  it('mengubah 3661 detik menjadi jam, menit, dan detik', () => {
    expect(formatUptime(3661)).toBe('1 jam 1 menit 1 detik');
  });
});
