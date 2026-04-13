const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const createTestUser = async (username = 'testuser', password = 'password123') => {
  const hashedPassword = await bcrypt.hash(password, 10);
  return await prisma.user.create({
    data: {
      username,
      password: hashedPassword,
      nickname: username
    }
  });
};

const clearDatabase = async () => {
  await prisma.gameRecord.deleteMany();
  await prisma.game.deleteMany();
  await prisma.user.deleteMany();
};

beforeAll(async () => {
  await clearDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

module.exports = {
  prisma,
  createTestUser,
  clearDatabase
};
