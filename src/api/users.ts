import { apiClient } from './client';
import { AdminUserResponse, CurrentUserResponse } from '../types/api';

export const usersApi = {
  getCurrentUser: async (): Promise<CurrentUserResponse> => {
    const response = await apiClient.get<CurrentUserResponse>('/users/me');
    return response.data;
  },
};

export const adminUsersApi = {
  getUsers: async (): Promise<AdminUserResponse[]> => {
    const response = await apiClient.get<AdminUserResponse[]>('/admin/users');
    return response.data;
  },

  deleteUser: async (userId: number): Promise<void> => {
    await apiClient.delete(`/admin/users/${userId}`);
  },
};

