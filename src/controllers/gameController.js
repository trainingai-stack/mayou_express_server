const { validationResult } = require('express-validator');
const prisma = require('../utils/db');
const Response = require('../utils/response');

const createGame = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return Response.error(res, '数据验证失败', 400, errors.array());
    }

    const { title, mahjongType, playerCount, address, description, playTime } = req.body;
    const creatorId = req.user.id;

    const game = await prisma.game.create({
      data: {
        title,
        mahjongType,
        playerCount,
        address,
        description,
        playTime: new Date(playTime),
        creatorId,
        players: {
          connect: { id: creatorId }
        }
      },
      include: {
        creator: {
          select: { id: true, username: true, nickname: true, avatar: true }
        },
        players: {
          select: { id: true, username: true, nickname: true, avatar: true }
        }
      }
    });

    return Response.success(res, game, '创建组局成功', 201);
  } catch (error) {
    next(error);
  }
};

const getGames = async (req, res, next) => {
  try {
    const { status, page = 1, pageSize = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(pageSize);

    const where = {};
    if (status) {
      where.status = status;
    }

    const [games, total] = await Promise.all([
      prisma.game.findMany({
        where,
        skip,
        take: parseInt(pageSize),
        orderBy: { createdAt: 'desc' },
        include: {
          creator: {
            select: { id: true, username: true, nickname: true, avatar: true }
          },
          players: {
            select: { id: true, username: true, nickname: true, avatar: true }
          },
          _count: {
            select: { players: true }
          }
        }
      }),
      prisma.game.count({ where })
    ]);

    const gamesWithPlayerCount = games.map(game => ({
      ...game,
      currentPlayers: game._count.players
    }));

    return Response.paginated(res, gamesWithPlayerCount, total, parseInt(page), parseInt(pageSize));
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
          select: { id: true, username: true, nickname: true, avatar: true, phone: true }
        },
        players: {
          select: { id: true, username: true, nickname: true, avatar: true }
        }
      }
    });

    if (!game) {
      return Response.error(res, '组局不存在', 404);
    }

    return Response.success(res, game);
  } catch (error) {
    next(error);
  }
};

const joinGame = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const game = await prisma.game.findUnique({
      where: { id: parseInt(id) },
      include: {
        players: true
      }
    });

    if (!game) {
      return Response.error(res, '组局不存在', 404);
    }

    if (game.status !== 'pending') {
      return Response.error(res, '该组局已完成或已取消', 400);
    }

    const isAlreadyJoined = game.players.some(player => player.id === userId);
    if (isAlreadyJoined) {
      return Response.error(res, '您已加入该组局', 400);
    }

    if (game.players.length >= game.playerCount) {
      return Response.error(res, '该组局人数已满', 400);
    }

    const updatedGame = await prisma.game.update({
      where: { id: parseInt(id) },
      data: {
        players: {
          connect: { id: userId }
        },
        status: game.players.length + 1 >= game.playerCount ? 'completed' : 'pending'
      },
      include: {
        creator: {
          select: { id: true, username: true, nickname: true, avatar: true }
        },
        players: {
          select: { id: true, username: true, nickname: true, avatar: true }
        }
      }
    });

    return Response.success(res, updatedGame, '加入组局成功');
  } catch (error) {
    next(error);
  }
};

const leaveGame = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const game = await prisma.game.findUnique({
      where: { id: parseInt(id) },
      include: {
        players: true
      }
    });

    if (!game) {
      return Response.error(res, '组局不存在', 404);
    }

    if (game.creatorId === userId) {
      return Response.error(res, '创建者不能退出组局，请取消组局', 400);
    }

    const isJoined = game.players.some(player => player.id === userId);
    if (!isJoined) {
      return Response.error(res, '您未加入该组局', 400);
    }

    const updatedGame = await prisma.game.update({
      where: { id: parseInt(id) },
      data: {
        players: {
          disconnect: { id: userId }
        },
        status: 'pending'
      },
      include: {
        creator: {
          select: { id: true, username: true, nickname: true, avatar: true }
        },
        players: {
          select: { id: true, username: true, nickname: true, avatar: true }
        }
      }
    });

    return Response.success(res, updatedGame, '退出组局成功');
  } catch (error) {
    next(error);
  }
};

const cancelGame = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const game = await prisma.game.findUnique({
      where: { id: parseInt(id) }
    });

    if (!game) {
      return Response.error(res, '组局不存在', 404);
    }

    if (game.creatorId !== userId) {
      return Response.error(res, '只有创建者才能取消组局', 403);
    }

    const updatedGame = await prisma.game.update({
      where: { id: parseInt(id) },
      data: {
        status: 'cancelled'
      }
    });

    return Response.success(res, updatedGame, '取消组局成功');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createGame,
  getGames,
  getGameById,
  joinGame,
  leaveGame,
  cancelGame
};
