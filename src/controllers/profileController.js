const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const getProfile = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        username: true,
        phone: true,
        nickname: true,
        avatar: true,
        createdAt: true
      }
    });

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

const getMyGames = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    const where = {
      players: {
        some: {
          userId: req.user.id
        }
      }
    };

    if (status) {
      where.status = status;
    }

    const games = await prisma.game.findMany({
      where,
      include: {
        creator: {
          select: { id: true, username: true, nickname: true, avatar: true }
        },
        players: {
          include: {
            user: {
              select: { id: true, username: true, nickname: true, avatar: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: parseInt(limit)
    });

    const total = await prisma.game.count({ where });

    res.json({
      games,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const getCurrentGames = async (req, res, next) => {
  try {
    const games = await prisma.game.findMany({
      where: {
        status: 'WAITING',
        players: {
          some: {
            userId: req.user.id
          }
        }
      },
      include: {
        creator: {
          select: { id: true, username: true, nickname: true, avatar: true }
        },
        players: {
          include: {
            user: {
              select: { id: true, username: true, nickname: true, avatar: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ games });
  } catch (error) {
    next(error);
  }
};

const getGameHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const games = await prisma.game.findMany({
      where: {
        status: {
          in: ['COMPLETED', 'CANCELLED']
        },
        players: {
          some: {
            userId: req.user.id
          }
        }
      },
      include: {
        creator: {
          select: { id: true, username: true, nickname: true, avatar: true }
        },
        players: {
          include: {
            user: {
              select: { id: true, username: true, nickname: true, avatar: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: parseInt(limit)
    });

    const total = await prisma.game.count({
      where: {
        status: {
          in: ['COMPLETED', 'CANCELLED']
        },
        players: {
          some: {
            userId: req.user.id
          }
        }
      }
    });

    res.json({
      games,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res) => {
  res.json({ message: '退出登录成功' });
};

module.exports = {
  getProfile,
  getMyGames,
  getCurrentGames,
  getGameHistory,
  logout
};
