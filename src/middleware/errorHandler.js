const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  if (err.name === 'PrismaClientKnownRequestError') {
    if (err.code === 'P2002') {
      const field = err.meta.target[0];
      return res.status(400).json({ 
        message: `${field}已存在` 
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ 
        message: '记录不存在' 
      });
    }
  }

  res.status(500).json({ 
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
};

module.exports = errorHandler;
