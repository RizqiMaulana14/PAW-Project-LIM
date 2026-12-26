import { sanitizeObject } from '../utils/helpers.util.js';
import { chatInputSchema } from '../validators/chat.validator.js';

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

export default validateChatInput;
