const request = require('supertest');
const { PrismaClient } = require('@prisma/client');
const app = require('../src/app');

const prisma = new PrismaClient();

let user1Token, user2Token, user3Token, user4Token;
let gameId;

beforeAll(async () => {
  await prisma.gamePlayer.deleteMany({});
  await prisma.game.deleteMany({});
  await prisma.user.deleteMany({});
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('用户系统 API', () => {
  test('POST /api/users/register - 用户注册成功', async () => {
    const res = await request(app)
      .post('/api/users/register')
      .send({
        username: 'testuser1',
        phone: '13800138001',
        password: '123456',
        nickname: '玩家一'
      });
    
    expect(res.statusCode).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.username).toBe('testuser1');
    user1Token = res.body.token;
  });

  test('POST /api/users/register - 第二个用户注册', async () => {
    const res = await request(app)
      .post('/api/users/register')
      .send({
        username: 'testuser2',
        phone: '13800138002',
        password: '123456',
        nickname: '玩家二'
      });
    
    expect(res.statusCode).toBe(201);
    user2Token = res.body.token;
  });

  test('POST /api/users/register - 第三个用户注册', async () => {
    const res = await request(app)
      .post('/api/users/register')
      .send({
        username: 'testuser3',
        phone: '13800138003',
        password: '123456',
        nickname: '玩家三'
      });
    
    expect(res.statusCode).toBe(201);
    user3Token = res.body.token;
  });

  test('POST /api/users/register - 第四个用户注册', async () => {
    const res = await request(app)
      .post('/api/users/register')
      .send({
        username: 'testuser4',
        phone: '13800138004',
        password: '123456',
        nickname: '玩家四'
      });
    
    expect(res.statusCode).toBe(201);
    user4Token = res.body.token;
  });

  test('POST /api/users/register - 用户名重复失败', async () => {
    const res = await request(app)
      .post('/api/users/register')
      .send({
        username: 'testuser1',
        phone: '13800138005',
        password: '123456'
      });
    
    expect(res.statusCode).toBe(400);
  });

  test('POST /api/users/login - 用户登录成功', async () => {
    const res = await request(app)
      .post('/api/users/login')
      .send({
        phone: '13800138001',
        password: '123456'
      });
    
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('POST /api/users/login - 密码错误失败', async () => {
    const res = await request(app)
      .post('/api/users/login')
      .send({
        phone: '13800138001',
        password: 'wrongpassword'
      });
    
    expect(res.statusCode).toBe(401);
  });
});

describe('组局系统 API', () => {
  test('POST /api/games - 创建麻将局成功', async () => {
    const res = await request(app)
      .post('/api/games')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        title: '周末麻将局',
        type: 'SICHUAN',
        maxPlayers: 4,
        address: '某某棋牌室302包间',
        startTime: new Date(Date.now() + 86400000).toISOString(),
        description: '打血战到底'
      });
    
    expect(res.statusCode).toBe(201);
    expect(res.body.game.title).toBe('周末麻将局');
    expect(res.body.game.currentPlayers).toBe(1);
    expect(res.body.game.status).toBe('WAITING');
    gameId = res.body.game.id;
  });

  test('GET /api/games - 查询组局列表', async () => {
    const res = await request(app)
      .get('/api/games')
      .set('Authorization', `Bearer ${user1Token}`);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.games).toBeInstanceOf(Array);
    expect(res.body.games.length).toBeGreaterThan(0);
  });

  test('GET /api/games - 按状态筛选待组局', async () => {
    const res = await request(app)
      .get('/api/games?status=WAITING')
      .set('Authorization', `Bearer ${user1Token}`);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.games[0].status).toBe('WAITING');
  });

  test('GET /api/games/:id - 查询单个组局详情', async () => {
    const res = await request(app)
      .get(`/api/games/${gameId}`)
      .set('Authorization', `Bearer ${user1Token}`);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.game.id).toBe(gameId);
  });

  test('POST /api/games/:id/join - 用户2加入组局', async () => {
    const res = await request(app)
      .post(`/api/games/${gameId}/join`)
      .set('Authorization', `Bearer ${user2Token}`);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.game.currentPlayers).toBe(2);
    expect(res.body.game.status).toBe('WAITING');
  });

  test('POST /api/games/:id/join - 用户3加入组局', async () => {
    const res = await request(app)
      .post(`/api/games/${gameId}/join`)
      .set('Authorization', `Bearer ${user3Token}`);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.game.currentPlayers).toBe(3);
    expect(res.body.game.status).toBe('WAITING');
  });

  test('POST /api/games/:id/join - 用户4加入组局，人数满，组局完成', async () => {
    const res = await request(app)
      .post(`/api/games/${gameId}/join`)
      .set('Authorization', `Bearer ${user4Token}`);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.game.currentPlayers).toBe(4);
    expect(res.body.game.status).toBe('COMPLETED');
  });

  test('POST /api/games/:id/join - 重复加入失败', async () => {
    const res = await request(app)
      .post(`/api/games/${gameId}/join`)
      .set('Authorization', `Bearer ${user2Token}`);
    
    expect(res.statusCode).toBe(400);
  });
});

describe('个人中心 API', () => {
  test('GET /api/profile - 获取用户信息', async () => {
    const res = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${user1Token}`);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.user.username).toBe('testuser1');
  });

  test('GET /api/profile/games - 获取用户参与的所有组局', async () => {
    const res = await request(app)
      .get('/api/profile/games')
      .set('Authorization', `Bearer ${user1Token}`);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.games).toBeInstanceOf(Array);
  });

  test('GET /api/profile/games/current - 获取用户当前的组局', async () => {
    const res = await request(app)
      .get('/api/profile/games/current')
      .set('Authorization', `Bearer ${user1Token}`);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.games).toBeInstanceOf(Array);
  });

  test('GET /api/profile/games/history - 获取用户组局历史', async () => {
    const res = await request(app)
      .get('/api/profile/games/history')
      .set('Authorization', `Bearer ${user1Token}`);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.games).toBeInstanceOf(Array);
    expect(res.body.games[0].status).toBe('COMPLETED');
  });

  test('POST /api/profile/logout - 退出登录', async () => {
    const res = await request(app)
      .post('/api/profile/logout')
      .set('Authorization', `Bearer ${user1Token}`);
    
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe('退出登录成功');
  });
});

describe('认证中间件测试', () => {
  test('未携带token访问受保护接口失败', async () => {
    const res = await request(app).get('/api/profile');
    expect(res.statusCode).toBe(401);
  });

  test('携带无效token访问受保护接口失败', async () => {
    const res = await request(app)
      .get('/api/profile')
      .set('Authorization', 'Bearer invalidtoken');
    expect(res.statusCode).toBe(401);
  });
});
