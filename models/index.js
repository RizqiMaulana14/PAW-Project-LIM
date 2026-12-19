// Inisialisasi relasi asosiasi antar-model dan fungsi sinkronisasi database
import { sequelize } from '../config/db.js';
import { Kategori } from './kategori.js';
import { Produk } from './produk.js';
import { Peminjaman } from './peminjaman.js';
import { User } from './user.js';

// Relasi Kategori <-> Produk
Kategori.hasMany(Produk, {
  foreignKey: 'kategori_id',
  as: 'produkList',
  onDelete: 'RESTRICT',
  onUpdate: 'CASCADE'
});

Produk.belongsTo(Kategori, {
  foreignKey: 'kategori_id',
  as: 'kategoriRel',
  onDelete: 'RESTRICT',
  onUpdate: 'CASCADE'
});

// Relasi Produk <-> Peminjaman
Produk.hasMany(Peminjaman, {
  foreignKey: 'produk_id',
  as: 'peminjamanList',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});

Peminjaman.belongsTo(Produk, {
  foreignKey: 'produk_id',
  as: 'produkRel',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE'
});

// Relasi User <-> Peminjaman
User.hasMany(Peminjaman, {
  foreignKey: 'user_id',
  as: 'peminjamanList',
  onDelete: 'SET NULL',
  onUpdate: 'CASCADE'
});

Peminjaman.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'userRel',
  onDelete: 'SET NULL',
  onUpdate: 'CASCADE'
});

// Verifikasi koneksi dan kesiapan skema database (dikelola via migrasi sequelize-cli)
export async function syncDatabase() {
  try {
    await sequelize.authenticate();
    return { success: true, message: 'Koneksi database PostgreSQL siap.' };
  } catch (err) {
    console.error('Peringatan saat memeriksa database:', err.message);
    return { success: false, error: err.message };
  }
}

export {
  sequelize,
  Kategori,
  Produk,
  Peminjaman,
  User
};

export default {
  sequelize,
  Kategori,
  Produk,
  Peminjaman,
  User,
  syncDatabase
};
