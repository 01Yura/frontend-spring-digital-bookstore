import { apiClient } from './client';
import {
  SystemAnalyticsResponse,
  SystemAnalyticsHistoryResponse,
  BookAnalyticsResponse,
  BookAnalyticsHistoryResponse,
  PopularBooksResponse,
} from '../types/api';

export const analyticsApi = {
  /**
   * Получить последнюю общую статистику системы
   */
  getOverview: async (): Promise<SystemAnalyticsResponse> => {
    const response = await apiClient.get<SystemAnalyticsResponse>(
      '/admin/analytics/overview'
    );
    return response.data;
  },

  /**
   * Получить историю общей статистики за период
   */
  getOverviewHistory: async (
    startDate?: string,
    endDate?: string
  ): Promise<SystemAnalyticsHistoryResponse> => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const url = `/admin/analytics/overview/history${
      params.toString() ? `?${params.toString()}` : ''
    }`;
    const response = await apiClient.get<SystemAnalyticsHistoryResponse>(url);
    return response.data;
  },

  /**
   * Получить последнюю статистику по конкретной книге
   */
  getBookAnalytics: async (
    bookId: number
  ): Promise<BookAnalyticsResponse> => {
    const response = await apiClient.get<BookAnalyticsResponse>(
      `/admin/analytics/books/${bookId}`
    );
    return response.data;
  },

  /**
   * Получить историю статистики по книге за период
   */
  getBookAnalyticsHistory: async (
    bookId: number,
    startDate?: string,
    endDate?: string
  ): Promise<BookAnalyticsHistoryResponse> => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const url = `/admin/analytics/books/${bookId}/history${
      params.toString() ? `?${params.toString()}` : ''
    }`;
    const response = await apiClient.get<BookAnalyticsHistoryResponse>(url);
    return response.data;
  },

  /**
   * Получить список популярных книг
   */
  getPopularBooks: async (
    limit: number = 10,
    sortBy: 'views' | 'downloads' | 'purchases' | 'revenue' = 'views'
  ): Promise<PopularBooksResponse> => {
    const params = new URLSearchParams();
    params.append('limit', limit.toString());
    params.append('sortBy', sortBy);

    const response = await apiClient.get<PopularBooksResponse>(
      `/admin/analytics/popular?${params.toString()}`
    );
    return response.data;
  },
};
