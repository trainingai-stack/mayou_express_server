const jwt = require('jsonwebtoken');
const config = require('../config');
const Response = require('../utils/response');
const prisma = require('../utils/db');

const auth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return Response.error(res, '未提供认证令牌', 401);
    }

    const decoded = jwt.verify(token, config.jwt.secret);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, username: true, nickname: true, avatar: true, phone: true }
    });

    if (!user) {
      return Response.error(res, '用户不存在', 401);
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return Response.error(res, '无效的认证令牌', 401);
    }
    if (error.name === 'TokenExpiredError') {
      return Response.error(res, '认证令牌已过期', 401);
    }
    return Response.error(res, '认证失败', 401);
  }
};

module.exports = auth;
