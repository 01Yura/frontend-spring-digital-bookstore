import { apiClient } from './client';
import { SupportRequest, SupportResponse } from '../types/api';

export const supportApi = {
  sendMessage: async (data: SupportRequest): Promise<SupportResponse> => {
    const response = await apiClient.post<SupportResponse>('/support', data);
    return response.data;
  },

  sendFile: async (file: File, message?: string, telegram?: string): Promise<SupportResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    if (message) {
      formData.append('message', message);
    }
    if (telegram) {
      formData.append('telegram', telegram);
    }

    const response = await apiClient.post<SupportResponse>('/support/file', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};
