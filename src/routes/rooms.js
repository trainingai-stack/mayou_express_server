const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const prisma = require('../config/prisma');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// 麻将类型枚举
const MAHJONG_TYPES = ['SICHUAN', 'GUANGDONG', 'HUNAN', 'JIANGSU', 'ZHEJIANG', 'BEIJING', 'OTHER'];

// 创建组局
router.post('/', authMiddleware, [
  body('title')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('标题长度必须在2-100个字符之间'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('描述长度不能超过500个字符'),
  body('mahjongType')
    .notEmpty()
    .withMessage('麻将类型不能为空')
    .isIn(MAHJONG_TYPES)
    .withMessage('无效的麻将类型'),
  body('maxPlayers')
    .isInt({ min: 2, max: 4 })
    .withMessage('人数必须在2-4人之间'),
  body('address')
    .trim()
    .notEmpty()
    .withMessage('地址不能为空')
    .isLength({ max: 200 })
    .withMessage('地址长度不能超过200个字符'),
  body('longitude')
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage('经度格式不正确'),
  body('latitude')
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage('纬度格式不正确'),
  body('gameTime')
    .notEmpty()
    .withMessage('组局时间不能为空')
    .isISO8601()
    .withMessage('时间格式不正确')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const { title, description, mahjongType, maxPlayers, address, longitude, latitude, gameTime } = req.body;

    // 检查组局时间是否在未来
    const gameDateTime = new Date(gameTime);
    if (gameDateTime <= new Date()) {
      return res.status(400).json({
        success: false,
        message: '组局时间必须在未来'
      });
    }

    // 创建组局
    const room = await prisma.gameRoom.create({
      data: {
        title,
        description,
        mahjongType,
        maxPlayers,
        address,
        longitude,
        latitude,
        gameTime: gameDateTime,
        creatorId: req.user.id
      },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            nickname: true,
            avatar: true
          }
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                nickname: true,
                avatar: true
              }
            }
          }
        }
      }
    });

    // 自动将创建者加入参与者
    await prisma.gameParticipant.create({
      data: {
        roomId: room.id,
        userId: req.user.id
      }
    });

    // 重新获取包含创建者的组局信息
    const roomWithCreator = await prisma.gameRoom.findUnique({
      where: { id: room.id },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            nickname: true,
            avatar: true
          }
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                nickname: true,
                avatar: true
              }
            }
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: '组局创建成功',
      data: roomWithCreator
    });
  } catch (error) {
    console.error('创建组局失败:', error);
    res.status(500).json({
      success: false,
      message: '创建组局失败，请稍后重试'
    });
  }
});

// 获取组局列表
router.get('/', [
  query('status')
    .optional()
    .isIn(['PENDING', 'COMPLETED', 'CANCELLED', 'ALL'])
    .withMessage('无效的状态参数'),
  query('mahjongType')
    .optional()
    .isIn(MAHJONG_TYPES)
    .withMessage('无效的麻将类型'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('页码必须是正整数'),
  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('每页数量必须在1-50之间')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const { status = 'ALL', mahjongType, page = 1, pageSize = 10 } = req.query;

    const where = {};
    
    if (status !== 'ALL') {
      where.status = status;
    }
    
    if (mahjongType) {
      where.mahjongType = mahjongType;
    }

    // 只显示未来的组局
    where.gameTime = {
      gte: new Date()
    };

    const skip = (parseInt(page) - 1) * parseInt(pageSize);
    const take = parseInt(pageSize);

    const [rooms, total] = await Promise.all([
      prisma.gameRoom.findMany({
        where,
        include: {
          creator: {
            select: {
              id: true,
              username: true,
              nickname: true,
              avatar: true
            }
          },
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  nickname: true,
                  avatar: true
                }
              }
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip,
        take
      }),
      prisma.gameRoom.count({ where })
    ]);

    // 添加当前参与人数
    const roomsWithCount = rooms.map(room => ({
      ...room,
      currentPlayers: room.participants.length
    }));

    res.json({
      success: true,
      data: {
        list: roomsWithCount,
        pagination: {
          page: parseInt(page),
          pageSize: parseInt(pageSize),
          total,
          totalPages: Math.ceil(total / parseInt(pageSize))
        }
      }
    });
  } catch (error) {
    console.error('获取组局列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取组局列表失败，请稍后重试'
    });
  }
});

// 获取组局详情
router.get('/:id', [
  param('id')
    .isInt()
    .withMessage('组局ID必须是整数')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const roomId = parseInt(req.params.id);

    const room = await prisma.gameRoom.findUnique({
      where: { id: roomId },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            nickname: true,
            avatar: true
          }
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                nickname: true,
                avatar: true
              }
            }
          },
          orderBy: {
            joinedAt: 'asc'
          }
        }
      }
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: '组局不存在'
      });
    }

    res.json({
      success: true,
      data: {
        ...room,
        currentPlayers: room.participants.length
      }
    });
  } catch (error) {
    console.error('获取组局详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取组局详情失败，请稍后重试'
    });
  }
});

// 加入组局
router.post('/:id/join', authMiddleware, [
  param('id')
    .isInt()
    .withMessage('组局ID必须是整数')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const roomId = parseInt(req.params.id);
    const userId = req.user.id;

    // 检查组局是否存在
    const room = await prisma.gameRoom.findUnique({
      where: { id: roomId },
      include: {
        participants: true
      }
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: '组局不存在'
      });
    }

    // 检查组局状态
    if (room.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: '组局已完成，无法加入'
      });
    }

    if (room.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: '组局已取消，无法加入'
      });
    }

    // 检查是否已满
    if (room.participants.length >= room.maxPlayers) {
      return res.status(400).json({
        success: false,
        message: '组局人数已满'
      });
    }

    // 检查是否已加入
    const existingParticipation = await prisma.gameParticipant.findUnique({
      where: {
        roomId_userId: {
          roomId,
          userId
        }
      }
    });

    if (existingParticipation) {
      return res.status(400).json({
        success: false,
        message: '您已加入该组局'
      });
    }

    // 加入组局
    await prisma.gameParticipant.create({
      data: {
        roomId,
        userId
      }
    });

    // 检查是否满员，满员则自动完成
    const updatedParticipants = await prisma.gameParticipant.count({
      where: { roomId }
    });

    let updatedRoom;
    if (updatedParticipants >= room.maxPlayers) {
      updatedRoom = await prisma.gameRoom.update({
        where: { id: roomId },
        data: { status: 'COMPLETED' },
        include: {
          creator: {
            select: {
              id: true,
              username: true,
              nickname: true,
              avatar: true
            }
          },
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  nickname: true,
                  avatar: true
                }
              }
            }
          }
        }
      });
    } else {
      updatedRoom = await prisma.gameRoom.findUnique({
        where: { id: roomId },
        include: {
          creator: {
            select: {
              id: true,
              username: true,
              nickname: true,
              avatar: true
            }
          },
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  nickname: true,
                  avatar: true
                }
              }
            }
          }
        }
      });
    }

    res.json({
      success: true,
      message: '加入组局成功',
      data: {
        ...updatedRoom,
        currentPlayers: updatedRoom.participants.length
      }
    });
  } catch (error) {
    console.error('加入组局失败:', error);
    res.status(500).json({
      success: false,
      message: '加入组局失败，请稍后重试'
    });
  }
});

// 退出组局
router.post('/:id/leave', authMiddleware, [
  param('id')
    .isInt()
    .withMessage('组局ID必须是整数')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const roomId = parseInt(req.params.id);
    const userId = req.user.id;

    // 检查组局是否存在
    const room = await prisma.gameRoom.findUnique({
      where: { id: roomId }
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: '组局不存在'
      });
    }

    // 检查是否是创建者
    if (room.creatorId === userId) {
      return res.status(400).json({
        success: false,
        message: '组局创建者不能退出，只能取消组局'
      });
    }

    // 检查组局状态
    if (room.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: '组局已完成，无法退出'
      });
    }

    if (room.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: '组局已取消'
      });
    }

    // 检查是否已加入
    const participation = await prisma.gameParticipant.findUnique({
      where: {
        roomId_userId: {
          roomId,
          userId
        }
      }
    });

    if (!participation) {
      return res.status(400).json({
        success: false,
        message: '您未加入该组局'
      });
    }

    // 退出组局
    await prisma.gameParticipant.delete({
      where: {
        roomId_userId: {
          roomId,
          userId
        }
      }
    });

    res.json({
      success: true,
      message: '退出组局成功'
    });
  } catch (error) {
    console.error('退出组局失败:', error);
    res.status(500).json({
      success: false,
      message: '退出组局失败，请稍后重试'
    });
  }
});

// 取消组局（仅创建者）
router.post('/:id/cancel', authMiddleware, [
  param('id')
    .isInt()
    .withMessage('组局ID必须是整数')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: '参数验证失败',
        errors: errors.array()
      });
    }

    const roomId = parseInt(req.params.id);
    const userId = req.user.id;

    // 检查组局是否存在
    const room = await prisma.gameRoom.findUnique({
      where: { id: roomId }
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: '组局不存在'
      });
    }

    // 检查是否是创建者
    if (room.creatorId !== userId) {
      return res.status(403).json({
        success: false,
        message: '只有组局创建者才能取消组局'
      });
    }

    // 检查组局状态
    if (room.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        message: '组局已取消'
      });
    }

    if (room.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: '组局已完成，无法取消'
      });
    }

    // 取消组局
    await prisma.gameRoom.update({
      where: { id: roomId },
      data: { status: 'CANCELLED' }
    });

    res.json({
      success: true,
      message: '组局已取消'
    });
  } catch (error) {
    console.error('取消组局失败:', error);
    res.status(500).json({
      success: false,
      message: '取消组局失败，请稍后重试'
    });
  }
});

module.exports = router;
