import { sequelize } from '../config/db.config.js';
import { Kategori } from './kategori.model.js';
import { Produk } from './produk.model.js';
import { Peminjaman } from './peminjaman.model.js';
import { User } from './user.model.js';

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
