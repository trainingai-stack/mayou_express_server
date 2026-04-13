const Response = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  if (err.name === 'ValidationError') {
    return Response.error(res, '数据验证失败', 400, err.errors);
  }

  if (err.code === 'P2002') {
    return Response.error(res, '数据已存在', 400);
  }

  if (err.code === 'P2025') {
    return Response.error(res, '数据不存在', 404);
  }

  return Response.error(res, err.message || '服务器内部错误', 500);
};

module.exports = errorHandler;
