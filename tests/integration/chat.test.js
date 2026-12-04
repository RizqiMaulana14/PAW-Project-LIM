import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import chatRoutes from '../../routes/chat.routes.js';
import { genAI } from '../../config/gemini.js';
import { Produk } from '../../models/index.js';
import { buku, pertanyaan } from '../fixtures/katalog.js';

// Ganti akses PostgreSQL dan SDK Google. Route, Joi, controller, dan service tetap dijalankan.
vi.mock('../../models/index.js', () => ({
  Produk: { findAll: vi.fn() },
  Kategori: {}
}));
vi.mock('../../config/gemini.js', () => ({
  genAI: { getGenerativeModel: vi.fn() },
  GEMINI_MODEL: 'model-test'
}));

const app = express();
app.use(express.json());
app.use('/api', chatRoutes);
const generateContent = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  Produk.findAll.mockResolvedValue([buku]);
  genAI.getGenerativeModel.mockReturnValue({ generateContent });
});

describe('POST /api/chat', () => {
  it('200 | meneruskan konteks buku dan mengembalikan jawaban', async () => {
    generateContent.mockResolvedValue({
      response: { text: () => '  Ada di Rak Fiksi-03.  ' }
    });
    const res = await request(app).post('/api/chat').send({ message: '  ' + pertanyaan + '  ' });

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
    const res = await request(app).post('/api/chat').send(body);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, code: 400, message });
    expect(Produk.findAll).not.toHaveBeenCalled();
    expect(generateContent).not.toHaveBeenCalled();
  });

  it('503 | mengembalikan pesan layanan saat SDK menolak API key', async () => {
    generateContent.mockRejectedValue(new Error('API key invalid'));
    const res = await request(app).post('/api/chat').send({ message: pertanyaan });

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Layanan asisten AI sedang dinonaktifkan sementara');
  });

  it('500 | menangani jawaban kosong dari AI', async () => {
    generateContent.mockResolvedValue({ response: { text: () => '  ' } });
    const res = await request(app).post('/api/chat').send({ message: pertanyaan });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Respons dari layanan AI kosong.' });
  });
});
