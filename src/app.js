const express = require('express');
const cors = require('cors');
const config = require('./config');
const errorHandler = require('./middlewares/errorHandler');
const authRoutes = require('./routes/authRoutes');
const gameRoutes = require('./routes/gameRoutes');
const userRoutes = require('./routes/userRoutes');
const prisma = require('./utils/db');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({
    message: '麻将预约平台 API',
    version: '1.0.0',
    endpoints: {
      auth: {
        'POST /api/auth/register': '用户注册',
        'POST /api/auth/login': '用户登录'
      },
      games: {
        'POST /api/games': '创建组局（需认证）',
        'GET /api/games': '获取组局列表',
        'GET /api/games/:id': '获取组局详情',
        'POST /api/games/:id/join': '加入组局（需认证）',
        'POST /api/games/:id/leave': '退出组局（需认证）',
        'DELETE /api/games/:id': '取消组局（需认证）'
      },
      users: {
        'GET /api/users/profile': '获取个人信息（需认证）',
        'PUT /api/users/profile': '更新个人信息（需认证）',
        'PUT /api/users/password': '修改密码（需认证）',
        'GET /api/users/games/current': '获取当前组局（需认证）',
        'GET /api/users/games/history': '获取历史组局（需认证）',
        'POST /api/users/logout': '退出登录（需认证）'
      }
    }
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/users', userRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: '接口不存在'
  });
});

app.use(errorHandler);

const startServer = () => {
  const server = app.listen(config.port, () => {
    console.log(`服务器运行在端口 ${config.port}`);
    console.log(`访问 http://localhost:${config.port} 查看API文档`);
  });

  process.on('SIGINT', async () => {
    console.log('正在关闭服务器...');
    await prisma.$disconnect();
    server.close(() => {
      console.log('服务器已关闭');
      process.exit(0);
    });
  });

  return server;
};

if (require.main === module) {
  startServer();
}

module.exports = app;
