import Joi from 'joi';
import { MAX_PG_INT } from './common.validator.js';

export const createMemberSchema = Joi.object({
  nama: Joi.string().trim().min(2).max(150).required().messages({
    'string.empty': 'Nama lengkap wajib diisi.',
    'string.min': 'Nama lengkap minimal 2 karakter.',
    'string.max': 'Nama lengkap maksimal 150 karakter.',
    'any.required': 'Nama lengkap wajib diisi.'
  }),
  email: Joi.string().trim().email().max(150).required().messages({
    'string.email': 'Format email tidak valid.',
    'string.empty': 'Email wajib diisi.',
    'any.required': 'Email wajib diisi.'
  }),
  password: Joi.string().min(6).max(100).required().messages({
    'string.empty': 'Password wajib diisi.',
    'string.min': 'Password minimal 6 karakter.',
    'string.max': 'Password maksimal 100 karakter.',
    'any.required': 'Password wajib diisi.'
  })
});

export const memberIdParamSchema = Joi.object({
  id: Joi.number().integer().positive().max(MAX_PG_INT).required().messages({
    'number.base': 'ID member harus berupa angka bulat positif.',
    'number.positive': 'ID member harus berupa angka positif.',
    'number.max': 'ID member melebihi batas maksimum.',
    'any.required': 'ID member wajib disertakan.'
  })
});

export default {
  createMemberSchema,
  memberIdParamSchema
};
