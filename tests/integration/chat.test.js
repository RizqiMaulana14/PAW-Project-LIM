import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authConfig } from '../../config/auth.config.js';
import { ROLES } from '../../config/rbac.config.js';
import { extractUser } from '../../middlewares/auth.middleware.js';
import chatRoutes from '../../routes/chat.routes.js';
import { genAI } from '../../config/gemini.config.js';
import { Produk } from '../../models/index.js';
import { buku, pertanyaan } from '../fixtures/katalog.fixture.js';

vi.mock('../../models/index.js', () => ({
  sequelize: {},
  Produk: { findAll: vi.fn() },
  Kategori: {},
  Peminjaman: {}
}));
vi.mock('../../config/db.config.js', () => ({ testDbConnection: vi.fn() }));
vi.mock('../../services/telegram.service.js', () => ({
  notifyAdminPeminjaman: vi.fn(),
  notifyAdminPembatalanPeminjaman: vi.fn()
}));
vi.mock('../../config/gemini.config.js', () => ({
  genAI: { getGenerativeModel: vi.fn() },
  GEMINI_MODEL: 'model-test'
}));

const app = express();
app.use(express.json());
app.use(extractUser);
app.use('/api', chatRoutes);
const generateContent = vi.fn();

const memberToken = jwt.sign(
  { id: 2, kode_anggota: 'MBR-001', nama: 'Naya Aulia', email: 'naya@lim.ac.id', role: ROLES.MEMBER },
  authConfig.jwtSecret,
  { expiresIn: '1h' }
);

beforeEach(() => {
  vi.resetAllMocks();
  Produk.findAll.mockResolvedValue([buku]);
  genAI.getGenerativeModel.mockReturnValue({ generateContent });
});

describe('POST /api/chat', () => {
  it('401 | menolak request tanpa token autentikasi', async () => {
    const res = await request(app).post('/api/chat').send({ message: pertanyaan });

    expect(res.status).toBe(401);
    expect(Produk.findAll).not.toHaveBeenCalled();
  });

  it('200 | meneruskan konteks buku dan mengembalikan jawaban', async () => {
    generateContent.mockResolvedValue({
      response: { text: () => '  Ada di Rak Fiksi-03.  ' }
    });
    const res = await request(app)
      .post('/api/chat')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ message: '  ' + pertanyaan + '  ' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { reply: 'Ada di Rak Fiksi-03.' } });
    expect(Produk.findAll).toHaveBeenCalledOnce();
    const [prompt] = generateContent.mock.calls[0];
    expect(prompt).toContain(buku.nama);
    expect(prompt).toContain(buku.lokasi_rak);
    expect(prompt).toContain(`<user_query>\n${pertanyaan}\n</user_query>`);
  });

  it.each([
    ['pesan kosong', { message: '   ' }, 'Pesan pertanyaan tidak boleh kosong.'],
    ['501 karakter', { message: 'a'.repeat(501) }, 'Pesan pertanyaan maksimal 500 karakter.'],
    ['tanpa field message', {}, 'Field message wajib disertakan.']
  ])('400 | menolak %s sebelum memanggil katalog dan AI', async (_label, body, message) => {
    const res = await request(app)
      .post('/api/chat')
      .set('Authorization', `Bearer ${memberToken}`)
      .send(body);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, code: 400, message });
    expect(Produk.findAll).not.toHaveBeenCalled();
    expect(generateContent).not.toHaveBeenCalled();
  });

  it('503 | mengembalikan pesan layanan saat SDK menolak API key', async () => {
    generateContent.mockRejectedValue(new Error('API key invalid'));
    const res = await request(app)
      .post('/api/chat')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ message: pertanyaan });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Layanan asisten AI sedang dinonaktifkan sementara');
  });

  it('429 | mengembalikan pesan kuota habis saat API mencapai batas penggunaan', async () => {
    const quotaErr = new Error('429 Resource has been exhausted (check quota)');
    quotaErr.status = 429;
    generateContent.mockRejectedValue(quotaErr);

    const res = await request(app)
      .post('/api/chat')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ message: pertanyaan });

    expect(res.status).toBe(429);
    expect(res.body).toEqual({
      success: false,
      message: 'Kuota atau batas penggunaan layanan AI saat ini telah habis. Silakan coba lagi beberapa saat nanti.'
    });
  });

  it('503 | mengembalikan pesan layanan sibuk saat model mengalami high demand', async () => {
    const overloadErr = new Error('[503 Service Unavailable] This model is currently experiencing high demand.');
    overloadErr.status = 503;
    generateContent.mockRejectedValue(overloadErr);

    const res = await request(app)
      .post('/api/chat')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ message: pertanyaan });

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      success: false,
      message: 'Layanan AI sedang sibuk karena lonjakan trafik. Silakan coba kirim ulang beberapa saat lagi.'
    });
  });

  it('500 | menangani jawaban kosong dari AI', async () => {
    generateContent.mockResolvedValue({ response: { text: () => '  ' } });
    const res = await request(app)
      .post('/api/chat')
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ message: pertanyaan });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      success: false,
      message: 'Respons dari layanan AI kosong. Silakan coba kirim ulang pertanyaan Anda.'
    });
  });
});
