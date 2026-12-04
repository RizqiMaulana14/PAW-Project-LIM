// Model User (Pustakawan & Member) murni Sequelize ORM
import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';
import { ROLES } from '../config/rbac.js';

export const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  kode_anggota: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  nama: {
    type: DataTypes.STRING(150),
    allowNull: false
  },
  email: {
    type: DataTypes.STRING(150),
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  role: {
    type: DataTypes.STRING(30),
    allowNull: false,
    defaultValue: ROLES.MEMBER,
    validate: {
      isIn: [[ROLES.PUSTAKAWAN, ROLES.MEMBER]]
    }
  }
}, {
  tableName: 'users',
  timestamps: true,
  underscored: true
});

export default User;
