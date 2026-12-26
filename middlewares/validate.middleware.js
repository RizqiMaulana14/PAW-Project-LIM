import { sanitizeObject } from '../utils/helpers.util.js';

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

export default {
  validate
};
