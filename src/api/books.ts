import { apiClient } from './client';
import {
  BookResponse,
  Page,
  CreateBookRequest,
  UpdateBookRequest,
  PutBookRequest,
} from '../types/api';

export interface BooksQueryParams {
  page?: number;
  size?: number;
  sort?: string;
  genre?: string;
}

export const booksApi = {
  getBooks: async (params?: BooksQueryParams): Promise<Page<BookResponse>> => {
    const response = await apiClient.get<Page<BookResponse>>('/books', { params });
    return response.data;
  },

  getBook: async (bookId: number, signal?: AbortSignal): Promise<BookResponse> => {
    console.log('[booksApi] getBook called for bookId:', bookId, new Date().toISOString());
    const response = await apiClient.get<BookResponse>(`/books/${bookId}`, { signal });
    console.log('[booksApi] getBook response received for bookId:', bookId);
    return response.data;
  },

  getBookImageUrl: (bookId: number): string => {
    return `${apiClient.defaults.baseURL}/books/${bookId}/image`;
  },

  downloadBook: async (bookId: number): Promise<Blob> => {
    const response = await apiClient.get(`/books/${bookId}/download`, {
      responseType: 'blob',
    });
    return response.data;
  },
};

export const adminBooksApi = {
  createBook: async (data: CreateBookRequest): Promise<BookResponse> => {
    const response = await apiClient.post<BookResponse>('/admin/books', data);
    return response.data;
  },

  createBooksBatch: async (data: CreateBookRequest[]): Promise<BookResponse[]> => {
    const response = await apiClient.post<BookResponse[]>('/admin/books/batch', data);
    return response.data;
  },

  updateBook: async (bookId: number, data: PutBookRequest): Promise<BookResponse> => {
    const response = await apiClient.put<BookResponse>(`/admin/books/${bookId}`, data);
    return response.data;
  },

  patchBook: async (bookId: number, data: UpdateBookRequest): Promise<BookResponse> => {
    const response = await apiClient.patch<BookResponse>(`/admin/books/${bookId}`, data);
    return response.data;
  },

  patchBookWithImage: async (
    bookId: number,
    formData: FormData,
    params?: {
      title?: string;
      authorName?: string;
      description?: string;
      publishedYear?: number;
      genre?: string;
    }
  ): Promise<BookResponse> => {
    const response = await apiClient.patch<BookResponse>(
      `/admin/books/${bookId}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        params,
      }
    );
    return response.data;
  },

  patchBookWithFiles: async (
    bookId: number,
    formData: FormData
  ): Promise<BookResponse> => {
    const response = await apiClient.patch<BookResponse>(
      `/admin/books/${bookId}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  deleteBook: async (bookId: number): Promise<void> => {
    await apiClient.delete(`/admin/books/${bookId}`);
  },

  deleteAuthor: async (authorId: number): Promise<void> => {
    await apiClient.delete(`/admin/books/authors/${authorId}`);
  },

  uploadBookImage: async (bookId: number, file: File): Promise<{ message: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<{ message: string }>(
      `/admin/books/${bookId}/image`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  uploadBookPdf: async (bookId: number, file: File): Promise<{ message: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<{ message: string }>(
      `/admin/books/${bookId}/pdf`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },
};

