import { apiClient } from './client';
import { ReviewResponse, Page, CreateReviewRequest, UpdateReviewRequest } from '../types/api';

export interface ReviewsQueryParams {
  page?: number;
  size?: number;
  sort?: string;
}

export const reviewsApi = {
  getBookReviews: async (
    bookId: number,
    params?: ReviewsQueryParams
  ): Promise<Page<ReviewResponse>> => {
    const response = await apiClient.get<Page<ReviewResponse>>(`/books/${bookId}/reviews`, {
      params,
    });
    return response.data;
  },

  createReview: async (
    bookId: number,
    data: CreateReviewRequest
  ): Promise<ReviewResponse> => {
    const response = await apiClient.post<ReviewResponse>(`/books/${bookId}/reviews`, data);
    return response.data;
  },

  updateReview: async (
    bookId: number,
    data: UpdateReviewRequest
  ): Promise<ReviewResponse> => {
    const response = await apiClient.put<ReviewResponse>(`/books/${bookId}/reviews/my`, data);
    return response.data;
  },

  getMyReviews: async (params?: ReviewsQueryParams): Promise<Page<ReviewResponse>> => {
    const response = await apiClient.get<Page<ReviewResponse>>('/reviews/my', { params });
    return response.data;
  },
};

