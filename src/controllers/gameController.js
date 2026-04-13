const { PrismaClient } = require('@prisma/client');
const { body, validationResult } = require('express-validator');

const prisma = new PrismaClient();

const MAHJONG_TYPES = ['SICHUAN', 'GUANGDONG', 'HONGKONG', 'TAIWAN', 'BEIJING', 'OTHER'];
const GAME_STATUSES = ['WAITING', 'COMPLETED', 'CANCELLED'];

const validateCreateGame = [
  body('title').isLength({ min: 1, max: 100 }).withMessage('标题长度需在1-100之间'),
  body('type').isIn(MAHJONG_TYPES).withMessage('无效的麻将类型'),
  body('maxPlayers').isInt({ min: 2, max: 8 }).withMessage('人数需在2-8之间'),
  body('address').isLength({ min: 1 }).withMessage('地址不能为空'),
  body('startTime').isISO8601().withMessage('请输入有效的开始时间')
];

const createGame = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, type, maxPlayers, address, startTime, description } = req.body;

    const game = await prisma.$transaction(async (tx) => {
      const newGame = await tx.game.create({
        data: {
          title,
          type,
          maxPlayers,
          address,
          startTime: new Date(startTime),
          description,
          creatorId: req.user.id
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
        }
      });

      await tx.gamePlayer.create({
        data: {
          gameId: newGame.id,
          userId: req.user.id
        }
      });

      return newGame;
    });

    res.status(201).json({
      message: '组局创建成功',
      game
    });
  } catch (error) {
    next(error);
  }
};

const getGames = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    const where = {};
    if (status && GAME_STATUSES.includes(status)) {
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

const getGameById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const game = await prisma.game.findUnique({
      where: { id: parseInt(id) },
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
      }
    });

    if (!game) {
      return res.status(404).json({ message: '组局不存在' });
    }

    res.json({ game });
  } catch (error) {
    next(error);
  }
};

const joinGame = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const game = await prisma.game.findUnique({
      where: { id: parseInt(id) }
    });

    if (!game) {
      return res.status(404).json({ message: '组局不存在' });
    }

    if (game.status !== 'WAITING') {
      return res.status(400).json({ message: '该组局已结束或取消' });
    }

    const existingPlayer = await prisma.gamePlayer.findUnique({
      where: {
        gameId_userId: {
          gameId: game.id,
          userId
        }
      }
    });

    if (existingPlayer) {
      return res.status(400).json({ message: '您已加入该组局' });
    }

    if (game.currentPlayers >= game.maxPlayers) {
      return res.status(400).json({ message: '组局人数已满' });
    }

    const updatedGame = await prisma.$transaction(async (tx) => {
      await tx.gamePlayer.create({
        data: {
          gameId: game.id,
          userId
        }
      });

      const newCurrentPlayers = game.currentPlayers + 1;
      const newStatus = newCurrentPlayers >= game.maxPlayers ? 'COMPLETED' : 'WAITING';

      return tx.game.update({
        where: { id: game.id },
        data: {
          currentPlayers: newCurrentPlayers,
          status: newStatus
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
        }
      });
    });

    res.json({
      message: updatedGame.status === 'COMPLETED' ? '加入成功，组局已完成' : '加入成功',
      game: updatedGame
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  validateCreateGame,
  createGame,
  getGames,
  getGameById,
  joinGame
};
