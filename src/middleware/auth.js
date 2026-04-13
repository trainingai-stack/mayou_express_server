const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: '未授权访问' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, username: true, phone: true, nickname: true, avatar: true, createdAt: true }
    });

    if (!user) {
      return res.status(401).json({ message: '未授权访问' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: '未授权访问' });
  }
};

module.exports = auth;
