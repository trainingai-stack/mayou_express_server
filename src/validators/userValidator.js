const { body, query } = require('express-validator');

const updateProfileValidation = [
  body('nickname')
    .optional()
    .trim()
    .isLength({ max: 30 })
    .withMessage('昵称最多30个字符'),
  body('avatar')
    .optional()
    .trim()
    .isURL()
    .withMessage('头像必须是有效的URL'),
  body('phone')
    .optional()
    .matches(/^1[3-9]\d{9}$/)
    .withMessage('请输入有效的手机号码')
];

const changePasswordValidation = [
  body('oldPassword')
    .notEmpty()
    .withMessage('原密码不能为空'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('新密码长度至少6个字符')
];

const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('页码必须大于0'),
  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('每页数量必须在1-100之间')
];

module.exports = {
  updateProfileValidation,
  changePasswordValidation,
  paginationValidation
};
