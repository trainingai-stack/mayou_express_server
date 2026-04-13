const request = require('supertest');
const app = require('../src/app');
const { clearDatabase, createTestUser } = require('./setup');
const prisma = require('../src/utils/db');

describe('Game API', () => {
  let user1, user2, token1, token2;

  beforeEach(async () => {
    await clearDatabase();

    user1 = await createTestUser('gameuser1', 'password123');
    user2 = await createTestUser('gameuser2', 'password123');

    const loginRes1 = await request(app)
      .post('/api/auth/login')
      .send({ username: 'gameuser1', password: 'password123' });
    token1 = loginRes1.body.data.token;

    const loginRes2 = await request(app)
      .post('/api/auth/login')
      .send({ username: 'gameuser2', password: 'password123' });
    token2 = loginRes2.body.data.token;
  });

  describe('POST /api/games', () => {
    it('should create a game successfully', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);

      const res = await request(app)
        .post('/api/games')
        .set('Authorization', `Bearer ${token1}`)
        .send({
          title: '周末麻将局',
          mahjongType: '四川麻将',
          playerCount: 4,
          address: '成都市武侯区某某茶楼',
          description: '休闲娱乐',
          playTime: futureDate.toISOString()
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe('周末麻将局');
      expect(res.body.data.creatorId).toBe(user1.id);
    });

    it('should fail without authentication', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);

      const res = await request(app)
        .post('/api/games')
        .send({
          title: '周末麻将局',
          mahjongType: '四川麻将',
          playerCount: 4,
          address: '成都市武侯区某某茶楼',
          playTime: futureDate.toISOString()
        });

      expect(res.status).toBe(401);
    });

    it('should fail with past playTime', async () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      const res = await request(app)
        .post('/api/games')
        .set('Authorization', `Bearer ${token1}`)
        .send({
          title: '周末麻将局',
          mahjongType: '四川麻将',
          playerCount: 4,
          address: '成都市武侯区某某茶楼',
          playTime: pastDate.toISOString()
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/games', () => {
    beforeEach(async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);

      await prisma.game.create({
        data: {
          title: '待组局',
          mahjongType: '四川麻将',
          playerCount: 4,
          address: '地址1',
          playTime: futureDate,
          creatorId: user1.id,
          status: 'pending'
        }
      });

      await prisma.game.create({
        data: {
          title: '已完成',
          mahjongType: '四川麻将',
          playerCount: 4,
          address: '地址2',
          playTime: futureDate,
          creatorId: user1.id,
          status: 'completed'
        }
      });
    });

    it('should get all games', async () => {
      const res = await request(app).get('/api/games');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(2);
    });

    it('should filter games by status', async () => {
      const res = await request(app).get('/api/games?status=pending');

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].status).toBe('pending');
    });

    it('should paginate results', async () => {
      const res = await request(app).get('/api/games?page=1&pageSize=1');

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.pagination.total).toBe(2);
    });
  });

  describe('POST /api/games/:id/join', () => {
    let game;

    beforeEach(async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);

      game = await prisma.game.create({
        data: {
          title: '测试组局',
          mahjongType: '四川麻将',
          playerCount: 4,
          address: '测试地址',
          playTime: futureDate,
          creatorId: user1.id,
          status: 'pending'
        }
      });
    });

    it('should join a game successfully', async () => {
      const res = await request(app)
        .post(`/api/games/${game.id}/join`)
        .set('Authorization', `Bearer ${token2}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should fail if already joined', async () => {
      await request(app)
        .post(`/api/games/${game.id}/join`)
        .set('Authorization', `Bearer ${token2}`);

      const res = await request(app)
        .post(`/api/games/${game.id}/join`)
        .set('Authorization', `Bearer ${token2}`);

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('您已加入该组局');
    });

    it('should fail without authentication', async () => {
      const res = await request(app)
        .post(`/api/games/${game.id}/join`);

      expect(res.status).toBe(401);
    });
  });

  describe('DELETE /api/games/:id', () => {
    let game;

    beforeEach(async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 7);

      game = await prisma.game.create({
        data: {
          title: '测试组局',
          mahjongType: '四川麻将',
          playerCount: 4,
          address: '测试地址',
          playTime: futureDate,
          creatorId: user1.id,
          status: 'pending'
        }
      });
    });

    it('should cancel game by creator', async () => {
      const res = await request(app)
        .delete(`/api/games/${game.id}`)
        .set('Authorization', `Bearer ${token1}`);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('cancelled');
    });

    it('should fail if not creator', async () => {
      const res = await request(app)
        .delete(`/api/games/${game.id}`)
        .set('Authorization', `Bearer ${token2}`);

      expect(res.status).toBe(403);
      expect(res.body.message).toBe('只有创建者才能取消组局');
    });
  });
});
