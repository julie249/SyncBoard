import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

let authToken = '';
let workspaceId = '';
let boardId = '';
let listId = '';
let cardId = '';

beforeAll(async () => {
  await connectDB();
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe('SyncBoard Backend API Tests', () => {
  it('GET /api/health should return 200 healthy', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('healthy');
  });

  it('POST /api/auth/login with valid demo admin credentials should issue JWT', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@syncboard.dev',
      password: 'Password123!'
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('admin@syncboard.dev');
    authToken = res.body.token;
  });

  it('POST /api/auth/login with invalid password should fail with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@syncboard.dev',
      password: 'WrongPassword'
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/auth/me with valid Bearer token should return user profile', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.name).toBe('Sarah Connor');
  });

  it('GET /api/workspaces should return user workspaces', async () => {
    const res = await request(app)
      .get('/api/workspaces')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.workspaces.length).toBeGreaterThan(0);
    workspaceId = res.body.workspaces[0]._id;
  });

  it('GET /api/boards/workspace/:workspaceId should return boards in workspace', async () => {
    const res = await request(app)
      .get(`/api/boards/workspace/${workspaceId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.boards.length).toBeGreaterThan(0);
    const sprintBoard = res.body.boards.find((b) => b.name.includes('Sprint')) || res.body.boards[0];
    boardId = sprintBoard._id;
  });

  it('GET /api/boards/:boardId should return board with lists and cards', async () => {
    const res = await request(app)
      .get(`/api/boards/${boardId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.lists.length).toBeGreaterThan(0);
    expect(res.body.cards.length).toBeGreaterThan(0);
    listId = res.body.lists[0]._id;
    cardId = res.body.cards[0]._id;
  });

  it('PUT /api/cards/:cardId/move should persist card position', async () => {
    const res = await request(app)
      .put(`/api/cards/${cardId}/move`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        targetListId: listId,
        newPosition: 1500
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.card.position).toBe(1500);
  });

  it('GET /api/notifications/unread-count should return numeric unread counter', async () => {
    const res = await request(app)
      .get('/api/notifications/unread-count')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.unreadCount).toBe('number');
  });

  it('GET /api/dashboard/metrics/:workspaceId should return calculated metrics and charts', async () => {
    const res = await request(app)
      .get(`/api/dashboard/metrics/${workspaceId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.metrics.totalBoards).toBeGreaterThan(0);
    expect(res.body.charts.priority).toBeDefined();
    expect(res.body.charts.status).toBeDefined();
  });

  it('GET /api/profile/me should return extended user profile and task stats', async () => {
    const res = await request(app)
      .get('/api/profile/me')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe('admin@syncboard.dev');
    expect(res.body.stats).toBeDefined();
  });

  it('PUT /api/profile/password with wrong current password should return 400', async () => {
    const res = await request(app)
      .put('/api/profile/password')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        currentPassword: 'WrongPassword123',
        newPassword: 'NewPassword123!'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/admin/metrics should return 403 for non-super-admin users', async () => {
    const res = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/admin/metrics should return 200 for SUPER_ADMIN account', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'superadmin@syncboard.dev',
      password: 'Password123!'
    });

    expect(loginRes.status).toBe(200);
    const superToken = loginRes.body.token;

    const res = await request(app)
      .get('/api/admin/metrics')
      .set('Authorization', `Bearer ${superToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.metrics.totalUsers).toBeGreaterThan(0);
  });

  it('GET /api/search/global should return grouped search results', async () => {
    const res = await request(app)
      .get('/api/search/global?q=Sprint')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.results).toBeDefined();
  });

  it('GET /api/automations/workspace/:workspaceId should return automation rules', async () => {
    const res = await request(app)
      .get(`/api/automations/workspace/${workspaceId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.rules)).toBe(true);
  });

  it('GET /api/analytics/workspace/:workspaceId/overview should return analytics overview', async () => {
    const res = await request(app)
      .get(`/api/analytics/workspace/${workspaceId}/overview`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.overview).toBeDefined();
  });

  it('POST /api/ai/generate-description should respond gracefully', async () => {
    const res = await request(app)
      .post('/api/ai/generate-description')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ title: 'Implement OAuth login' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('GET /api/dashboard/announcements should return active announcements', async () => {
    const res = await request(app)
      .get('/api/dashboard/announcements')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.announcements)).toBe(true);
  });

  it('SUPER_ADMIN should see all workspaces and be able to create boards across workspaces', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'superadmin@syncboard.dev',
      password: 'Password123!'
    });
    const superToken = loginRes.body.token;

    const wsRes = await request(app)
      .get('/api/workspaces')
      .set('Authorization', `Bearer ${superToken}`);

    expect(wsRes.status).toBe(200);
    expect(wsRes.body.workspaces.length).toBeGreaterThanOrEqual(4);

    const targetWs = wsRes.body.workspaces.find((w) => w.name.includes('Marketing')) || wsRes.body.workspaces[0];
    const boardRes = await request(app)
      .post(`/api/boards/workspace/${targetWs._id}`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ name: 'Super Admin Audit Board', description: 'Created by Super Admin' });

    expect(boardRes.status).toBe(201);
    expect(boardRes.body.success).toBe(true);

    // Cleanup test board
    await request(app)
      .delete(`/api/boards/${boardRes.body.board._id}`)
      .set('Authorization', `Bearer ${superToken}`);
  });

  it('Regular member should be denied access (403) to workspaces they do not belong to', async () => {
    const superLogin = await request(app).post('/api/auth/login').send({
      email: 'superadmin@syncboard.dev',
      password: 'Password123!'
    });
    const wsRes = await request(app)
      .get('/api/workspaces')
      .set('Authorization', `Bearer ${superLogin.body.token}`);
    const hrWs = wsRes.body.workspaces.find((w) => w.name.includes('Operations & HR'));

    if (hrWs) {
      const alexLogin = await request(app).post('/api/auth/login').send({
        email: 'alex@syncboard.dev',
        password: 'Password123!'
      });
      const deniedRes = await request(app)
        .get(`/api/boards/workspace/${hrWs._id}`)
        .set('Authorization', `Bearer ${alexLogin.body.token}`);

      expect(deniedRes.status).toBe(403);
      expect(deniedRes.body.success).toBe(false);
    }
  });
});
