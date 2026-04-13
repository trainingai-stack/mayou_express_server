const { body, query, param } = require('express-validator');

const createGameValidation = [
  body('title')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('标题长度必须在2-50个字符之间'),
  body('mahjongType')
    .trim()
    .notEmpty()
    .withMessage('麻将类型不能为空'),
  body('playerCount')
    .isInt({ min: 2, max: 8 })
    .withMessage('人数要求必须在2-8人之间'),
  body('address')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('地址长度必须在2-200个字符之间'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('描述最多500个字符'),
  body('playTime')
    .isISO8601()
    .withMessage('请输入有效的日期时间')
    .custom((value) => {
      if (new Date(value) < new Date()) {
        throw new Error('活动时间不能早于当前时间');
      }
      return true;
    })
];

const getGamesValidation = [
  query('status')
    .optional()
    .isIn(['pending', 'completed', 'cancelled'])
    .withMessage('状态值无效'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('页码必须大于0'),
  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('每页数量必须在1-100之间')
];

const gameIdValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('无效的组局ID')
];

module.exports = {
  createGameValidation,
  getGamesValidation,
  gameIdValidation
};
