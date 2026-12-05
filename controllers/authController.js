// Controller autentikasi login, logout, dan profil pengguna
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { authConfig } from '../config/auth.js';
import { ROLES, getRolePermissions } from '../config/rbac.js';

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah.'
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah.'
      });
    }

    const payload = {
      id: user.id,
      kode_anggota: user.kode_anggota,
      nama: user.nama,
      email: user.email,
      role: user.role
    };

    const token = jwt.sign(payload, authConfig.jwtSecret, {
      expiresIn: authConfig.jwtExpiresIn
    });

    res.cookie(authConfig.cookieName, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: authConfig.cookieMaxAgeMs
    });

    const redirectTo = user.role === ROLES.PUSTAKAWAN ? '/admin' : '/katalog';

    return res.status(200).json({
      success: true,
      message: 'Login berhasil.',
      data: {
        user: {
          ...payload,
          permissions: getRolePermissions(user.role)
        },
        redirectTo
      }
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat proses login.',
      error: err.message
    });
  }
};

// POST /api/auth/logout
export const logout = (req, res) => {
  res.clearCookie(authConfig.cookieName);
  return res.status(200).json({
    success: true,
    message: 'Logout berhasil.'
  });
};

// GET /api/auth/me
export const getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    data: req.user
  });
};

export default {
  login,
  logout,
  getMe
};
