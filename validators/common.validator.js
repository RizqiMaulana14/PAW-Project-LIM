import Joi from 'joi';

export const MAX_PG_INT = 2147483647;

export const idParamAlternatives = Joi.alternatives().try(
  Joi.number().integer().positive().max(MAX_PG_INT),
  Joi.string().trim().min(1).max(50).pattern(/^(?!-?\d+$).+$/)
);

export default {
  MAX_PG_INT,
  idParamAlternatives
};
