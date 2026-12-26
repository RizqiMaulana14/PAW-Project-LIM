import Joi from 'joi';
import { idParamAlternatives } from './common.validator.js';

export const createLoanSchema = Joi.object({
  bookId: idParamAlternatives.required().messages({
    'any.required': 'Parameter bookId wajib diisi.',
    'alternatives.types': 'bookId harus berupa angka ID atau string kode buku.',
    'alternatives.match': 'bookId tidak valid atau melebihi batas.'
  }),
  peminjamNama: Joi.string().trim().max(150).optional().allow('', null).messages({
    'string.base': 'Nama peminjam harus berupa teks.',
    'string.max': 'Nama peminjam maksimal 150 karakter.'
  }),
  startDate: Joi.string().trim().max(100).optional().allow('', null),
  endDate: Joi.string().trim().max(100).optional().allow('', null)
});

export const loanIdParamSchema = Joi.object({
  id: idParamAlternatives.required().messages({
    'any.required': 'Parameter ID peminjaman wajib disertakan.',
    'alternatives.types': 'ID peminjaman harus berupa angka ID atau string kode.',
    'alternatives.match': 'ID peminjaman tidak valid atau melebihi batas.'
  })
});

export default {
  createLoanSchema,
  loanIdParamSchema
};
