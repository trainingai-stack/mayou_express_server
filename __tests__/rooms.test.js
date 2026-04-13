const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');

describe('组局接口测试', () => {
  let authToken;
  let userId;

  beforeEach(async () => {
    // 清理数据库
    await prisma.gameParticipant.deleteMany();
    await prisma.gameRoom.deleteMany();
    await prisma.user.deleteMany();

    // 注册并登录获取token
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'roomtest',
        password: 'password123',
        nickname: '组局测试用户'
      });

    authToken = registerResponse.body.data.token;
    userId = registerResponse.body.data.user.id;
  });

  describe('POST /api/rooms', () => {
    it('应该成功创建组局', async () => {
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      const response = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '周末四川麻将局',
          description: '欢迎新手加入',
          mahjongType: 'SICHUAN',
          maxPlayers: 4,
          address: '北京市朝阳区某麻将馆',
          longitude: 116.4074,
          latitude: 39.9042,
          gameTime: gameTime.toISOString()
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe('周末四川麻将局');
      expect(response.body.data.creator.id).toBe(userId);
      expect(response.body.data.participants).toHaveLength(1);
    });

    it('应该拒绝无效的麻将类型', async () => {
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      const response = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '测试组局',
          mahjongType: 'INVALID_TYPE',
          maxPlayers: 4,
          address: '测试地址',
          gameTime: gameTime.toISOString()
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('应该拒绝无效的人数', async () => {
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      const response = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '测试组局',
          mahjongType: 'SICHUAN',
          maxPlayers: 5,
          address: '测试地址',
          gameTime: gameTime.toISOString()
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('应该拒绝过去的时间', async () => {
      const pastTime = new Date();
      pastTime.setDate(pastTime.getDate() - 1);

      const response = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '测试组局',
          mahjongType: 'SICHUAN',
          maxPlayers: 4,
          address: '测试地址',
          gameTime: pastTime.toISOString()
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('应该拒绝未认证的请求', async () => {
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      const response = await request(app)
        .post('/api/rooms')
        .send({
          title: '测试组局',
          mahjongType: 'SICHUAN',
          maxPlayers: 4,
          address: '测试地址',
          gameTime: gameTime.toISOString()
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/rooms', () => {
    beforeEach(async () => {
      // 创建一些测试组局
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '四川麻将局',
          mahjongType: 'SICHUAN',
          maxPlayers: 4,
          address: '地址1',
          gameTime: gameTime.toISOString()
        });

      await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '广东麻将局',
          mahjongType: 'GUANGDONG',
          maxPlayers: 4,
          address: '地址2',
          gameTime: gameTime.toISOString()
        });
    });

    it('应该获取组局列表', async () => {
      const response = await request(app)
        .get('/api/rooms');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.list).toHaveLength(2);
      expect(response.body.data.pagination).toBeDefined();
    });

    it('应该按麻将类型筛选', async () => {
      const response = await request(app)
        .get('/api/rooms?mahjongType=SICHUAN');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.list).toHaveLength(1);
      expect(response.body.data.list[0].mahjongType).toBe('SICHUAN');
    });

    it('应该支持分页', async () => {
      const response = await request(app)
        .get('/api/rooms?page=1&pageSize=1');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.list).toHaveLength(1);
      expect(response.body.data.pagination.total).toBe(2);
    });
  });

  describe('GET /api/rooms/:id', () => {
    let roomId;

    beforeEach(async () => {
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      const createResponse = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '测试组局详情',
          mahjongType: 'SICHUAN',
          maxPlayers: 4,
          address: '测试地址',
          gameTime: gameTime.toISOString()
        });

      roomId = createResponse.body.data.id;
    });

    it('应该获取组局详情', async () => {
      const response = await request(app)
        .get(`/api/rooms/${roomId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(roomId);
      expect(response.body.data.title).toBe('测试组局详情');
    });

    it('应该返回404对于不存在的组局', async () => {
      const response = await request(app)
        .get('/api/rooms/99999');

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('应该拒绝无效的ID格式', async () => {
      const response = await request(app)
        .get('/api/rooms/invalid');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/rooms/:id/join', () => {
    let roomId;
    let joinerToken;

    beforeEach(async () => {
      // 创建组局
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      const createResponse = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '加入测试组局',
          mahjongType: 'SICHUAN',
          maxPlayers: 4,
          address: '测试地址',
          gameTime: gameTime.toISOString()
        });

      roomId = createResponse.body.data.id;

      // 创建另一个用户
      const joinerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'joiner',
          password: 'password123'
        });

      joinerToken = joinerResponse.body.data.token;
    });

    it('应该成功加入组局', async () => {
      const response = await request(app)
        .post(`/api/rooms/${roomId}/join`)
        .set('Authorization', `Bearer ${joinerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.participants).toHaveLength(2);
    });

    it('应该拒绝重复加入', async () => {
      // 第一次加入
      await request(app)
        .post(`/api/rooms/${roomId}/join`)
        .set('Authorization', `Bearer ${joinerToken}`);

      // 第二次加入
      const response = await request(app)
        .post(`/api/rooms/${roomId}/join`)
        .set('Authorization', `Bearer ${joinerToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('您已加入该组局');
    });

    it('应该自动完成满员的组局', async () => {
      // 创建2人局
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      const smallRoomResponse = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '2人测试局',
          mahjongType: 'SICHUAN',
          maxPlayers: 2,
          address: '测试地址',
          gameTime: gameTime.toISOString()
        });

      const smallRoomId = smallRoomResponse.body.data.id;

      // 创建另一个用户并加入
      const joiner2Response = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'joiner2',
          password: 'password123'
        });

      const response = await request(app)
        .post(`/api/rooms/${smallRoomId}/join`)
        .set('Authorization', `Bearer ${joiner2Response.body.data.token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('COMPLETED');
    });
  });

  describe('POST /api/rooms/:id/leave', () => {
    let roomId;
    let joinerToken;

    beforeEach(async () => {
      // 创建组局
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      const createResponse = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '退出测试组局',
          mahjongType: 'SICHUAN',
          maxPlayers: 4,
          address: '测试地址',
          gameTime: gameTime.toISOString()
        });

      roomId = createResponse.body.data.id;

      // 创建另一个用户并加入
      const joinerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'leaver',
          password: 'password123'
        });

      joinerToken = joinerResponse.body.data.token;

      await request(app)
        .post(`/api/rooms/${roomId}/join`)
        .set('Authorization', `Bearer ${joinerToken}`);
    });

    it('应该成功退出组局', async () => {
      const response = await request(app)
        .post(`/api/rooms/${roomId}/leave`)
        .set('Authorization', `Bearer ${joinerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('应该拒绝创建者退出', async () => {
      const response = await request(app)
        .post(`/api/rooms/${roomId}/leave`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('组局创建者不能退出，只能取消组局');
    });

    it('应该拒绝未加入的用户退出', async () => {
      // 创建第三个用户
      const outsiderResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'outsider',
          password: 'password123'
        });

      const response = await request(app)
        .post(`/api/rooms/${roomId}/leave`)
        .set('Authorization', `Bearer ${outsiderResponse.body.data.token}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('您未加入该组局');
    });
  });

  describe('POST /api/rooms/:id/cancel', () => {
    let roomId;

    beforeEach(async () => {
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      const createResponse = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '取消测试组局',
          mahjongType: 'SICHUAN',
          maxPlayers: 4,
          address: '测试地址',
          gameTime: gameTime.toISOString()
        });

      roomId = createResponse.body.data.id;
    });

    it('应该成功取消组局', async () => {
      const response = await request(app)
        .post(`/api/rooms/${roomId}/cancel`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('组局已取消');
    });

    it('应该拒绝非创建者取消组局', async () => {
      const otherUserResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'otheruser',
          password: 'password123'
        });

      const response = await request(app)
        .post(`/api/rooms/${roomId}/cancel`)
        .set('Authorization', `Bearer ${otherUserResponse.body.data.token}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('只有组局创建者才能取消组局');
    });

    it('应该拒绝重复取消', async () => {
      // 第一次取消
      await request(app)
        .post(`/api/rooms/${roomId}/cancel`)
        .set('Authorization', `Bearer ${authToken}`);

      // 第二次取消
      const response = await request(app)
        .post(`/api/rooms/${roomId}/cancel`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('组局已取消');
    });
  });
});
