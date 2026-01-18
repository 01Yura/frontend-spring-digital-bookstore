import React, { useState, useEffect } from "react";
import { analyticsApi } from "../../api/analytics";
import { SystemAnalyticsResponse } from "../../types/api";
import {
  formatCurrency,
  formatNumber,
  formatDateTime,
  formatRating,
} from "../../utils/formatters";
import { Alert } from "../Alert";
import { Button } from "../Button";
import "./Analytics.css";

export const AnalyticsOverview: React.FC = () => {
  const [data, setData] = useState<SystemAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | React.ReactNode | null>(null);
  const [lastAttempt, setLastAttempt] = useState<Date>(new Date());

  const fetchOverview = async () => {
    try {
      setLoading(true);
      setError(null);
      setLastAttempt(new Date());
      const response = await analyticsApi.getOverview();
      setData(response);
    } catch (err: any) {
      if (err.response?.status === 404) {
        setError(
          <>
            Статистика еще не собрана. Данные появятся после первой агрегации
            (через 1 минуту после первого события).
            {"\n"}
            Или просто не запущена Kafka и микросервис аналитики (что вероятнее
            всего, если вы сейчас на it-app.online)
            {"\n"}
            Сервак it-app.online дохлый, не тянет ни Кафку, ни Promrtheus с Graphana, ни тем более ELK стек, но вы можете легко
            развернуть полостью рабочее приложение{" "}
            <a
              href="https://it-yura.online/ru/local-app.html"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "#0066cc",
                textDecoration: "underline",
                cursor: "pointer",
              }}
            >
              локально
            </a>
            .
          </>
        );
      } else {
        setError(err.response?.data?.message || "Ошибка загрузки статистики");
      }
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();

    // Автообновление каждые 1 минуту
    const interval = setInterval(fetchOverview, 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="analytics-loading">Загрузка...</div>;
  }

  if (error) {
    return (
      <div className="analytics-error">
        <Alert type="error">
          <div style={{ whiteSpace: "pre-line" }}>{error}</div>
          <div
            style={{ marginTop: "0.5rem", fontSize: "0.9rem", color: "#666" }}
          >
            Последняя попытка: {formatDateTime(lastAttempt.toISOString())}
          </div>
        </Alert>
        <Button onClick={fetchOverview} style={{ marginTop: "1rem" }}>
          Обновить
        </Button>
      </div>
    );
  }

  if (!data) {
    return <div className="analytics-empty">Нет данных</div>;
  }

  return (
    <div className="analytics-overview">
      <div className="analytics-header">
        <h2>Общая статистика</h2>
        <div className="analytics-actions">
          <Button onClick={fetchOverview} variant="outline" size="small">
            Обновить
          </Button>
          <span className="analytics-last-update">
            Обновлено: {formatDateTime(data.aggregatedAt)}
          </span>
        </div>
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-title">Общая выручка</div>
          <div className="metric-value">
            {formatCurrency(data.totalRevenue)}
          </div>
          <div className="metric-subtitle">
            Сумма всех успешных покупок книг
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Книги</div>
          <div className="metric-value">{formatNumber(data.totalBooks)}</div>
          <div className="metric-subtitle">
            Количество уникальных просмотренных книг
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Пользователи</div>
          <div className="metric-value">{formatNumber(data.totalUsers)}</div>
          <div className="metric-subtitle">
            Количество пользователей с активностью (просмотры, скачивания,
            покупки)
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Просмотры</div>
          <div className="metric-value">{formatNumber(data.totalViews)}</div>
          <div className="metric-subtitle">
            Общее количество не уникальных просмотров книг
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Скачивания</div>
          <div className="metric-value">
            {formatNumber(data.totalDownloads)}
          </div>
          <div className="metric-subtitle">Количество скачиваний книг</div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Покупки</div>
          <div className="metric-value">
            {formatNumber(data.totalPurchases)}
          </div>
          <div className="metric-subtitle">
            Количество успешных покупок книг
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Отзывы</div>
          <div className="metric-value">{formatNumber(data.totalReviews)}</div>
          <div className="metric-subtitle">
            Общее количество отзывов на книги
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Рейтинги</div>
          <div className="metric-value">{formatNumber(data.totalRatings)}</div>
          <div className="metric-subtitle">
            Количество оценок книг (звёздочки)
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Средний рейтинг</div>
          <div className="metric-value">{formatRating(data.averageRating)}</div>
          <div className="metric-subtitle">
            Средняя оценка всех книг по 10-балльной шкале
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-title">Средняя длина отзыва</div>
          <div className="metric-value">
            {formatNumber(Math.round(data.averageReviewLength))} символов
          </div>
          <div className="metric-subtitle">
            Среднее количество символов в отзывах
          </div>
        </div>
      </div>

      {data.mostPopularBookTitle && (
        <div className="analytics-highlight">
          <h3>Самая популярная книга</h3>
          <p>
            <strong>{data.mostPopularBookTitle}</strong> (ID:{" "}
            {data.mostPopularBookId})
          </p>
        </div>
      )}

      {data.topGenre && (
        <div className="analytics-highlight">
          <h3>Топ жанр</h3>
          <p>
            <strong>{data.topGenre}</strong> - {data.topGenreBookCount} книг,{" "}
            {formatNumber(data.topGenreTotalViews || 0)} просмотров
          </p>
        </div>
      )}
    </div>
  );
};
