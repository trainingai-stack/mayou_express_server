const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');

describe('用户接口测试', () => {
  let authToken;
  let userId;

  beforeEach(async () => {
    // 清理数据库
    await prisma.gameParticipant.deleteMany();
    await prisma.gameRoom.deleteMany();
    await prisma.user.deleteMany();

    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'usertest',
        password: 'password123',
        nickname: '测试用户',
        phone: '13800138000'
      });

    authToken = registerResponse.body.data.token;
    userId = registerResponse.body.data.user.id;
  });

  describe('GET /api/user/profile', () => {
    it('应该获取当前用户信息', async () => {
      const response = await request(app)
        .get('/api/user/profile')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(userId);
      expect(response.body.data.username).toBe('usertest');
      expect(response.body.data.nickname).toBe('测试用户');
      expect(response.body.data.phone).toBe('13800138000');
    });

    it('应该拒绝未认证的请求', async () => {
      const response = await request(app)
        .get('/api/user/profile');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('应该拒绝无效的token', async () => {
      const response = await request(app)
        .get('/api/user/profile')
        .set('Authorization', 'Bearer invalid_token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/user/profile', () => {
    it('应该成功更新用户信息', async () => {
      const response = await request(app)
        .put('/api/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          nickname: '新昵称',
          avatar: 'https://example.com/avatar.jpg'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.nickname).toBe('新昵称');
      expect(response.body.data.avatar).toBe('https://example.com/avatar.jpg');
    });

    it('应该成功更新手机号', async () => {
      const response = await request(app)
        .put('/api/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          phone: '13900139000'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.phone).toBe('13900139000');
    });

    it('应该拒绝重复的手机号', async () => {
      // 先创建另一个用户
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'anotheruser',
          password: 'password123',
          phone: '13700137000'
        });

      // 尝试使用相同的手机号
      const response = await request(app)
        .put('/api/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          phone: '13700137000'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('手机号已被其他用户使用');
    });

    it('应该拒绝无效的手机号格式', async () => {
      const response = await request(app)
        .put('/api/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          phone: 'invalid_phone'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('应该拒绝无效的头像URL', async () => {
      const response = await request(app)
        .put('/api/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          avatar: 'not_a_valid_url'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/user/password', () => {
    it('应该成功修改密码', async () => {
      const response = await request(app)
        .put('/api/user/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          oldPassword: 'password123',
          newPassword: 'newpassword456'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('密码修改成功');

      // 验证新密码可以登录
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'usertest',
          password: 'newpassword456'
        });

      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.success).toBe(true);
    });

    it('应该拒绝错误的原密码', async () => {
      const response = await request(app)
        .put('/api/user/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          oldPassword: 'wrongpassword',
          newPassword: 'newpassword456'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('原密码错误');
    });

    it('应该拒绝过短的新密码', async () => {
      const response = await request(app)
        .put('/api/user/password')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          oldPassword: 'password123',
          newPassword: '123'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/user/current-rooms', () => {
    beforeEach(async () => {
      // 创建一个进行中的组局
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '当前组局',
          mahjongType: 'SICHUAN',
          maxPlayers: 4,
          address: '测试地址',
          gameTime: gameTime.toISOString()
        });
    });

    it('应该获取当前组局列表', async () => {
      const response = await request(app)
        .get('/api/user/current-rooms')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].title).toBe('当前组局');
    });

    it('应该只返回进行中的组局', async () => {
      // 创建一个已完成的组局（2人局，再添加一人）
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      const completedRoomResponse = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '已完成组局',
          mahjongType: 'SICHUAN',
          maxPlayers: 2,
          address: '测试地址',
          gameTime: gameTime.toISOString()
        });

      // 创建另一个用户加入，使其完成
      const joinerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'completer',
          password: 'password123'
        });

      await request(app)
        .post(`/api/rooms/${completedRoomResponse.body.data.id}/join`)
        .set('Authorization', `Bearer ${joinerResponse.body.data.token}`);

      // 获取当前组局
      const response = await request(app)
        .get('/api/user/current-rooms')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      // 只应该有一个进行中的组局
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].title).toBe('当前组局');
    });
  });

  describe('GET /api/user/room-history', () => {
    beforeEach(async () => {
      // 创建一个已完成的组局
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      const roomResponse = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '历史组局',
          mahjongType: 'SICHUAN',
          maxPlayers: 2,
          address: '测试地址',
          gameTime: gameTime.toISOString()
        });

      // 创建另一个用户加入，使其完成
      const joinerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'historyjoiner',
          password: 'password123'
        });

      await request(app)
        .post(`/api/rooms/${roomResponse.body.data.id}/join`)
        .set('Authorization', `Bearer ${joinerResponse.body.data.token}`);
    });

    it('应该获取组局历史', async () => {
      const response = await request(app)
        .get('/api/user/room-history')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.list).toHaveLength(1);
      expect(response.body.data.list[0].status).toBe('COMPLETED');
    });

    it('应该支持分页', async () => {
      const response = await request(app)
        .get('/api/user/room-history?page=1&pageSize=10')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.pagination).toBeDefined();
      expect(response.body.data.pagination.total).toBe(1);
    });
  });

  describe('GET /api/user/stats', () => {
    beforeEach(async () => {
      // 创建一些组局数据用于统计
      const gameTime = new Date();
      gameTime.setDate(gameTime.getDate() + 1);

      // 创建一个已完成的组局
      const completedRoom = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '已完成',
          mahjongType: 'SICHUAN',
          maxPlayers: 2,
          address: '地址1',
          gameTime: gameTime.toISOString()
        });

      const joiner1 = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'joiner1',
          password: 'password123'
        });

      await request(app)
        .post(`/api/rooms/${completedRoom.body.data.id}/join`)
        .set('Authorization', `Bearer ${joiner1.body.data.token}`);

      // 创建一个已取消的组局
      const cancelledRoom = await request(app)
        .post('/api/rooms')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '已取消',
          mahjongType: 'GUANGDONG',
          maxPlayers: 4,
          address: '地址2',
          gameTime: gameTime.toISOString()
        });

      await request(app)
        .post(`/api/rooms/${cancelledRoom.body.data.id}/cancel`)
        .set('Authorization', `Bearer ${authToken}`);
    });

    it('应该获取用户统计信息', async () => {
      const response = await request(app)
        .get('/api/user/stats')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.totalCreated).toBe(2);
      expect(response.body.data.completedCount).toBe(1);
      expect(response.body.data.cancelledCount).toBe(1);
    });
  });
});
