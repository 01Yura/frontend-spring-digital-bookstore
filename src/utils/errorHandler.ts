import { AxiosError } from 'axios';
import { ErrorResponse } from '../types/api';

export const getErrorMessage = (error: unknown): string => {
  if (error instanceof AxiosError) {
    const errorData = error.response?.data as ErrorResponse | undefined;
    return errorData?.message || error.message || 'Произошла ошибка';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Произошла неизвестная ошибка';
};

export const getFieldErrors = (error: unknown): Record<string, string> => {
  if (error instanceof AxiosError) {
    const errorData = error.response?.data as ErrorResponse | undefined;
    return errorData?.fieldErrors || {};
  }
  return {};
};

