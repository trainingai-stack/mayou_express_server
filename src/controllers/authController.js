const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const prisma = require('../utils/db');
const Response = require('../utils/response');
const config = require('../config');

const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return Response.error(res, '数据验证失败', 400, errors.array());
    }

    const { username, password, nickname, phone } = req.body;

    const existingUser = await prisma.user.findUnique({
      where: { username }
    });

    if (existingUser) {
      return Response.error(res, '用户名已存在', 400);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        username,
        password: hashedPassword,
        nickname: nickname || username,
        phone
      },
      select: {
        id: true,
        username: true,
        nickname: true,
        avatar: true,
        phone: true,
        createdAt: true
      }
    });

    const token = jwt.sign(
      { userId: user.id },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    return Response.success(res, { user, token }, '注册成功', 201);
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return Response.error(res, '数据验证失败', 400, errors.array());
    }

    const { username, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { username }
    });

    if (!user) {
      return Response.error(res, '用户名或密码错误', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return Response.error(res, '用户名或密码错误', 401);
    }

    const token = jwt.sign(
      { userId: user.id },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    const userData = {
      id: user.id,
      username: user.username,
      nickname: user.nickname,
      avatar: user.avatar,
      phone: user.phone
    };

    return Response.success(res, { user: userData, token }, '登录成功');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login
};
