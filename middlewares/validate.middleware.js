import { sanitizeObject } from '../utils/helpers.util.js';
import { chatInputSchema } from '../validators/chat.validator.js';

/**
 * Factory middleware untuk menyaring (sanitasi) dan memvalidasi data request menggunakan skema Joi.
 * @param {import('joi').ObjectSchema} schema - Skema validasi Joi yang akan diterapkan.
 * @param {'body'|'params'|'query'} [source='body'] - Sumber properti pada objek `req` yang divalidasi.
 * @returns {import('express').RequestHandler} Middleware Express untuk validasi request.
 */
export const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const dataToValidate = sanitizeObject(req[source]);
    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,
      stripUnknown: false
    });

    if (error) {
      const errorDetails = error.details.map((err) => ({
        field: err.path.join('.'),
        message: err.message
      }));

      return res.status(400).json({
        status: 'error',
        code: 400,
        message: `Validasi gagal: ${error.details[0].message}`,
        errors: errorDetails
      });
    }

    req[source] = value;
    next();
  };
};

/**
 * Middleware khusus untuk mensanitasi dan memvalidasi payload pesan chat AI pada `POST /api/chat`.
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @param {import('express').NextFunction} next - Fungsi untuk melanjutkan ke handler berikutnya.
 * @returns {void}
 */
export function validateChatInput(req, res, next) {
  const sanitizedBody = sanitizeObject(req.body);
  const { error, value } = chatInputSchema.validate(sanitizedBody, { abortEarly: false });

  if (error) {
    const errorMessages = error.details.map(d => d.message).join(' ');
    return res.status(400).json({
      success: false,
      status: 'error',
      code: 400,
      message: errorMessages
    });
  }

  req.body = value;
  next();
}

export default {
  validate,
  validateChatInput
};
