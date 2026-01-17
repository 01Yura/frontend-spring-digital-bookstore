import React, { useState, useEffect } from 'react';
import { analyticsApi } from '../../api/analytics';
import { PopularBooksResponse } from '../../types/api';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import { Alert } from '../Alert';
import { Button } from '../Button';
import { Select } from '../Select';
import { GENRE_LABELS } from '../../utils/constants';
import './Analytics.css';

export const PopularBooks: React.FC = () => {
  const [data, setData] = useState<PopularBooksResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState<'views' | 'downloads' | 'purchases' | 'revenue'>('views');

  const fetchPopularBooks = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await analyticsApi.getPopularBooks(limit, sortBy);
      setData(response);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Ошибка загрузки популярных книг');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPopularBooks();
  }, [limit, sortBy]);

  const handleLimitChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newLimit = parseInt(e.target.value, 10);
    if (newLimit > 0 && newLimit <= 100) {
      setLimit(newLimit);
    }
  };

  if (loading) {
    return <div className="analytics-loading">Загрузка...</div>;
  }

  if (error) {
    return (
      <div className="analytics-error">
        <Alert type="error">{error}</Alert>
        <Button onClick={fetchPopularBooks} style={{ marginTop: '1rem' }}>
          Обновить
        </Button>
      </div>
    );
  }

  if (!data || data.books.length === 0) {
    return <div className="analytics-empty">Нет данных о популярных книгах</div>;
  }

  return (
    <div className="analytics-popular-books">
      <div className="analytics-header">
        <h2>Популярные книги</h2>
        <div className="analytics-filters">
          <div className="filter-group">
            <label htmlFor="sort-by">Сортировка:</label>
            <Select
              id="sort-by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              options={[
                { value: 'views', label: 'По просмотрам' },
                { value: 'downloads', label: 'По скачиваниям' },
                { value: 'purchases', label: 'По покупкам' },
                { value: 'revenue', label: 'По выручке' },
              ]}
            />
          </div>
          <div className="filter-group">
            <label htmlFor="limit">Количество:</label>
            <input
              id="limit"
              type="number"
              min="1"
              max="100"
              value={limit}
              onChange={handleLimitChange}
              className="limit-input"
            />
          </div>
        </div>
      </div>

      <div className="popular-books-table">
        <table>
          <thead>
            <tr>
              <th>Рейтинг</th>
              <th>Название</th>
              <th>Жанр</th>
              <th>Просмотры</th>
              <th>Скачивания</th>
              <th>Покупки</th>
              <th>Выручка</th>
            </tr>
          </thead>
          <tbody>
            {data.books.map((book) => (
              <tr key={book.bookId}>
                <td className="rank-cell">#{book.rank}</td>
                <td className="title-cell">{book.bookTitle}</td>
                <td className="genre-cell">
                  {book.bookGenre ? GENRE_LABELS[book.bookGenre] || book.bookGenre : '-'}
                </td>
                <td>{formatNumber(book.viewCount)}</td>
                <td>{formatNumber(book.downloadCount)}</td>
                <td>{formatNumber(book.purchaseCount)}</td>
                <td className="revenue-cell">{formatCurrency(book.totalRevenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
