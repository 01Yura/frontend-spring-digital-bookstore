import { apiClient } from './client';
import { CheckoutResponse } from '../types/api';

export const paymentApi = {
  createCheckout: async (bookId: number): Promise<CheckoutResponse> => {
    const response = await apiClient.post<CheckoutResponse>(
      `/payment/checkout/${bookId}`
    );
    return response.data;
  },
};

