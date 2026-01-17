import { apiClient } from './client';
import { MessageRequest, MessageResponse } from '../types/api';

export const messagesApi = {
  sendCensoredMessage: async (
    bookId: number,
    data: MessageRequest
  ): Promise<MessageResponse> => {
    const response = await apiClient.post<MessageResponse>(
      `/books/${bookId}/message/censored`,
      data
    );
    return response.data;
  },

  sendUncensoredMessage: async (
    bookId: number,
    data: MessageRequest
  ): Promise<MessageResponse> => {
    const response = await apiClient.post<MessageResponse>(
      `/books/${bookId}/message/uncensored`,
      data
    );
    return response.data;
  },
};

