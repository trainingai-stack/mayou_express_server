const request = require('supertest');
const app = require('../src/app');
const { clearDatabase, createTestUser } = require('./setup');
const prisma = require('../src/utils/db');

describe('User API', () => {
  let user, token;

  beforeEach(async () => {
    await clearDatabase();
    user = await createTestUser('profileuser', 'password123');

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ username: 'profileuser', password: 'password123' });
    token = loginRes.body.data.token;
  });

  describe('GET /api/users/profile', () => {
    it('should get user profile', async () => {
      const res = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.username).toBe('profileuser');
    });

    it('should fail without authentication', async () => {
      const res = await request(app)
        .get('/api/users/profile');

      expect(res.status).toBe(401);
    });
  });

  describe('PUT /api/users/profile', () => {
    it('should update user profile', async () => {
      const res = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({
          nickname: '新昵称',
          phone: '13800138000'
        });

      expect(res.status).toBe(200);
      expect(res.body.data.nickname).toBe('新昵称');
      expect(res.body.data.phone).toBe('13800138000');
    });

    it('should fail with invalid phone', async () => {
      const res = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({
          phone: 'invalid'
        });

      expect(res.status).toBe(400);
    });
  });

  describe('PUT /api/users/password', () => {
    it('should change password successfully', async () => {
      const res = await request(app)
        .put('/api/users/password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          oldPassword: 'password123',
          newPassword: 'newpassword123'
        });

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('密码修改成功');
    });

    it('should fail with wrong old password', async () => {
      const res = await request(app)
        .put('/api/users/password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          oldPassword: 'wrongpassword',
          newPassword: 'newpassword123'
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('原密码错误');
    });
  });

  describe('GET /api/users/games/current', () => {
    beforeEach(async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);

      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      await prisma.game.create({
        data: {
          title: '当前组局',
          mahjongType: '四川麻将',
          playerCount: 4,
          address: '地址',
          playTime: futureDate,
          creatorId: user.id,
          status: 'pending',
          players: {
            connect: { id: user.id }
          }
        }
      });

      await prisma.game.create({
        data: {
          title: '历史组局',
          mahjongType: '四川麻将',
          playerCount: 4,
          address: '地址',
          playTime: pastDate,
          creatorId: user.id,
          status: 'completed',
          players: {
            connect: { id: user.id }
          }
        }
      });
    });

    it('should get current games', async () => {
      const res = await request(app)
        .get('/api/users/games/current')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].title).toBe('当前组局');
    });
  });

  describe('GET /api/users/games/history', () => {
    beforeEach(async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);

      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      await prisma.game.create({
        data: {
          title: '当前组局',
          mahjongType: '四川麻将',
          playerCount: 4,
          address: '地址',
          playTime: futureDate,
          creatorId: user.id,
          status: 'pending',
          players: {
            connect: { id: user.id }
          }
        }
      });

      await prisma.game.create({
        data: {
          title: '历史组局',
          mahjongType: '四川麻将',
          playerCount: 4,
          address: '地址',
          playTime: pastDate,
          creatorId: user.id,
          status: 'completed',
          players: {
            connect: { id: user.id }
          }
        }
      });
    });

    it('should get game history', async () => {
      const res = await request(app)
        .get('/api/users/games/history')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].title).toBe('历史组局');
    });
  });

  describe('POST /api/users/logout', () => {
    it('should logout successfully', async () => {
      const res = await request(app)
        .post('/api/users/logout')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toBe('退出登录成功');
    });
  });
});
