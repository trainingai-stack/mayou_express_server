const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const prisma = require('../config/prisma');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// 获取当前用户信息
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        username: true,
        nickname: true,
        phone: true,
        avatar: true,
        createdAt: true,
        updatedAt: true
      }
    });

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('获取用户信息失败:', error);
    res.status(500).json({
      success: false,
      message: '获取用户信息失败，请稍后重试'
    });
  }
});

// 更新用户信息
router.put('/profile', authMiddleware, [
  body('nickname')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('昵称长度不能超过50个字符'),
  body('avatar')
    .optional()
    .trim()
    .isURL()
    .withMessage('头像必须是有效的URL'),
  body('phone')
    .optional()
    .trim()
    .matches(/^1[3-9]\d{9}$/)
    .withMessage('手机号格式不正确')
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

    const { nickname, avatar, phone } = req.body;

    // 检查手机号是否已被其他用户使用
    if (phone) {
      const existingUser = await prisma.user.findFirst({
        where: {
          phone,
          NOT: {
            id: req.user.id
          }
        }
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: '手机号已被其他用户使用'
        });
      }
    }

    const updateData = {};
    if (nickname !== undefined) updateData.nickname = nickname;
    if (avatar !== undefined) updateData.avatar = avatar;
    if (phone !== undefined) updateData.phone = phone;

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      select: {
        id: true,
        username: true,
        nickname: true,
        phone: true,
        avatar: true,
        createdAt: true,
        updatedAt: true
      }
    });

    res.json({
      success: true,
      message: '用户信息更新成功',
      data: user
    });
  } catch (error) {
    console.error('更新用户信息失败:', error);
    res.status(500).json({
      success: false,
      message: '更新用户信息失败，请稍后重试'
    });
  }
});

// 修改密码
router.put('/password', authMiddleware, [
  body('oldPassword')
    .notEmpty()
    .withMessage('原密码不能为空'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('新密码长度至少为6个字符')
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

    const { oldPassword, newPassword } = req.body;

    // 获取用户完整信息（包含密码）
    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    // 验证原密码
    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: '原密码错误'
      });
    }

    // 加密新密码
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // 更新密码
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword }
    });

    res.json({
      success: true,
      message: '密码修改成功'
    });
  } catch (error) {
    console.error('修改密码失败:', error);
    res.status(500).json({
      success: false,
      message: '修改密码失败，请稍后重试'
    });
  }
});

// 获取当前组局
router.get('/current-rooms', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    // 获取用户参与的进行中的组局
    const currentRooms = await prisma.gameRoom.findMany({
      where: {
        status: 'PENDING',
        gameTime: {
          gte: new Date()
        },
        participants: {
          some: {
            userId
          }
        }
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
      },
      orderBy: {
        gameTime: 'asc'
      }
    });

    const roomsWithCount = currentRooms.map(room => ({
      ...room,
      currentPlayers: room.participants.length
    }));

    res.json({
      success: true,
      data: roomsWithCount
    });
  } catch (error) {
    console.error('获取当前组局失败:', error);
    res.status(500).json({
      success: false,
      message: '获取当前组局失败，请稍后重试'
    });
  }
});

// 获取组局历史
router.get('/room-history', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, pageSize = 10 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(pageSize);
    const take = parseInt(pageSize);

    const where = {
      OR: [
        { status: 'COMPLETED' },
        { status: 'CANCELLED' }
      ],
      participants: {
        some: {
          userId
        }
      }
    };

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
          gameTime: 'desc'
        },
        skip,
        take
      }),
      prisma.gameRoom.count({ where })
    ]);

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
    console.error('获取组局历史失败:', error);
    res.status(500).json({
      success: false,
      message: '获取组局历史失败，请稍后重试'
    });
  }
});

// 获取用户统计信息
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const [
      totalJoined,
      totalCreated,
      completedCount,
      cancelledCount
    ] = await Promise.all([
      // 参与组局总数
      prisma.gameParticipant.count({
        where: { userId }
      }),
      // 创建组局总数
      prisma.gameRoom.count({
        where: { creatorId: userId }
      }),
      // 完成的组局数
      prisma.gameParticipant.count({
        where: {
          userId,
          room: {
            status: 'COMPLETED'
          }
        }
      }),
      // 取消的组局数
      prisma.gameParticipant.count({
        where: {
          userId,
          room: {
            status: 'CANCELLED'
          }
        }
      })
    ]);

    res.json({
      success: true,
      data: {
        totalJoined,
        totalCreated,
        completedCount,
        cancelledCount
      }
    });
  } catch (error) {
    console.error('获取用户统计失败:', error);
    res.status(500).json({
      success: false,
      message: '获取用户统计失败，请稍后重试'
    });
  }
});

module.exports = router;
