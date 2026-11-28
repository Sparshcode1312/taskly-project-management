import { AppError } from '../../utils/app-error.js';
import { signAccessToken } from '../../utils/jwt.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import { authRepository } from './auth.repository.js';
import type { AuthResult, LoginInput, PublicUser, RegisterInput } from './auth.types.js';

export const authService = {
  async register(input: RegisterInput): Promise<AuthResult> {
    const existingUser = await authRepository.findPublicByEmail(input.email);
    if (existingUser) {
      throw AppError.conflict('An account with this email already exists', 'EMAIL_IN_USE');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await authRepository.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
    });

    const token = signAccessToken({ sub: user.id, email: user.email });
    return { user, token };
  },

  async login(input: LoginInput): Promise<AuthResult> {
    const userWithPassword = await authRepository.findByEmailWithPassword(input.email);
    if (!userWithPassword) {
      throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const isValidPassword = await verifyPassword(input.password, userWithPassword.passwordHash);
    if (!isValidPassword) {
      throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const { passwordHash: _passwordHash, ...user } = userWithPassword;
    const token = signAccessToken({ sub: user.id, email: user.email });
    return { user, token };
  },

  async getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await authRepository.findPublicById(userId);
    if (!user) {
      throw AppError.unauthorized('Authenticated user no longer exists');
    }

    return user;
  },

  async updateProfile(
    userId: string,
    input: { name?: string; avatarUrl?: string | null }
  ): Promise<PublicUser> {
    const existing = await authRepository.findPublicById(userId);
    if (!existing) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    return authRepository.updateProfile(userId, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
    });
  },

  async changePassword(
    userId: string,
    input: { currentPassword: string; newPassword: string }
  ): Promise<void> {
    const user = await authRepository.findByIdWithPassword(userId);
    if (!user) {
      throw AppError.notFound('User not found', 'USER_NOT_FOUND');
    }

    const matches = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!matches) {
      throw AppError.unauthorized('Current password is incorrect', 'INVALID_CREDENTIALS');
    }

    const newHash = await hashPassword(input.newPassword);
    await authRepository.updatePasswordHash(userId, newHash);
  },
};

