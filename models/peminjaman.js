// Model Peminjaman murni Sequelize ORM
import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Peminjaman = sequelize.define('Peminjaman', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  kode: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  produk_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'produk',
      key: 'id'
    }
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'users',
      key: 'id'
    }
  },
  peminjam_nama: {
    type: DataTypes.STRING(150),
    allowNull: false
  },
  tanggal_pinjam: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  tanggal_kembali: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  sisa_waktu: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  status: {
    type: DataTypes.STRING(50),
    allowNull: false,
    defaultValue: 'Sedang dipinjam',
    validate: {
      isIn: [['Sedang dipinjam', 'Jatuh tempo', 'Dikembalikan', 'Dibatalkan']]
    }
  },
  catatan: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'peminjaman',
  timestamps: true,
  underscored: true,
  indexes: [
    { name: 'idx_peminjaman_produk_id', fields: ['produk_id'] },
    { name: 'idx_peminjaman_user_id', fields: ['user_id'] },
    { name: 'idx_peminjaman_status', fields: ['status'] }
  ]
});

export default Peminjaman;
