const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const prisma = require('../utils/db');
const Response = require('../utils/response');

const getProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        nickname: true,
        avatar: true,
        phone: true,
        createdAt: true,
        _count: {
          select: {
            createdGames: true,
            joinedGames: true
          }
        }
      }
    });

    if (!user) {
      return Response.error(res, '用户不存在', 404);
    }

    const profile = {
      ...user,
      createdGamesCount: user._count.createdGames,
      joinedGamesCount: user._count.joinedGames
    };

    return Response.success(res, profile);
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return Response.error(res, '数据验证失败', 400, errors.array());
    }

    const userId = req.user.id;
    const { nickname, avatar, phone } = req.body;

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        nickname,
        avatar,
        phone
      },
      select: {
        id: true,
        username: true,
        nickname: true,
        avatar: true,
        phone: true
      }
    });

    return Response.success(res, user, '更新成功');
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return Response.error(res, '数据验证失败', 400, errors.array());
    }

    const userId = req.user.id;
    const { oldPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      return Response.error(res, '原密码错误', 400);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: userId },
      data: {
        password: hashedPassword
      }
    });

    return Response.success(res, null, '密码修改成功');
  } catch (error) {
    next(error);
  }
};

const getCurrentGames = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, pageSize = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(pageSize);

    const now = new Date();

    const [games, total] = await Promise.all([
      prisma.game.findMany({
        where: {
          players: {
            some: { id: userId }
          },
          playTime: {
            gte: now
          },
          status: {
            in: ['pending', 'completed']
          }
        },
        skip,
        take: parseInt(pageSize),
        orderBy: { playTime: 'asc' },
        include: {
          creator: {
            select: { id: true, username: true, nickname: true, avatar: true }
          },
          players: {
            select: { id: true, username: true, nickname: true, avatar: true }
          }
        }
      }),
      prisma.game.count({
        where: {
          players: {
            some: { id: userId }
          },
          playTime: {
            gte: now
          },
          status: {
            in: ['pending', 'completed']
          }
        }
      })
    ]);

    return Response.paginated(res, games, total, parseInt(page), parseInt(pageSize));
  } catch (error) {
    next(error);
  }
};

const getGameHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { page = 1, pageSize = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(pageSize);

    const now = new Date();

    const [games, total] = await Promise.all([
      prisma.game.findMany({
        where: {
          players: {
            some: { id: userId }
          },
          playTime: {
            lt: now
          }
        },
        skip,
        take: parseInt(pageSize),
        orderBy: { playTime: 'desc' },
        include: {
          creator: {
            select: { id: true, username: true, nickname: true, avatar: true }
          },
          players: {
            select: { id: true, username: true, nickname: true, avatar: true }
          }
        }
      }),
      prisma.game.count({
        where: {
          players: {
            some: { id: userId }
          },
          playTime: {
            lt: now
          }
        }
      })
    ]);

    return Response.paginated(res, games, total, parseInt(page), parseInt(pageSize));
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    return Response.success(res, null, '退出登录成功');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getCurrentGames,
  getGameHistory,
  logout
};
