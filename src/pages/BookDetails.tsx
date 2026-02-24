import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { booksApi } from '../api/books';
import { reviewsApi } from '../api/reviews';
import { ratingsApi } from '../api/ratings';
import { messagesApi } from '../api/messages';
import { paymentApi } from '../api/payment';
import { BookResponse, ReviewResponse, RatingResponse } from '../types/api';
import { GENRE_LABELS } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/Button';
import { Textarea } from '../components/Textarea';
import { Input } from '../components/Input';
import { Alert } from '../components/Alert';
import { PaymentBanner } from '../components/PaymentBanner';
import { BookImage } from '../components/BookImage';
import { Book3DViewer } from '../components/Book3DViewer';
import { AxiosError } from 'axios';
import { ErrorResponse } from '../types/api';
import './BookDetails.css';

export const BookDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const [book, setBook] = useState<BookResponse | null>(null);
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [myReview, setMyReview] = useState<ReviewResponse | null>(null);
  const [myRating, setMyRating] = useState<RatingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [ratingValue, setRatingValue] = useState<string>('5');
  const [messageText, setMessageText] = useState('');
  const [messageResponse, setMessageResponse] = useState<string | null>(null);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [isPurchased, setIsPurchased] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [show3D, setShow3D] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<{
    type: 'success' | 'pending' | 'cancelled' | null;
    message: string;
  }>({ type: null, message: '' });
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    console.log('[BookDetails] useEffect triggered for bookId:', id);
    
    // Отменяем предыдущий запрос, если он существует
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Создаем новый AbortController для этого эффекта
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    
    if (id) {
      // Сбрасываем состояние при переходе на другую книгу
      setMyReview(null);
      setMyRating(null);
      setReviewText('');
      setRatingValue('5');
      setError(null);
      setSuccessMessage(null);
      
      loadBook(signal);
      loadReviews();
    }
    
    // Cleanup функция для отмены запроса при размонтировании или изменении id
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [id]);

  // Отдельный эффект для загрузки рейтинга и отзыва при изменении авторизации или id
  // Используем ref для отслеживания, чтобы не загружать данные сразу после обновления
  const skipNextLoadRef = React.useRef(false);
  
  useEffect(() => {
    if (id && isAuthenticated && !skipNextLoadRef.current) {
      loadReviews();
    }
    // Сбрасываем флаг после выполнения
    if (skipNextLoadRef.current) {
      skipNextLoadRef.current = false;
    }
  }, [id, isAuthenticated]);

  // Эффект для обработки query параметров платежа
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const paymentStatus = params.get('payment');

    if (paymentStatus) {
      let message = '';
      let type: 'success' | 'pending' | 'cancelled' = 'success';

      switch (paymentStatus) {
        case 'success':
          message = 'Оплата прошла успешно! Теперь вы можете скачать книгу.';
          type = 'success';
          setIsPurchased(true);
          setError(null);
          break;
        case 'pending':
          message = 'Платеж обрабатывается. Пожалуйста, подождите подтверждения. Вы сможете скачать книгу после подтверждения платежа.';
          type = 'pending';
          break;
        case 'cancelled':
          message = 'Оплата была отменена. Вы можете попробовать снова позже.';
          type = 'cancelled';
          break;
        default:
          return;
      }

      setPaymentMessage({ type, message });

      // Очищаем URL и скрываем баннер через 5 секунд
      const timer = setTimeout(() => {
        navigate(location.pathname, { replace: true });
        setPaymentMessage({ type: null, message: '' });
      }, 5000);

      return () => clearTimeout(timer);
    } else {
      // Если параметров нет, сбрасываем сообщение
      setPaymentMessage({ type: null, message: '' });
    }
  }, [location, navigate]);

  const loadBook = async (signal?: AbortSignal) => {
    if (!id) return;
    console.log('[BookDetails] loadBook called for bookId:', id, new Date().toISOString());
    try {
      const bookData = await booksApi.getBook(Number(id), signal);
      console.log('[BookDetails] getBook response received for bookId:', id);
      
      // Проверяем, не был ли запрос отменен
      if (signal?.aborted) {
        console.log('[BookDetails] Request was aborted, ignoring response');
        return;
      }
      
      setBook(bookData);
      if (bookData.reviews) {
        setReviews(bookData.reviews);
      }
      // Проверяем статус покупки для платных книг, если пользователь авторизован
      if (isAuthenticated && bookData.price > 0 && bookData.hasFile) {
        checkPurchaseStatus(Number(id));
      }
    } catch (err) {
      // Игнорируем ошибки отмены запроса
      if (signal?.aborted || (err as any)?.name === 'AbortError' || (err as any)?.code === 'ERR_CANCELED') {
        console.log('[BookDetails] Request was aborted');
        return;
      }
      setError('Книга не найдена');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  const checkPurchaseStatus = async (bookId: number) => {
    try {
      // Пытаемся создать checkout - если книга уже куплена, получим ошибку 400
      // Это создаст checkout session, но она будет использована при нажатии на кнопку
      const response = await paymentApi.createCheckout(bookId);
      // Если получили checkoutUrl - книга не куплена, ничего не делаем
      // Если получили message - бесплатная книга (но мы уже проверили price > 0)
      if (response.message) {
        setIsPurchased(true);
      }
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      const errorMessage = axiosError.response?.data?.message || '';
      const errorCode = axiosError.response?.data?.error || '';
      
      // Если книга уже куплена - устанавливаем флаг
      if (axiosError.response?.status === 400 && 
          (errorCode === 'BOOK_ALREADY_PURCHASED' || 
           errorMessage.toLowerCase().includes('already purchased') ||
           errorMessage.toLowerCase().includes('уже оплачена'))) {
        setIsPurchased(true);
      }
      // Игнорируем другие ошибки при проверке статуса (401, 404 и т.д.)
    }
  };

  const loadReviews = async (skipMyData = false) => {
    if (!id) return;
    try {
      const response = await reviewsApi.getBookReviews(Number(id), {
        page: 0,
        size: 20,
      });
      setReviews(response.content);
      // Проверяем, есть ли наш отзыв и рейтинг (пропускаем, если skipMyData = true)
      if (isAuthenticated && !skipMyData) {
        // Загружаем отзыв (увеличиваем размер страницы, чтобы найти отзыв)
        try {
          const myReviews = await reviewsApi.getMyReviews({ page: 0, size: 100 });
          const found = myReviews.content.find((r) => r.bookId === Number(id));
          if (found) {
            // Всегда обновляем состояние, если нашли отзыв
            setMyReview(found);
            setReviewText(found.text);
          } else {
            // Если отзыв не найден, сбрасываем состояние только если его точно нет
            // Не сбрасываем, если это может быть ошибка загрузки
            if (!myReview) {
              setMyReview(null);
              setReviewText('');
            }
          }
        } catch (err) {
          console.error('Ошибка загрузки моего отзыва:', err);
          // При ошибке не сбрасываем состояние, чтобы не потерять данные
        }
        
        // Загружаем рейтинг
        try {
          const myRatingData = await ratingsApi.getMyRating(Number(id));
          if (myRatingData) {
            setMyRating(myRatingData);
            setRatingValue(myRatingData.value.toString());
          } else {
            // Если рейтинг не найден, сбрасываем состояние только если его точно нет
            // Не сбрасываем, если это может быть ошибка загрузки
            if (!myRating) {
              setMyRating(null);
              setRatingValue('5');
            }
          }
        } catch (err) {
          console.error('Ошибка загрузки моего рейтинга:', err);
          // При ошибке не сбрасываем состояние
        }
      } else if (!isAuthenticated) {
        // Если пользователь не авторизован, сбрасываем состояние
        setMyReview(null);
        setMyRating(null);
        setReviewText('');
        setRatingValue('5');
      }
    } catch (err) {
      console.error('Ошибка загрузки отзывов:', err);
      // При ошибке не сбрасываем состояние, чтобы не потерять данные
    }
  };

  const handleDownload = async () => {
    if (!id) return;
    try {
      const blob = await booksApi.downloadBook(Number(id));
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${book?.title || 'book'}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      setIsPurchased(true);
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      if (axiosError.response?.status === 402) {
        // Требуется оплата
        const errorMessage = axiosError.response?.data?.message || 'Требуется оплата';
        if (confirm(`${errorMessage}\n\nХотите перейти к оплате?`)) {
          handlePurchase();
        }
      } else {
        alert(axiosError.response?.data?.message || 'Ошибка скачивания');
      }
    }
  };

  const handlePurchase = async () => {
    if (!id || !book) return;
    
    // Если пользователь не авторизован, перенаправляем на страницу входа
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    
    // Если книга уже куплена - сразу скачиваем
    if (isPurchased) {
      handleDownload();
      return;
    }
    
    setPurchasing(true);
    setError(null);
    
    try {
      const response = await paymentApi.createCheckout(Number(id));
      
      if (response.checkoutUrl) {
        // Перенаправляем на страницу оплаты Stripe
        window.location.href = response.checkoutUrl;
      } else if (response.message) {
        // Бесплатная книга
        alert(response.message);
        setIsPurchased(true);
        setPurchasing(false);
      }
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      const errorMessage = axiosError.response?.data?.message || '';
      const errorCode = axiosError.response?.data?.error || '';
      
      // Проверяем, что книга уже куплена (на случай, если статус не был проверен при загрузке)
      if (axiosError.response?.status === 400 && 
          (errorCode === 'BOOK_ALREADY_PURCHASED' || 
           errorMessage.toLowerCase().includes('already purchased') ||
           errorMessage.toLowerCase().includes('уже оплачена'))) {
        // Книга уже куплена - устанавливаем флаг и скачиваем
        setIsPurchased(true);
        setPurchasing(false);
        handleDownload();
      } else {
        setError(errorMessage || 'Ошибка создания платежа');
        setPurchasing(false);
      }
    }
  };

  const handleSubmitReview = async () => {
    if (!id || !reviewText.trim()) return;
    try {
      let review: ReviewResponse;
      if (myReview) {
        review = await reviewsApi.updateReview(Number(id), { text: reviewText });
        setSuccessMessage('Отзыв успешно обновлен');
      } else {
        review = await reviewsApi.createReview(Number(id), { text: reviewText });
        setSuccessMessage('Отзыв успешно добавлен');
      }
      // Обновляем состояние сразу из ответа API
      setMyReview(review);
      setReviewText(review.text);
      
      // Устанавливаем флаг, чтобы предотвратить перезагрузку данных в useEffect
      skipNextLoadRef.current = true;
      
      // Обновляем только список отзывов на странице (skipMyData = true, чтобы не перезаписывать myReview)
      await loadReviews(true);
      
      setError(null);
      // Alert автоматически скроется через 5 секунд
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      setError(axiosError.response?.data?.message || 'Ошибка сохранения отзыва');
    }
  };

  const handleSubmitRating = async () => {
    if (!id) return;
    const numericValue = Number(ratingValue);
    if (isNaN(numericValue) || numericValue < 1 || numericValue > 10) {
      setError('Оценка должна быть от 1 до 10');
      return;
    }
    try {
      let rating: RatingResponse;
      const wasExisting = !!myRating;
      if (myRating) {
        rating = await ratingsApi.updateRating(Number(id), { value: numericValue });
      } else {
        rating = await ratingsApi.createRating(Number(id), { value: numericValue });
      }
      // Обновляем состояние сразу из ответа API
      setMyRating(rating);
      setRatingValue(rating.value.toString());
      // Перезагружаем данные книги для обновления среднего рейтинга (публичный запрос)
      await loadBook();
      // Не загружаем myRating заново - он уже обновлен из ответа API
      setError(null);
      if (wasExisting) {
        setSuccessMessage('Оценка успешно обновлена');
      } else {
        setSuccessMessage('Оценка успешно добавлена');
      }
      // Скрываем сообщение об успехе через 5 секунд
      setTimeout(() => {
        setSuccessMessage(null);
      }, 5000);
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      setError(axiosError.response?.data?.message || 'Ошибка сохранения рейтинга');
    }
  };

  const handleSendMessage = async (censored: boolean) => {
    if (!id || !messageText.trim()) return;
    setSendingMessage(true);
    setMessageResponse(null);
    try {
      const response = censored
        ? await messagesApi.sendCensoredMessage(Number(id), { message: messageText })
        : await messagesApi.sendUncensoredMessage(Number(id), { message: messageText });
      setMessageResponse(response.message);
      setMessageText('');
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      setError(axiosError.response?.data?.message || 'Ошибка отправки сообщения');
    } finally {
      setSendingMessage(false);
    }
  };

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  if (!book) {
    return <div className="error">Книга не найдена</div>;
  }

  return (
    <div className="book-details">
      <Button onClick={() => navigate(-1)} variant="outline" className="back-button" data-testid="book-details-back-button">
        ← Назад
      </Button>

      {/* Баннер с сообщением об оплате */}
      {paymentMessage.type && (
        <PaymentBanner 
          type={paymentMessage.type}
          message={paymentMessage.message}
          onClose={() => setPaymentMessage({ type: null, message: '' })}
        />
      )}

      {error && (
        <Alert 
          type="error" 
          onClose={() => setError(null)}
        >
          {error}
        </Alert>
      )}
      {successMessage && (
        <Alert 
          type="success" 
          onClose={() => setSuccessMessage(null)}
        >
          {successMessage}
        </Alert>
      )}

      <div className="book-details-content">
        <div className="book-details-main">
          <div className={`book-details-image ${show3D ? 'book-details-image--3d' : ''}`}>
            <button
              className={`book-3d-toggle ${show3D ? 'active' : ''}`}
              onClick={() => setShow3D(!show3D)}
              title={show3D ? 'Обычный вид' : '3D просмотр'}
            >
              {show3D ? '📷 2D' : '👁 3D'}
            </button>
            {show3D ? (
              <Book3DViewer bookId={book.id} alt={book.title} title={book.title} />
            ) : (
              <BookImage bookId={book.id} alt={book.title} />
            )}
          </div>
          <div className="book-details-info">
            <h1>{book.title}</h1>
            <p className="book-author">Автор: {book.author.fullName}</p>
            {book.genre && (
              <p className="book-genre">
                Жанр: {GENRE_LABELS[book.genre] || book.genre}
              </p>
            )}
            {book.publishedYear && (
              <p className="book-year">Год издания: {book.publishedYear}</p>
            )}
            <div className="book-rating">
              <span className="rating-value">⭐ {book.ratingAvg.toFixed(1)}</span>
              <span className="rating-count">({book.ratingCount} оценок)</span>
            </div>
            {book.description && (
              <div className="book-description">
                <h3>Описание</h3>
                <p>{book.description}</p>
              </div>
            )}
            <div className="book-price-section">
              {book.price === 0 ? (
                <div className="book-price-free">Бесплатно</div>
              ) : (
                <div className="book-price">
                  {book.discountPercent > 0 ? (
                    <>
                      <span className="price-original">${book.price.toFixed(2)}</span>
                      <span className="price-discount">-{book.discountPercent}%</span>
                      <span className="price-final">${book.finalPrice.toFixed(2)}</span>
                    </>
                  ) : (
                    <span className="price-final">${book.price.toFixed(2)}</span>
                  )}
                </div>
              )}
            </div>
            {book.hasFile && (
              <div className="book-actions-buttons">
                {isAuthenticated && (book.price === 0 || isPurchased) ? (
                  <Button 
                    onClick={handleDownload} 
                    className="download-button" 
                    data-testid="book-details-download-button"
                  >
                    📥 Скачать PDF
                  </Button>
                ) : !isAuthenticated && book.price === 0 ? (
                  // Бесплатная книга, но пользователь не авторизован
                  <Button 
                    onClick={() => navigate('/login')} 
                    className="purchase-button" 
                    data-testid="book-details-login-button"
                  >
                    🔐 Войти для скачивания
                  </Button>
                ) : book.price > 0 ? (
                  <>
                    <Button 
                      onClick={handlePurchase} 
                      className="purchase-button" 
                      loading={purchasing}
                      disabled={purchasing}
                      data-testid="book-details-purchase-button"
                    >
                      💳 Купить за ${book.finalPrice.toFixed(2)}
                    </Button>
                    <Button
                      onClick={() => window.open('https://docs.stripe.com/testing#cards', '_blank')}
                      className="test-cards-button"
                      variant="secondary"
                      size="small"
                      data-testid="book-details-test-cards-button"
                    >
                      Карты тут
                    </Button>
                  </>
                ) : null}
              </div>
            )}
          </div>
        </div>

        {isAuthenticated && (
          <div className="book-actions">
            <div className="rating-section">
              <h3>Ваша оценка</h3>
              <div className="rating-input">
                <Input
                  type="number"
                  label="Оценка (1-10)"
                  min={1}
                  max={10}
                  value={ratingValue}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Если поле пустое, оставляем пустым
                    if (value === '') {
                      setRatingValue('');
                      return;
                    }
                    // Если значение "0", очищаем поле (минимальное значение 1)
                    if (value === '0') {
                      setRatingValue('');
                      return;
                    }
                    // Парсим число и убираем ведущие нули
                    const numValue = parseInt(value, 10);
                    if (!isNaN(numValue)) {
                      // Ограничиваем значение диапазоном 1-10
                      if (numValue > 10) {
                        setRatingValue('10');
                      } else if (numValue < 1) {
                        setRatingValue('');
                      } else {
                        setRatingValue(numValue.toString());
                      }
                    } else {
                      // Если не число, оставляем как есть (для частичного ввода)
                      setRatingValue(value);
                    }
                  }}
                  data-testid="book-details-rating-input"
                />
                <Button onClick={handleSubmitRating} data-testid="book-details-rating-submit-button">
                  {myRating ? 'Обновить оценку' : 'Поставить оценку'}
                </Button>
              </div>
            </div>

            <div className="review-section">
              <h3>{myReview ? 'Ваш отзыв' : 'Оставить отзыв'}</h3>
              <Textarea
                label="Текст отзыва"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                rows={5}
                data-testid="book-details-review-textarea"
              />
              <Button onClick={handleSubmitReview} data-testid="book-details-review-submit-button">
                {myReview ? 'Обновить отзыв' : 'Оставить отзыв'}
              </Button>
            </div>

            <div className="message-section">
              <h3>Задать вопрос читателю</h3>
              <Textarea
                label="Ваш вопрос"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                rows={3}
                data-testid="book-details-message-textarea"
              />
              <div className="message-buttons">
                <Button
                  onClick={() => handleSendMessage(true)}
                  disabled={sendingMessage || !messageText.trim()}
                  loading={sendingMessage}
                  data-testid="book-details-message-censored-button"
                >
                  Отправить (цензурно)
                </Button>
                <Button
                  onClick={() => handleSendMessage(false)}
                  disabled={sendingMessage || !messageText.trim()}
                  loading={sendingMessage}
                  variant="secondary"
                  data-testid="book-details-message-uncensored-button"
                >
                  Отправить (нецензурно)
                </Button>
              </div>
              {messageResponse && (
                <Alert type="info">
                  <strong>Ответ:</strong> {messageResponse}
                </Alert>
              )}
            </div>
          </div>
        )}

        <div className="reviews-section">
          <h2>Отзывы ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p className="no-reviews">Отзывов пока нет</p>
          ) : (
            <div className="reviews-list">
              {reviews.map((review) => (
                <div key={review.id} className="review-item">
                  <div className="review-header">
                    <strong>{review.user.nickname}</strong>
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
    </div>
  );
};

