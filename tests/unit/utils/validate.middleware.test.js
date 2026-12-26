import { describe, expect, it, vi } from 'vitest';
import { validate } from '../../../middlewares/validate.middleware.js';
import { validateChatInput } from '../../../middlewares/validate-chat.middleware.js';
import { createLoanSchema } from '../../../validators/loan.validator.js';
import { createMemberSchema } from '../../../validators/member.validator.js';
import {
  createProductSchema,
  productIdParamSchema,
  updateProductSchema
} from '../../../validators/product.validator.js';

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Middleware validate (JOI)', () => {
  it('meneruskan request createProductSchema yang valid dan menormalkan spasi', () => {
    const req = {
      body: { nama: '  Bumi Manusia  ', penulis: '  Pramoedya Ananta Toer  ' }
    };
    const res = createMockRes();
    const next = vi.fn();

    validate(createProductSchema, 'body')(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.body.nama).toBe('Bumi Manusia');
    expect(req.body.status).toBe('Tersedia');
  });

  it('mengembalikan 400 bila judul dan penulis tidak diisi pada createProductSchema', () => {
    const req = { body: { tahun: 2024 } };
    const res = createMockRes();
    const next = vi.fn();

    validate(createProductSchema, 'body')(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'error',
        code: 400,
        errors: expect.any(Array)
      })
    );
  });

  it('mengembalikan 400 bila updateProductSchema menerima object kosong', () => {
    const req = { body: {} };
    const res = createMockRes();
    const next = vi.fn();

    validate(updateProductSchema, 'body')(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  it('menerima ID angka atau kode pada productIdParamSchema dan createLoanSchema', () => {
    const res = createMockRes();
    const next = vi.fn();

    validate(productIdParamSchema, 'params')({ params: { id: 'BOK-007' } }, res, next);
    validate(createLoanSchema, 'body')({ body: { bookId: 7 } }, res, next);

    expect(next).toHaveBeenCalledTimes(2);
  });

  it('menolak ID numerik melebihi batas integer PostgreSQL pada productIdParamSchema', () => {
    const res = createMockRes();
    const next = vi.fn();

    validate(productIdParamSchema, 'params')({ params: { id: '999999999999' } }, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });

  it('mensanitasi tag HTML pada createMemberSchema dan menolak payload HTML kosong', () => {
    const reqOk = {
      body: { nama: ' <b>Rizki Ramadan</b> ', email: 'rizki@lim.ac.id', password: 'password123' }
    };
    const resOk = createMockRes();
    const nextOk = vi.fn();
    validate(createMemberSchema, 'body')(reqOk, resOk, nextOk);

    expect(nextOk).toHaveBeenCalledOnce();
    expect(reqOk.body.nama).toBe('Rizki Ramadan');

    const reqBad = {
      body: { nama: '<img src=x onerror=alert(1)>', penulis: 'Penguji' }
    };
    const resBad = createMockRes();
    const nextBad = vi.fn();
    validate(createProductSchema, 'body')(reqBad, resBad, nextBad);

    expect(resBad.status).toHaveBeenCalledWith(400);
    expect(nextBad).not.toHaveBeenCalled();
  });
});

describe('Middleware validateChatInput', () => {
  it('meneruskan pesan yang valid dan memangkas spasi', () => {
    const req = { body: { message: '  Halo pustaka  ' } };
    const res = createMockRes();
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.body.message).toBe('Halo pustaka');
  });

  it('mengembalikan 400 jika pesan kosong atau melebihi 500 karakter', () => {
    const res1 = createMockRes();
    const next1 = vi.fn();
    validateChatInput({ body: { message: '   ' } }, res1, next1);
    expect(res1.status).toHaveBeenCalledWith(400);
    expect(next1).not.toHaveBeenCalled();

    const res2 = createMockRes();
    const next2 = vi.fn();
    validateChatInput({ body: { message: 'x'.repeat(501) } }, res2, next2);
    expect(res2.status).toHaveBeenCalledWith(400);
    expect(next2).not.toHaveBeenCalled();
  });
});
