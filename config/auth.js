// Konfigurasi autentikasi JWT dan HttpOnly Cookie
import 'dotenv/config';

export const authConfig = {
  jwtSecret: process.env.JWT_SECRET || 'lim-library-super-secret-jwt-key-dev',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  cookieName: 'lim_auth_token',
  cookieMaxAgeMs: 24 * 60 * 60 * 1000,
  bcryptSaltRounds: 10
};

export default authConfig;
