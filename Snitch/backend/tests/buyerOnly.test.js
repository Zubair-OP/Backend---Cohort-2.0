import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

// Users are faked in memory, so this test never touches MongoDB.
const users = vi.hoisted(() => ({
  seller1: { _id: 'seller1', role: 'seller' },
}));

vi.mock('../src/models/user.model.js', () => ({
  default: { findById: vi.fn(async (id) => users[id] ?? null) },
}));

const { default: app } = await import('../src/app.js');
const { config } = await import('../src/config/config.js');

const cookieFor = (id) => `token=${jwt.sign({ id }, config.JWT_SECRET, { expiresIn: '5m' })}`;

describe('shopping is for buyer accounts only', () => {
  it('refuses the cart to a seller account', async () => {
    const res = await request(app).get('/api/cart/get').set('Cookie', cookieFor('seller1'));
    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/seller accounts cannot place orders/i);
  });

  it('refuses checkout to a seller account', async () => {
    const res = await request(app).post('/api/payments/create-intent').set('Cookie', cookieFor('seller1'));
    expect(res.status).toBe(403);
  });

  it('still asks a visitor without a session to log in', async () => {
    const res = await request(app).get('/api/cart/get');
    expect(res.status).toBe(401);
  });
});
