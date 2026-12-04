import { describe, expect, it, vi } from 'vitest';
import { postChatMessage } from '../../../controllers/chat.controller.js';
import { generateChatResponse } from '../../../services/gemini.service.js';
import { pertanyaan } from '../../fixtures/katalog.js';

vi.mock('../../../services/gemini.service.js', () => ({
  generateChatResponse: vi.fn()
}));

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Controller Chat (postChatMessage)', () => {
  it('mengembalikan 200 beserta reply saat service berhasil', async () => {
    generateChatResponse.mockResolvedValue('Rak Fiksi-03');
    const req = { body: { message: pertanyaan } };
    const res = createMockRes();

    await postChatMessage(req, res);

    expect(generateChatResponse).toHaveBeenCalledWith(pertanyaan);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { reply: 'Rak Fiksi-03' }
    });
  });

  it('mengembalikan 503 saat error berhubungan dengan GEMINI_API_KEY', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    generateChatResponse.mockRejectedValue(new Error('GEMINI_API_KEY belum diisi'));
    const res = createMockRes();

    await postChatMessage({ body: { message: pertanyaan } }, res);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false })
    );
  });

  it('mengembalikan 500 saat terjadi kesalahan umum pada service', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    generateChatResponse.mockRejectedValue(new Error('Timeout'));
    const res = createMockRes();

    await postChatMessage({ body: { message: pertanyaan } }, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Timeout'
    });
  });
});
