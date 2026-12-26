import { Bot } from 'node-telegram-bot-api';
import { telegramConfig } from '../config/telegram.config.js';
import {
  getLibraryStatistics,
  getLibraryTotalPerCategory,
  searchBookLibraryStatus
} from './library.service.js';

let botInstance = null;

function isTestEnvironment() {
  return process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);
}

export function isAdminChat(chatId) {
  if (!telegramConfig.telegramChatID) return false;
  return String(chatId) === String(telegramConfig.telegramChatID).trim();
}

export function formatLibraryStatisticsMessage(stats) {
  return [
    '📊 *STATISTIK PERPUSTAKAAN LIM*',
    '',
    `📚 Total Koleksi Buku : ${stats.totalBooks}`,
    `✅ Buku Tersedia      : ${stats.availableBooks}`,
    `📖 Sedang Dipinjam    : ${stats.borrowedBooks}`,
    `🏷️ Total Kategori     : ${stats.totalCategories}`,
    `🔄 Peminjaman Aktif   : ${stats.activeLoans}`
  ].join('\n');
}

export function formatCategorySummaryMessage(categories) {
  if (!categories || categories.length === 0) {
    return '🏷️ Belum ada data kategori dengan koleksi buku.';
  }

  const lines = categories.map(
    (cat, idx) =>
      `${idx + 1}. *${cat.kategori}* — Total: ${cat.total} (Tersedia: ${cat.available}, Dipinjam: ${cat.borrowed})`
  );

  return ['🏷️ *REKAP KOLEKSI PER KATEGORI*', '', ...lines].join('\n');
}

export function formatBookSearchMessage(keyword, books) {
  if (!books || books.length === 0) {
    return `🔍 Tidak ditemukan buku dengan kata kunci "${keyword}".`;
  }

  const lines = books.map((b, idx) => {
    const statusIcon = b.status === 'Tersedia' ? '✅' : '📖';
    return `${idx + 1}. *[${b.kode}] ${b.nama}*\n   Penulis: ${b.penulis} | Kategori: ${b.kategori}\n   Status: ${statusIcon} ${b.status} | Lokasi: ${b.lokasi_rak}`;
  });

  return [`🔍 *HASIL PENCARIAN: "${keyword}"*`, '', ...lines].join('\n');
}

function registerBotCommands(bot) {

  bot.command('start', async (ctx) => {
    const chatId = ctx.chat?.id;

    if (!isAdminChat(chatId)) {
      await ctx.reply({
        text: 'Halo! Bot ini khusus untuk Admin / Pustakawan LIM. Akses perintah administratif dibatasi hanya untuk akun admin terdaftar.'
      });
      return;
    }

    const welcomeText = [
      '👋 *Halo Admin Pustaka LIM!*',
      'Bot Telegram aktif dan terhubung dengan database perpustakaan.',
      '',
      '*Perintah yang tersedia:*',
      '/statistik — Lihat ringkasan statistik koleksi & peminjaman',
      '/kategori — Lihat jumlah buku per kategori',
      '/cari <kata kunci> — Cari status & lokasi rak buku (contoh: `/cari bumi`)',
      '',
      '🔔 Notifikasi otomatis akan dikirim ke chat ini setiap kali ada transaksi peminjaman atau pembatalan dari aplikasi web.'
    ].join('\n');

    await ctx.reply({ text: welcomeText, parse_mode: 'Markdown' });
  });

  bot.command('statistik', async (ctx) => {
    const chatId = ctx.chat?.id;

    if (!isAdminChat(chatId)) {
      await ctx.reply({ text: '⛔ Akses ditolak. Perintah ini hanya untuk Admin/Pustakawan.' });
      return;
    }

    try {
      const stats = await getLibraryStatistics();
      await ctx.reply({
        text: formatLibraryStatisticsMessage(stats),
        parse_mode: 'Markdown'
      });
    } catch (err) {
      console.error('\x1b[31m[TELEGRAM]\x1b[0m Gagal memproses /statistik:', err.message);
      await ctx.reply({ text: '❌ Gagal mengambil data statistik dari database. Silakan coba lagi.' });
    }
  });

  bot.command('kategori', async (ctx) => {
    const chatId = ctx.chat?.id;

    if (!isAdminChat(chatId)) {
      await ctx.reply({ text: '⛔ Akses ditolak. Perintah ini hanya untuk Admin/Pustakawan.' });
      return;
    }

    try {
      const categories = await getLibraryTotalPerCategory();
      await ctx.reply({
        text: formatCategorySummaryMessage(categories),
        parse_mode: 'Markdown'
      });
    } catch (err) {
      console.error('\x1b[31m[TELEGRAM]\x1b[0m Gagal memproses /kategori:', err.message);
      await ctx.reply({ text: '❌ Gagal mengambil data kategori dari database. Silakan coba lagi.' });
    }
  });

  bot.command('cari', async (ctx) => {
    const chatId = ctx.chat?.id;

    if (!isAdminChat(chatId)) {
      await ctx.reply({ text: '⛔ Akses ditolak. Perintah ini hanya untuk Admin/Pustakawan.' });
      return;
    }

    const keyword = String(ctx.match || '').trim();
    if (!keyword) {
      await ctx.reply({
        text: 'ℹ️ Gunakan format: `/cari <judul/penulis/kode/kategori>`\nContoh: `/cari laskar`',
        parse_mode: 'Markdown'
      });
      return;
    }

    try {
      const books = await searchBookLibraryStatus(keyword);
      await ctx.reply({
        text: formatBookSearchMessage(keyword, books),
        parse_mode: 'Markdown'
      });
    } catch (err) {
      console.error('\x1b[31m[TELEGRAM]\x1b[0m Gagal memproses /cari:', err.message);
      await ctx.reply({ text: '❌ Gagal mencari data buku dari database. Silakan coba lagi.' });
    }
  });

  bot.catch((err) => {
    console.error('\x1b[31m[TELEGRAM HANDLER ERROR]\x1b[0m', err?.message || err);
  });
}

export function startTelegramBot() {
  if (isTestEnvironment()) {
    return { active: false, message: 'Dinonaktifkan pada mode test' };
  }

  if (!telegramConfig.telegramToken) {
    console.warn('\x1b[33m[TELEGRAM]\x1b[0m TELEGRAM_BOT_TOKEN belum diset di .env. Bot tidak dijalankan.');
    return { active: false, message: 'TELEGRAM_BOT_TOKEN belum diset' };
  }

  if (botInstance) {
    return { active: true, message: 'Bot Telegram sudah aktif (Long Polling)' };
  }

  try {
    botInstance = new Bot(telegramConfig.telegramToken);
    registerBotCommands(botInstance);

    botInstance.startPolling().catch((err) => {
      console.error('\x1b[31m[TELEGRAM POLLING ERROR]\x1b[0m', err?.message || err);
    });

    return {
      active: true,
      message: telegramConfig.telegramChatID
        ? 'Aktif (Long Polling + Notifikasi Admin)'
        : 'Aktif (Long Polling, TELEGRAM_CHAT_ID belum diset)'
    };
  } catch (err) {
    console.error('\x1b[31m[TELEGRAM]\x1b[0m Gagal menginisialisasi bot:', err.message);
    botInstance = null;
    return { active: false, message: `Gagal inisialisasi: ${err.message}` };
  }
}

export async function stopTelegramBot() {
  if (botInstance) {
    try {
      botInstance.stop();
    } catch {

    }
    botInstance = null;
  }
}

export async function sendAdminNotification(text) {
  if (isTestEnvironment()) {
    return { sent: false, reason: 'test_env' };
  }

  if (!telegramConfig.isConfigured || !botInstance) {
    console.warn('\x1b[33m[TELEGRAM]\x1b[0m Notifikasi dilewati (bot atau TELEGRAM_CHAT_ID belum dikonfigurasi).');
    return { sent: false, reason: 'not_configured' };
  }

  try {
    await botInstance.api.sendMessage({
      chat_id: telegramConfig.telegramChatID,
      text,
      parse_mode: 'Markdown'
    });
    return { sent: true };
  } catch (err) {
    console.error('\x1b[31m[TELEGRAM]\x1b[0m Gagal mengirim notifikasi ke admin:', err?.message || err);
    return { sent: false, reason: err?.message || String(err) };
  }
}

export async function notifyAdminPeminjaman({
  kode,
  bookKode,
  title,
  author,
  peminjamNama,
  startDate,
  endDate,
  status = 'Sedang dipinjam'
}) {
  const message = [
    '📚 *PEMINJAMAN BARU*',
    '',
    `Kode Transaksi : ${kode}`,
    `Nama Peminjam  : ${peminjamNama}`,
    `Buku           : ${title} (${bookKode || '-'})`,
    `Penulis        : ${author || '-'}`,
    `Tanggal Pinjam : ${startDate}`,
    `Batas Kembali  : ${endDate}`,
    '',
    `Status: *${status}*`
  ].join('\n');

  return sendAdminNotification(message);
}

export async function notifyAdminPembatalanPeminjaman({
  kode,
  produkId,
  peminjamNama,
  status = 'Dibatalkan'
}) {
  const message = [
    '🔄 *PEMBATALAN PEMINJAMAN*',
    '',
    `Kode Transaksi : ${kode}`,
    `ID Buku        : ${produkId || '-'}`,
    `Nama Peminjam  : ${peminjamNama || '-'}`,
    '',
    `Status: *${status}* (Buku kembali tersedia)`
  ].join('\n');

  return sendAdminNotification(message);
}

export {
  telegramConfig,
  getLibraryStatistics,
  getLibraryTotalPerCategory,
  searchBookLibraryStatus
};

export default {
  startTelegramBot,
  stopTelegramBot,
  isAdminChat,
  sendAdminNotification,
  notifyAdminPeminjaman,
  notifyAdminPembatalanPeminjaman,
  formatLibraryStatisticsMessage,
  formatCategorySummaryMessage,
  formatBookSearchMessage
};
