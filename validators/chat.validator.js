import Joi from 'joi';

export const chatInputSchema = Joi.object({
  message: Joi.string().trim().min(1).max(500).required().messages({
    'string.base': 'Pesan harus berupa teks.',
    'string.empty': 'Pesan pertanyaan tidak boleh kosong.',
    'string.min': 'Pesan pertanyaan terlalu pendek.',
    'string.max': 'Pesan pertanyaan maksimal 500 karakter.',
    'any.required': 'Field message wajib disertakan.'
  })
});

export default {
  chatInputSchema
};
