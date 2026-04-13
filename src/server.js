const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🀄 麻将组局平台服务端已启动`);
  console.log(`📡 监听端口: ${PORT}`);
  console.log(`📝 API文档: http://localhost:${PORT}/health`);
  console.log(`⏰ 启动时间: ${new Date().toLocaleString()}`);
});
