import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as geminiConfig from '../../../config/gemini.config.js';
import { Produk } from '../../../models/index.js';
import { generateChatResponse } from '../../../services/gemini.service.js';
import { buku, bukuDipinjam, pertanyaan } from '../../fixtures/katalog.fixture.js';

vi.mock('../../../models/index.js', () => ({
  Produk: { findAll: vi.fn() },
  Kategori: {}
}));

vi.mock('../../../config/gemini.config.js', () => ({
  genAI: { getGenerativeModel: vi.fn() },
  GEMINI_MODEL: 'gemini-test'
}));

describe('Service Gemini (generateChatResponse)', () => {
  const generateContent = vi.fn();

  beforeEach(() => {
    geminiConfig.genAI.getGenerativeModel = vi.fn().mockReturnValue({ generateContent });
  });

  it('menyuntikkan ringkasan katalog database ke prompt dan mengembalikan jawaban rapi', async () => {
    Produk.findAll.mockResolvedValue([buku, bukuDipinjam]);
    generateContent.mockResolvedValue({
      response: { text: () => '  Buku tersedia di Rak Fiksi-03.  ' }
    });

    const reply = await generateChatResponse(pertanyaan);

    expect(reply).toBe('Buku tersedia di Rak Fiksi-03.');
    const [prompt] = generateContent.mock.calls[0];
    expect(prompt).toContain('Total Koleksi: 2 buku (1 Tersedia, 1 Sedang Dipinjam)');
    expect(prompt).toContain(buku.nama);
    expect(prompt).toContain(bukuDipinjam.nama);
  });

  it('tetap memanggil Gemini dengan pesan fallback bila katalog kosong', async () => {
    Produk.findAll.mockResolvedValue([]);
    generateContent.mockResolvedValue({
      response: { text: () => 'Koleksi buku sedang kosong.' }
    });

    const reply = await generateChatResponse('Ada buku apa saja?');

    expect(reply).toBe('Koleksi buku sedang kosong.');
    expect(generateContent.mock.calls[0][0]).toContain(
      'Saat ini belum ada koleksi buku yang terdaftar di database perpustakaan LIM.'
    );
  });

  it('tetap berjalan dengan konteks fallback saat query database gagal', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    Produk.findAll.mockRejectedValue(new Error('DB down'));
    generateContent.mockResolvedValue({
      response: { text: () => 'Maaf katalog belum bisa dimuat.' }
    });

    const reply = await generateChatResponse(pertanyaan);

    expect(reply).toBe('Maaf katalog belum bisa dimuat.');
    expect(consoleSpy).toHaveBeenCalled();
    expect(generateContent.mock.calls[0][0]).toContain('Gagal memuat katalog buku dari database.');
  });

  it('melempar error ketika respons dari Gemini kosong', async () => {
    Produk.findAll.mockResolvedValue([buku]);
    generateContent.mockResolvedValue({
      response: { text: () => '   ' }
    });

    await expect(generateChatResponse(pertanyaan)).rejects.toThrow('Respons dari layanan AI kosong.');
  });

  it('melempar error 429 saat simulasi kuota habis diaktifkan', async () => {
    process.env.SIMULATE_AI_QUOTA_EXCEEDED = 'true';
    try {
      await expect(generateChatResponse(pertanyaan)).rejects.toMatchObject({
        status: 429,
        code: 'QUOTA_EXCEEDED'
      });
    } finally {
      delete process.env.SIMULATE_AI_QUOTA_EXCEEDED;
    }
  });
});
