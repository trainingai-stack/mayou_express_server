// Token 黑名单存储
// 生产环境建议使用 Redis

const blacklistedTokens = new Set();

module.exports = {
  blacklistedTokens,
  
  // 添加token到黑名单
  add(token) {
    blacklistedTokens.add(token);
  },
  
  // 检查token是否在黑名单中
  has(token) {
    return blacklistedTokens.has(token);
  },
  
  // 从黑名单移除token（可选）
  remove(token) {
    blacklistedTokens.delete(token);
  },
  
  // 清空黑名单
  clear() {
    blacklistedTokens.clear();
  }
};
