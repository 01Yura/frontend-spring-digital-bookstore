import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { reviewsApi } from '../api/reviews';
import { usersApi } from '../api/users';
import { ReviewResponse, CurrentUserResponse } from '../types/api';
import { Link } from 'react-router-dom';
import { Alert } from '../components/Alert';
import './Profile.css';

export const Profile: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [user, setUser] = useState<CurrentUserResponse | null>(null);
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [userLoading, setUserLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      loadUserData();
      loadMyReviews();
    }
  }, [isAuthenticated]);

  const loadUserData = async () => {
    try {
      const userData = await usersApi.getCurrentUser();
      setUser(userData);
    } catch (err) {
      setError('Ошибка загрузки данных пользователя');
    } finally {
      setUserLoading(false);
    }
  };

  const loadMyReviews = async () => {
    try {
      const response = await reviewsApi.getMyReviews({ page: 0, size: 50 });
      setReviews(response.content);
    } catch (err) {
      if (!error) {
        setError('Ошибка загрузки отзывов');
      }
    } finally {
      setReviewsLoading(false);
    }
  };

  const getRoleLabel = (userRole: string): string => {
    if (userRole === 'ADMIN') return 'Администратор';
    return 'Пользователь';
  };

  if (!isAuthenticated) {
    return <div className="error">Необходима авторизация</div>;
  }

  return (
    <div className="profile">
      <h1>Мой профиль</h1>

      {error && <Alert type="error">{error}</Alert>}

      <div className="profile-section">
        <h2>Информация о пользователе</h2>
        {userLoading ? (
          <div className="loading">Загрузка...</div>
        ) : user ? (
          <div className="user-info">
            <div className="user-info-item">
              <span className="user-info-label">Имя:</span>
              <span className="user-info-value">{user.nickname}</span>
            </div>
            <div className="user-info-item">
              <span className="user-info-label">Email:</span>
              <span className="user-info-value">{user.email}</span>
            </div>
            <div className="user-info-item">
              <span className="user-info-label">Роль:</span>
              <span className="user-info-value">{getRoleLabel(user.role)}</span>
            </div>
          </div>
        ) : (
          <p className="empty-state">Не удалось загрузить данные пользователя</p>
        )}
      </div>

      <div className="profile-section">
        <h2>Мои отзывы ({reviews.length})</h2>
        {reviewsLoading ? (
          <div className="loading">Загрузка...</div>
        ) : reviews.length === 0 ? (
          <p className="empty-state">У вас пока нет отзывов</p>
        ) : (
          <div className="reviews-list">
            {reviews.map((review) => (
              <div key={review.id} className="review-item">
                <div className="review-header">
                  <Link to={`/books/${review.bookId}`} className="review-book-link">
                    Книга #{review.bookId}
                  </Link>
                  <span className="review-date">
                    {new Date(review.createdAt).toLocaleDateString('ru-RU')}
                  </span>
                </div>
                <p className="review-text">{review.text}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

