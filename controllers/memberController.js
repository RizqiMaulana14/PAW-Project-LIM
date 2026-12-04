// Controller manajemen member oleh pustakawan
import bcrypt from 'bcrypt';
import { User } from '../models/index.js';
import { authConfig } from '../config/auth.js';
import { ROLES } from '../config/rbac.js';

// GET /api/members - Daftar semua member
export const getMembers = async (req, res) => {
  try {
    const members = await User.findAll({
      where: { role: ROLES.MEMBER },
      attributes: ['id', 'kode_anggota', 'nama', 'email', 'role', 'created_at'],
      order: [['id', 'ASC']]
    });

    return res.status(200).json({
      success: true,
      data: members
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar member.',
      error: err.message
    });
  }
};

// POST /api/members - Pustakawan mendaftarkan member baru
export const createMember = async (req, res) => {
  try {
    const nama = req.body.nama.trim();
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar pada sistem.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, authConfig.bcryptSaltRounds);
    const maxId = await User.max('id');
    const nextId = (Number(maxId) || 0) + 1;
    const kode_anggota = `MBR-${String(nextId).padStart(3, '0')}`;

    const newMember = await User.create({
      kode_anggota,
      nama,
      email,
      password: hashedPassword,
      role: ROLES.MEMBER
    });

    return res.status(201).json({
      success: true,
      message: 'Member baru berhasil didaftarkan.',
      data: {
        id: newMember.id,
        kode_anggota: newMember.kode_anggota,
        nama: newMember.nama,
        email: newMember.email,
        role: newMember.role
      }
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message || 'Gagal mendaftarkan member baru.'
    });
  }
};

// DELETE /api/members/:id - Hapus akun member
export const deleteMember = async (req, res) => {
  try {
    const member = await User.findOne({
      where: { id: req.params.id, role: ROLES.MEMBER }
    });

    if (!member) {
      return res.status(404).json({
        success: false,
        message: 'Data member tidak ditemukan.'
      });
    }

    await member.destroy();

    return res.status(200).json({
      success: true,
      message: `Member "${member.nama}" berhasil dihapus.`
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus data member.',
      error: err.message
    });
  }
};

export default {
  getMembers,
  createMember,
  deleteMember
};
