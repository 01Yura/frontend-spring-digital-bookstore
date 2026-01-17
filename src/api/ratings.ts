import { apiClient } from './client';
import { RatingResponse, CreateRatingRequest, UpdateRatingRequest } from '../types/api';

export const ratingsApi = {
  createRating: async (bookId: number, data: CreateRatingRequest): Promise<RatingResponse> => {
    const response = await apiClient.post<RatingResponse>(`/books/${bookId}/ratings`, data);
    return response.data;
  },

  updateRating: async (bookId: number, data: UpdateRatingRequest): Promise<RatingResponse> => {
    const response = await apiClient.put<RatingResponse>(`/books/${bookId}/ratings/my`, data);
    return response.data;
  },

  getMyRating: async (bookId: number): Promise<RatingResponse | null> => {
    try {
      const response = await apiClient.get<RatingResponse>(`/books/${bookId}/ratings/my`);
      return response.data;
    } catch (err: any) {
      // Если рейтинг не найден (404), возвращаем null
      if (err.response?.status === 404) {
        return null;
      }
      throw err;
    }
  },
};

