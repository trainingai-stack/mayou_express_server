require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const userRoutes = require('./routes/userRoutes');
const gameRoutes = require('./routes/gameRoutes');
const profileRoutes = require('./routes/profileRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: '麻将预约平台服务端运行正常' });
});

app.use('/api/users', userRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/profile', profileRoutes);

app.use(errorHandler);

app.use((req, res) => {
  res.status(404).json({ message: '接口不存在' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`服务器运行在 http://localhost:${PORT}`);
  });
}

module.exports = app;
