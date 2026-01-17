import React, { useState } from 'react';
import { analyticsApi } from '../../api/analytics';
import { BookAnalyticsResponse } from '../../types/api';
import { formatCurrency, formatNumber, formatDateTime, formatRating } from '../../utils/formatters';
import { Alert } from '../Alert';
import { Button } from '../Button';
import { Input } from '../Input';
import { GENRE_LABELS } from '../../utils/constants';
import './Analytics.css';

export const BookAnalytics: React.FC = () => {
  const [bookId, setBookId] = useState<string>('');
  const [data, setData] = useState<BookAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBookAnalytics = async () => {
    const id = parseInt(bookId, 10);
    if (!id || isNaN(id)) {
      setError('Введите корректный ID книги');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await analyticsApi.getBookAnalytics(id);
      setData(response);
    } catch (err: any) {
      if (err.response?.status === 404) {
        setError(`Статистика не найдена для книги с ID ${id}`);
      } else {
        setError(err.response?.data?.message || 'Ошибка загрузки статистики');
      }
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchBookAnalytics();
  };

  return (
    <div className="analytics-book">
      <div className="analytics-header">
        <h2>Статистика по книге</h2>
      </div>

      <form onSubmit={handleSubmit} className="book-analytics-form">
        <div className="form-group">
          <Input
            type="number"
            label="ID книги"
            value={bookId}
            onChange={(e) => setBookId(e.target.value)}
            placeholder="Введите ID книги"
            min="1"
          />
          <Button type="submit" loading={loading}>
            Загрузить
          </Button>
        </div>
      </form>

      {error && (
        <div style={{ marginTop: '1rem' }}>
          <Alert type="error">
            {error}
          </Alert>
        </div>
      )}

      {data && (
        <div className="book-analytics-details">
          <div className="book-analytics-header">
            <h3>{data.bookTitle}</h3>
            {data.bookGenre && (
              <span className="book-genre">
                {GENRE_LABELS[data.bookGenre] || data.bookGenre}
              </span>
            )}
          </div>

          <div className="book-metrics-grid">
            <div className="metric-card">
              <div className="metric-title">Просмотры</div>
              <div className="metric-value">{formatNumber(data.viewCount)}</div>
              <div className="metric-subtitle">Уникальных: {formatNumber(data.uniqueViewers)}</div>
            </div>

            <div className="metric-card">
              <div className="metric-title">Скачивания</div>
              <div className="metric-value">{formatNumber(data.downloadCount)}</div>
              <div className="metric-subtitle">Уникальных: {formatNumber(data.uniqueDownloaders)}</div>
            </div>

            <div className="metric-card">
              <div className="metric-title">Покупки</div>
              <div className="metric-value">{formatNumber(data.purchaseCount)}</div>
              <div className="metric-subtitle">Уникальных: {formatNumber(data.uniquePurchasers)}</div>
            </div>

            <div className="metric-card">
              <div className="metric-title">Отзывы</div>
              <div className="metric-value">{formatNumber(data.reviewCount)}</div>
            </div>

            <div className="metric-card">
              <div className="metric-title">Рейтинги</div>
              <div className="metric-value">{formatNumber(data.ratingCount)}</div>
            </div>

            <div className="metric-card">
              <div className="metric-title">Средний рейтинг</div>
              <div className="metric-value">{formatRating(data.averageRating)}</div>
            </div>

            <div className="metric-card highlight">
              <div className="metric-title">Выручка</div>
              <div className="metric-value">{formatCurrency(data.totalRevenue)}</div>
            </div>
          </div>

          <div className="book-analytics-meta">
            <p>
              <strong>Последнее обновление:</strong> {formatDateTime(data.aggregatedAt)}
            </p>
            <p>
              <strong>Создано:</strong> {formatDateTime(data.createdAt)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
