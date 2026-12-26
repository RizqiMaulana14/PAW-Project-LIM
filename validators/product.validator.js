import Joi from 'joi';
import { MAX_PG_INT, idParamAlternatives } from './common.validator.js';

export const createProductSchema = Joi.object({
  nama: Joi.string().trim().min(1).max(255).messages({
    'string.base': 'Nama/Judul buku harus berupa teks.',
    'string.empty': 'Nama/Judul buku tidak boleh kosong.',
    'string.max': 'Nama/Judul buku maksimal 255 karakter.'
  }),
  title: Joi.string().trim().min(1).max(255).messages({
    'string.base': 'Judul buku harus berupa teks.',
    'string.empty': 'Judul buku tidak boleh kosong.',
    'string.max': 'Judul buku maksimal 255 karakter.'
  }),
  penulis: Joi.string().trim().min(1).max(255).messages({
    'string.base': 'Penulis buku harus berupa teks.',
    'string.empty': 'Penulis buku tidak boleh kosong.',
    'string.max': 'Penulis buku maksimal 255 karakter.'
  }),
  author: Joi.string().trim().min(1).max(255).messages({
    'string.base': 'Penulis buku harus berupa teks.',
    'string.empty': 'Penulis buku tidak boleh kosong.',
    'string.max': 'Penulis buku maksimal 255 karakter.'
  }),
  kode: Joi.string().trim().max(50).optional().allow('', null).messages({
    'string.base': 'Kode buku harus berupa teks.',
    'string.max': 'Kode buku maksimal 50 karakter.'
  }),
  kategori_id: Joi.number().integer().positive().max(MAX_PG_INT).optional().allow(null, '').messages({
    'number.base': 'Kategori ID harus berupa angka bulat positif.',
    'number.positive': 'Kategori ID harus berupa angka positif.',
    'number.max': 'Kategori ID melebihi batas maksimum.'
  }),
  kategori: Joi.string().trim().max(100).optional().allow('', null),
  category: Joi.string().trim().max(100).optional().allow('', null),
  status: Joi.string().valid('Tersedia', 'Dipinjam').default('Tersedia').messages({
    'any.only': 'Status harus berupa salah satu dari: Tersedia, Dipinjam.'
  }),
  lokasi_rak: Joi.string().trim().max(100).optional().allow('', null),
  lokasiRak: Joi.string().trim().max(100).optional().allow('', null),
  tahun: Joi.number().integer().min(1000).max(2100).optional().allow(null, '').messages({
    'number.base': 'Tahun terbit harus berupa angka.',
    'number.min': 'Tahun terbit minimal tahun 1000.',
    'number.max': 'Tahun terbit maksimal tahun 2100.'
  }),
  cover_bg: Joi.string().trim().max(255).optional().allow('', null),
  coverBg: Joi.string().trim().max(255).optional().allow('', null),
  deskripsi: Joi.string().trim().max(2000).optional().allow('', null).messages({
    'string.max': 'Deskripsi maksimal 2000 karakter.'
  }),
  description: Joi.string().trim().max(2000).optional().allow('', null).messages({
    'string.max': 'Deskripsi maksimal 2000 karakter.'
  })
})
  .or('nama', 'title')
  .or('penulis', 'author')
  .messages({
    'object.missing': 'Field judul (nama) dan penulis (penulis) wajib diisi.'
  });

export const updateProductSchema = Joi.object({
  nama: Joi.string().trim().min(1).max(255).optional().messages({
    'string.base': 'Nama/Judul buku harus berupa teks.',
    'string.empty': 'Nama/Judul buku tidak boleh kosong.'
  }),
  title: Joi.string().trim().min(1).max(255).optional(),
  penulis: Joi.string().trim().min(1).max(255).optional().messages({
    'string.base': 'Penulis buku harus berupa teks.',
    'string.empty': 'Penulis buku tidak boleh kosong.'
  }),
  author: Joi.string().trim().min(1).max(255).optional(),
  kode: Joi.string().trim().max(50).optional().allow('', null),
  kategori_id: Joi.number().integer().positive().max(MAX_PG_INT).optional().allow(null, '').messages({
    'number.base': 'Kategori ID harus berupa angka bulat positif.',
    'number.max': 'Kategori ID melebihi batas maksimum.'
  }),
  kategori: Joi.string().trim().max(100).optional().allow('', null),
  category: Joi.string().trim().max(100).optional().allow('', null),
  status: Joi.string().valid('Tersedia', 'Dipinjam').optional().messages({
    'any.only': 'Status harus bernilai Tersedia atau Dipinjam.'
  }),
  lokasi_rak: Joi.string().trim().max(100).optional().allow('', null),
  lokasiRak: Joi.string().trim().max(100).optional().allow('', null),
  tahun: Joi.number().integer().min(1000).max(2100).optional().allow(null, '').messages({
    'number.base': 'Tahun terbit harus berupa angka.',
    'number.min': 'Tahun terbit minimal tahun 1000.',
    'number.max': 'Tahun terbit maksimal tahun 2100.'
  }),
  cover_bg: Joi.string().trim().max(255).optional().allow('', null),
  coverBg: Joi.string().trim().max(255).optional().allow('', null),
  deskripsi: Joi.string().trim().max(2000).optional().allow('', null).messages({
    'string.max': 'Deskripsi maksimal 2000 karakter.'
  }),
  description: Joi.string().trim().max(2000).optional().allow('', null).messages({
    'string.max': 'Deskripsi maksimal 2000 karakter.'
  })
})
  .min(1)
  .messages({
    'object.min': 'Setidaknya satu field harus dikirim untuk diperbarui.'
  });

export const productIdParamSchema = Joi.object({
  id: idParamAlternatives.required().messages({
    'alternatives.types': 'Parameter ID/Kode produk harus berupa angka bulat positif (maks. 2147483647) atau string kode yang valid.',
    'alternatives.match': 'Parameter ID/Kode produk tidak valid atau melebihi batas.',
    'any.required': 'Parameter ID/Kode produk wajib disertakan pada URL.'
  })
});

export default {
  createProductSchema,
  updateProductSchema,
  productIdParamSchema
};
