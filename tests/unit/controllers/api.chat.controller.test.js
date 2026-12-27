import { describe, expect, it, vi } from 'vitest';
import { postChatMessage } from '../../../controllers/api.controller.js';
import { generateChatResponse } from '../../../services/gemini.service.js';
import { pertanyaan } from '../../fixtures/katalog.fixture.js';

vi.mock('../../../models/index.js', () => ({
  sequelize: {},
  Produk: {},
  Kategori: {},
  Peminjaman: {}
}));
vi.mock('../../../config/db.config.js', () => ({ testDbConnection: vi.fn() }));
vi.mock('../../../services/telegram.service.js', () => ({
  notifyAdminPeminjaman: vi.fn(),
  notifyAdminPembatalanPeminjaman: vi.fn()
}));
vi.mock('../../../services/gemini.service.js', async () => {
  const actual = await vi.importActual('../../../services/gemini.service.js');
  return {
    ...actual,
    generateChatResponse: vi.fn()
  };
});

function createMockRes() {
  const res = {};
  res.set = vi.fn().mockReturnValue(res);
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Controller Chat (postChatMessage)', () => {
  it('mengembalikan 200 beserta reply dan header latency saat service berhasil', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    generateChatResponse.mockResolvedValue('Rak Fiksi-03');
    const req = { body: { message: pertanyaan } };
    const res = createMockRes();

    await postChatMessage(req, res);

    expect(generateChatResponse).toHaveBeenCalledWith(pertanyaan);
    expect(res.set).toHaveBeenCalledWith('X-AI-Latency-Ms', expect.stringMatching(/^\d+$/));
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { reply: 'Rak Fiksi-03' }
    });
  });

  it('mengembalikan 503 saat error berhubungan dengan GEMINI_API_KEY tanpa membocorkan kredensial', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    generateChatResponse.mockRejectedValue(new Error('API_KEY_INVALID: AIzaSySECRET123'));
    const res = createMockRes();

    await postChatMessage({ body: { message: pertanyaan } }, res);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false })
    );
    const body = res.json.mock.calls[0][0];
    expect(body.message).not.toContain('AIzaSySECRET123');
  });

  it('mengembalikan 429 saat kuota atau rate limit layanan AI habis', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const quotaErr = new Error('429 Too Many Requests: RESOURCE_EXHAUSTED');
    quotaErr.status = 429;
    generateChatResponse.mockRejectedValue(quotaErr);
    const res = createMockRes();

    await postChatMessage({ body: { message: pertanyaan } }, res);

    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Kuota atau batas penggunaan layanan AI saat ini telah habis. Silakan coba lagi beberapa saat nanti.'
    });
  });

  it('mengembalikan 503 saat server AI sedang sibuk (high demand)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const overloadErr = new Error('[503 Service Unavailable] This model is currently experiencing high demand.');
    overloadErr.status = 503;
    generateChatResponse.mockRejectedValue(overloadErr);
    const res = createMockRes();

    await postChatMessage({ body: { message: pertanyaan } }, res);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Layanan AI sedang sibuk karena lonjakan trafik. Silakan coba kirim ulang beberapa saat lagi.'
    });
  });

  it('mengembalikan 500 dengan pesan aman saat terjadi kesalahan umum pada service', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    generateChatResponse.mockRejectedValue(new Error('Internal SDK failure at https://internal.example'));
    const res = createMockRes();

    await postChatMessage({ body: { message: pertanyaan } }, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Terjadi kesalahan saat memproses pertanyaan Anda. Silakan coba beberapa saat lagi.'
    });
  });
});
