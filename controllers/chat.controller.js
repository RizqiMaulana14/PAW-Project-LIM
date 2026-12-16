// Controller untuk menangani endpoint AI Assistant Chat
import { generateChatResponse } from '../services/gemini.service.js';

function classifyAiError(err) {
  const rawMessage = String(err?.message || '');
  const status = err?.status || err?.statusCode;
  const code = err?.code;

  const isApiKeyError =
    code === 'MISSING_API_KEY' ||
    status === 401 ||
    /GEMINI_API_KEY|API[_ ]?KEY|API_KEY_INVALID|unregistered callers/i.test(rawMessage);

  if (isApiKeyError) {
    return {
      statusCode: 503,
      userMessage: 'Layanan asisten AI sedang dinonaktifkan sementara (konfigurasi API Key belum tersedia atau tidak valid).'
    };
  }

  const isQuotaError =
    code === 'QUOTA_EXCEEDED' ||
    status === 429 ||
    /429|quota|rate[_ ]?limit|resource[_ ]?exhausted|resource has been exhausted|too many requests/i.test(rawMessage);

  if (isQuotaError) {
    return {
      statusCode: 429,
      userMessage: 'Kuota atau batas penggunaan layanan AI saat ini telah habis. Silakan coba lagi beberapa saat nanti.'
    };
  }

  const isServiceUnavailableError =
    status === 503 ||
    /503|service unavailable|high demand|overloaded|temporarily unavailable/i.test(rawMessage);

  if (isServiceUnavailableError) {
    return {
      statusCode: 503,
      userMessage: 'Layanan AI sedang sibuk karena lonjakan trafik. Silakan coba kirim ulang beberapa saat lagi.'
    };
  }

  if (rawMessage === 'Respons dari layanan AI kosong.') {
    return {
      statusCode: 500,
      userMessage: 'Respons dari layanan AI kosong. Silakan coba kirim ulang pertanyaan Anda.'
    };
  }

  return {
    statusCode: 500,
    userMessage: 'Terjadi kesalahan saat memproses pertanyaan Anda. Silakan coba beberapa saat lagi.'
  };
}

export async function postChatMessage(req, res) {
  const startTime = Date.now();

  try {
    const { message } = req.body;

    // Memproses pesan melalui Gemini service dengan context perpustakaan
    const reply = await generateChatResponse(message);
    const latencyMs = Date.now() - startTime;

    console.info(`\x1b[36m[CHAT OK]\x1b[0m latency=${latencyMs}ms`);
    if (typeof res.set === 'function') {
      res.set('X-AI-Latency-Ms', String(latencyMs));
    }

    return res.status(200).json({
      success: true,
      data: {
        reply
      }
    });
  } catch (err) {
    const latencyMs = Date.now() - startTime;
    const { statusCode, userMessage } = classifyAiError(err);

    // Log detail error hanya di sisi server (tidak membocorkan detail/API key ke pengguna)
    console.error(`\x1b[31m[CHAT ERROR]\x1b[0m status=${statusCode} latency=${latencyMs}ms detail=${err?.message || 'Unknown error'}`);

    return res.status(statusCode).json({
      success: false,
      message: userMessage
    });
  }
}

export default {
  postChatMessage
};
