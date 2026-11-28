import { prisma } from '../../config/prisma.js';
import type { PublicUser, UserWithPassword } from './auth.types.js';

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const authRepository = {
  async findPublicById(id: string): Promise<PublicUser | null> {
    return prisma.user.findUnique({
      where: { id },
      select: publicUserSelect,
    });
  },

  async findPublicByEmail(email: string): Promise<PublicUser | null> {
    return prisma.user.findUnique({
      where: { email },
      select: publicUserSelect,
    });
  },

  async findByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
    return prisma.user.findUnique({
      where: { email },
      select: {
        ...publicUserSelect,
        passwordHash: true,
      },
    });
  },

  async createUser(data: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<PublicUser> {
    return prisma.user.create({
      data,
      select: publicUserSelect,
    });
  },

  async findByIdWithPassword(id: string): Promise<UserWithPassword | null> {
    return prisma.user.findUnique({
      where: { id },
      select: {
        ...publicUserSelect,
        passwordHash: true,
      },
    });
  },

  async updateProfile(
    id: string,
    data: { name?: string; avatarUrl?: string | null }
  ): Promise<PublicUser> {
    return prisma.user.update({
      where: { id },
      data,
      select: publicUserSelect,
    });
  },

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await prisma.user.update({
      where: { id },
      data: { passwordHash },
    });
  },
};

