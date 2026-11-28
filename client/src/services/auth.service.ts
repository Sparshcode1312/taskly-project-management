import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  AuthUserResponse,
  LoginPayload,
  RegisterPayload,
  User,
} from '@/types/auth.types';
import { apiClient } from './api';

export const authService = {
  async register(payload: RegisterPayload): Promise<User> {
    const response = await apiClient.post<ApiSuccessResponse<AuthUserResponse>>(
      '/auth/register',
      payload
    );
    return response.data.data.user;
  },

  async login(payload: LoginPayload): Promise<User> {
    const response = await apiClient.post<ApiSuccessResponse<AuthUserResponse>>(
      '/auth/login',
      payload
    );
    return response.data.data.user;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get<ApiSuccessResponse<AuthUserResponse>>('/auth/me');
    return response.data.data.user;
  },

  async updateProfile(payload: { name?: string; avatarUrl?: string | null }): Promise<User> {
    const response = await apiClient.patch<ApiSuccessResponse<AuthUserResponse>>(
      '/auth/me',
      payload
    );
    return response.data.data.user;
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<void> {
    await apiClient.patch('/auth/password', payload);
  },
};

