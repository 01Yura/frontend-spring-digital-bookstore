# Описание для реализации UI вкладки аналитики для админа

## Общая информация

**Назначение:** UI вкладка для администратора, где он может просматривать аналитику и статистику по событиям в системе Spring Digital Bookstore.

**Архитектура:**

- Основное приложение собирает события и отправляет их в Kafka
- Микросервис аналитики обрабатывает события и агрегирует статистику
- Агрегированная статистика сохраняется в БД основного приложения
- Админ панель получает данные через REST API из основного приложения

**Base URL основного приложения:** `http://localhost:8080` (или `http://localhost:8088` при запуске через Docker)  
**Base URL analytics-service:** `http://localhost:8090` (опционально, для прямого доступа к реальным данным)

**Авторизация:** Все эндпоинты требуют Bearer Token с ролью ADMIN

**Примечание:** В проекте используется `analyticsApi` из `src/api/analytics.ts`, который обернут вокруг `apiClient` (axios) из `src/api/client.ts`. `apiClient` автоматически добавляет токен из localStorage через interceptor и обрабатывает ошибки. В примерах кода ниже показаны реальные примеры использования `analyticsApi`, которые используются в проекте.

---

## Типы событий в системе

Система отслеживает следующие типы событий:

### 1. BOOK_VIEW - Просмотр книги

**Когда происходит:** При просмотре детальной страницы книги (`GET /api/v1/books/{bookId}`)

**Структура события:**

```typescript
interface BookViewEvent {
  eventId: string; // UUID события
  eventType: "BOOK_VIEW"; // Тип события
  timestamp: string; // ISO 8601 формат
  bookId: number;
  userId: number | null; // null если пользователь не авторизован
  bookTitle: string;
  bookGenre: string | null; // Например, "TECHNOLOGY"
}
```

### 2. BOOK_DOWNLOAD - Скачивание книги

**Когда происходит:** При успешном скачивании PDF файла (`GET /api/v1/books/{bookId}/download`)

**Структура события:**

```typescript
interface BookDownloadEvent {
  eventId: string;
  eventType: "BOOK_DOWNLOAD";
  timestamp: string;
  bookId: number;
  userId: number; // Всегда есть (требуется авторизация)
  bookTitle: string;
  bookPrice: number; // Цена книги в USD
  isFree: boolean; // true если книга бесплатная
}
```

### 3. BOOK_PURCHASE - Покупка книги

**Когда происходит:** После успешной оплаты через Stripe

**Структура события:**

```typescript
interface BookPurchaseEvent {
  eventId: string;
  eventType: "BOOK_PURCHASE";
  timestamp: string;
  bookId: number;
  userId: number;
  bookTitle: string;
  amountPaid: number; // Сумма оплаты в USD
  originalPrice: number; // Исходная цена
  discountPercent: number; // Процент скидки
  stripeSessionId: string; // ID сессии Stripe
}
```

### 4. BOOK_REVIEW - Создание/обновление отзыва

**Когда происходит:** При создании (`POST /api/v1/books/{bookId}/reviews`) или обновлении (`PUT /api/v1/books/{bookId}/reviews/my`) отзыва

**Структура события:**

```typescript
interface BookReviewEvent {
  eventId: string;
  eventType: "BOOK_REVIEW";
  timestamp: string;
  bookId: number;
  userId: number;
  reviewId: number;
  action: "CREATED" | "UPDATED";
  reviewLength: number; // Длина текста отзыва в символах
}
```

### 5. BOOK_RATING - Создание/обновление рейтинга

**Когда происходит:** При создании (`POST /api/v1/books/{bookId}/ratings`) или обновлении (`PUT /api/v1/books/{bookId}/ratings/my`) рейтинга

**Структура события:**

```typescript
interface BookRatingEvent {
  eventId: string;
  eventType: "BOOK_RATING";
  timestamp: string;
  bookId: number;
  userId: number;
  ratingId: number;
  ratingValue: number; // 1-10
  action: "CREATED" | "UPDATED";
}
```

---

## API Endpoints для админ панели

### Base URL: `http://localhost:8080/api/v1/admin/analytics`

Все эндпоинты требуют:

- **Авторизация:** Bearer Token (роль ADMIN)
- **Заголовок:** `Authorization: Bearer <accessToken>`

---

### 1. GET /api/v1/admin/analytics/overview

**Описание:** Получить последнюю общую статистику системы

**Response (200 OK):**

```typescript
interface SystemAnalyticsResponse {
  totalBooks: number; // Общее количество книг
  totalUsers: number; // Общее количество пользователей
  totalViews: number; // Общее количество просмотров
  totalDownloads: number; // Общее количество скачиваний
  totalPurchases: number; // Общее количество покупок
  totalRevenue: number; // Общая выручка в USD
  totalReviews: number; // Общее количество отзывов
  totalRatings: number; // Общее количество рейтингов
  averageRating: number; // Средний рейтинг по всем книгам (0.00-10.00)
  averageReviewLength: number; // Средняя длина отзыва в символах
  mostPopularBookId: number | null;
  mostPopularBookTitle: string | null;
  topGenre: string | null; // Например, "TECHNOLOGY"
  topGenreBookCount: number | null;
  topGenreTotalViews: number | null;
  aggregatedAt: string; // ISO 8601 - время последней агрегации
}
```

**Пример ответа:**

```json
{
  "totalBooks": 150,
  "totalUsers": 1250,
  "totalViews": 45000,
  "totalDownloads": 12000,
  "totalPurchases": 8500,
  "totalRevenue": 76500.5,
  "totalReviews": 1200,
  "totalRatings": 3500,
  "averageRating": 7.8,
  "averageReviewLength": 245.5,
  "mostPopularBookId": 1,
  "mostPopularBookTitle": "Spring Boot Guide",
  "topGenre": "TECHNOLOGY",
  "topGenreBookCount": 45,
  "topGenreTotalViews": 18000,
  "aggregatedAt": "2025-12-17T13:20:00"
}
```

**Ошибки:**

- `401` - Не авторизован
- `403` - Недостаточно прав (требуется роль ADMIN)
- `404` - Статистика не найдена (если еще не было агрегации)

---

### 2. GET /api/v1/admin/analytics/overview/history

**Описание:** Получить историю общей статистики за период

**Query Parameters:**
| Параметр | Тип | Обязательный | Описание |
| --------- | ------ | ------------ | ------------------------- |
| startDate | string | Нет | Начальная дата (ISO 8601) |
| endDate | string | Нет | Конечная дата (ISO 8601) |

**По умолчанию:** Если параметры не указаны, возвращается история за последние 7 дней

**Response (200 OK):**

```typescript
interface SystemAnalyticsHistoryResponse {
  history: Array<{
    totalBooks: number;
    totalUsers: number;
    totalViews: number;
    totalDownloads: number;
    totalPurchases: number;
    totalRevenue: number;
    totalReviews: number;
    totalRatings: number;
    averageRating: number;
    averageReviewLength: number;
    mostPopularBookId: number | null;
    mostPopularBookTitle: string | null;
    topGenre: string | null;
    topGenreBookCount: number | null;
    topGenreTotalViews: number | null;
    aggregatedAt: string; // ISO 8601
  }>;
}
```

**Пример запроса:**

```
GET /api/v1/admin/analytics/overview/history?startDate=2025-12-10T00:00:00&endDate=2025-12-17T23:59:59
```

**Пример ответа:**

```json
{
  "history": [
    {
      "totalBooks": 150,
      "totalUsers": 1245,
      "totalViews": 44800,
      "totalDownloads": 11950,
      "totalPurchases": 8450,
      "totalRevenue": 76200.0,
      "totalReviews": 1195,
      "totalRatings": 3480,
      "averageRating": 7.75,
      "averageReviewLength": 243.2,
      "mostPopularBookId": 1,
      "mostPopularBookTitle": "Spring Boot Guide",
      "topGenre": "TECHNOLOGY",
      "topGenreBookCount": 45,
      "topGenreTotalViews": 17950,
      "aggregatedAt": "2025-12-17T13:15:00"
    },
    {
      "totalBooks": 150,
      "totalUsers": 1250,
      "totalViews": 45000,
      "totalDownloads": 12000,
      "totalPurchases": 8500,
      "totalRevenue": 76500.5,
      "totalReviews": 1200,
      "totalRatings": 3500,
      "averageRating": 7.8,
      "averageReviewLength": 245.5,
      "mostPopularBookId": 1,
      "mostPopularBookTitle": "Spring Boot Guide",
      "topGenre": "TECHNOLOGY",
      "topGenreBookCount": 45,
      "topGenreTotalViews": 18000,
      "aggregatedAt": "2025-12-17T13:20:00"
    }
  ]
}
```

**Ошибки:**

- `401` - Не авторизован
- `403` - Недостаточно прав
- `404` - История не найдена за указанный период

---

### 3. GET /api/v1/admin/analytics/books/{bookId}

**Описание:** Получить последнюю статистику по конкретной книге

**Path Parameters:**

- `bookId` (number, required) - ID книги

**Response (200 OK):**

```typescript
interface BookAnalyticsResponse {
  bookId: number;
  bookTitle: string;
  bookGenre: string | null;
  viewCount: number; // Количество просмотров
  downloadCount: number; // Количество скачиваний
  purchaseCount: number; // Количество покупок
  reviewCount: number; // Количество отзывов
  ratingCount: number; // Количество рейтингов
  averageRating: number; // Средний рейтинг (0.00-10.00)
  totalRevenue: number; // Общая выручка от книги в USD
  uniqueViewers: number; // Количество уникальных просмотревших
  uniqueDownloaders: number; // Количество уникальных скачавших
  uniquePurchasers: number; // Количество уникальных купивших
  aggregatedAt: string; // ISO 8601 - время последней агрегации
  createdAt: string; // ISO 8601 - время создания записи
}
```

**Пример ответа:**

```json
{
  "bookId": 1,
  "bookTitle": "Spring Boot Guide",
  "bookGenre": "TECHNOLOGY",
  "viewCount": 1250,
  "downloadCount": 340,
  "purchaseCount": 280,
  "reviewCount": 45,
  "ratingCount": 120,
  "averageRating": 8.5,
  "totalRevenue": 2519.2,
  "uniqueViewers": 850,
  "uniqueDownloaders": 340,
  "uniquePurchasers": 280,
  "aggregatedAt": "2025-12-17T13:20:00",
  "createdAt": "2025-12-17T13:20:00"
}
```

**Ошибки:**

- `401` - Не авторизован
- `403` - Недостаточно прав
- `404` - Статистика не найдена для этой книги

---

### 4. GET /api/v1/admin/analytics/books/{bookId}/history

**Описание:** Получить историю статистики по книге за период

**Path Parameters:**

- `bookId` (number, required) - ID книги

**Query Parameters:**
| Параметр | Тип | Обязательный | Описание |
| --------- | ------ | ------------ | ------------------------- |
| startDate | string | Нет | Начальная дата (ISO 8601) |
| endDate | string | Нет | Конечная дата (ISO 8601) |

**По умолчанию:** Если параметры не указаны, возвращается история за последние 7 дней

**Response (200 OK):**

```typescript
interface BookAnalyticsHistoryResponse {
  bookId: number;
  bookTitle: string;
  history: Array<{
    viewCount: number;
    downloadCount: number;
    purchaseCount: number;
    reviewCount: number;
    ratingCount: number;
    averageRating: number;
    totalRevenue: number;
    uniqueViewers: number;
    uniqueDownloaders: number;
    uniquePurchasers: number;
    aggregatedAt: string; // ISO 8601
  }>;
}
```

**Пример ответа:**

```json
{
  "bookId": 1,
  "bookTitle": "Spring Boot Guide",
  "history": [
    {
      "viewCount": 1200,
      "downloadCount": 330,
      "purchaseCount": 275,
      "reviewCount": 44,
      "ratingCount": 118,
      "averageRating": 8.45,
      "totalRevenue": 2475.0,
      "uniqueViewers": 840,
      "uniqueDownloaders": 330,
      "uniquePurchasers": 275,
      "aggregatedAt": "2025-12-17T13:15:00"
    },
    {
      "viewCount": 1250,
      "downloadCount": 340,
      "purchaseCount": 280,
      "reviewCount": 45,
      "ratingCount": 120,
      "averageRating": 8.5,
      "totalRevenue": 2519.2,
      "uniqueViewers": 850,
      "uniqueDownloaders": 340,
      "uniquePurchasers": 280,
      "aggregatedAt": "2025-12-17T13:20:00"
    }
  ]
}
```

**Ошибки:**

- `401` - Не авторизован
- `403` - Недостаточно прав
- `404` - История не найдена для этой книги

---

### 5. GET /api/v1/admin/analytics/popular

**Описание:** Получить список популярных книг (на основе последней статистики)

**Query Parameters:**
| Параметр | Тип | Обязательный | По умолчанию | Описание |
| -------- | ------ | ------------ | ------------ | -------------------------------------------------------- |
| limit | number | Нет | 10 | Количество книг для возврата |
| sortBy | string | Нет | "views" | Сортировка: "views", "downloads", "purchases", "revenue" |

**Response (200 OK):**

```typescript
interface PopularBooksResponse {
  books: Array<{
    bookId: number;
    bookTitle: string;
    bookGenre: string | null;
    viewCount: number;
    downloadCount: number;
    purchaseCount: number;
    totalRevenue: number;
    rank: number; // Позиция в рейтинге (1, 2, 3, ...)
  }>;
  total: number; // Общее количество книг в списке
  sortBy: string; // Параметр сортировки
}
```

**Пример запроса:**

```
GET /api/v1/admin/analytics/popular?limit=20&sortBy=revenue
```

**Пример ответа:**

```json
{
  "books": [
    {
      "bookId": 1,
      "bookTitle": "Spring Boot Guide",
      "bookGenre": "TECHNOLOGY",
      "viewCount": 1250,
      "downloadCount": 340,
      "purchaseCount": 280,
      "totalRevenue": 2519.2,
      "rank": 1
    },
    {
      "bookId": 5,
      "bookTitle": "Java Advanced",
      "bookGenre": "TECHNOLOGY",
      "viewCount": 980,
      "downloadCount": 250,
      "purchaseCount": 200,
      "totalRevenue": 1799.0,
      "rank": 2
    }
  ],
  "total": 2,
  "sortBy": "revenue"
}
```

**Ошибки:**

- `401` - Не авторизован
- `403` - Недостаточно прав
- `400` - Неверный параметр sortBy (должен быть: "views", "downloads", "purchases", "revenue")

---

## Опциональные API (прямой доступ к analytics-service)

Если нужно получить данные напрямую из микросервиса аналитики (без агрегации), можно использовать следующие эндпоинты:

**Base URL:** `http://localhost:8090/api/analytics`

**Важно:**

- Эти эндпоинты не требуют авторизации, но возвращают данные в реальном времени из оперативной памяти микросервиса
- **Внимание:** Использование этих эндпоинтов напрямую может быть небезопасно в production окружении. Рекомендуется использовать их только для отладки или в защищенной внутренней сети
- Для production рекомендуется использовать только эндпоинты основного приложения (`/api/v1/admin/analytics/*`), которые требуют авторизации

### GET /api/analytics/overview

**Описание:** Получить общую статистику системы (реальное время)

**Response (200 OK):**

```typescript
interface SystemOverviewResponse {
  totalBooks: number;
  totalUsers: number;
  totalViews: number;
  totalDownloads: number;
  totalPurchases: number;
  totalRevenue: number;
  totalReviews: number;
  totalRatings: number;
  averageRating: number;
  averageReviewLength: number;
  mostPopularBook: {
    bookId: number;
    bookTitle: string;
    viewCount: number;
  } | null;
  topGenre: {
    genre: string;
    bookCount: number;
    totalViews: number;
  } | null;
}
```

### GET /api/analytics/books/{bookId}/stats

**Описание:** Получить статистику по книге (реальное время)

**Response (200 OK):**

```typescript
interface BookStatisticsResponse {
  bookId: number;
  bookTitle: string;
  bookGenre: string | null;
  viewCount: number;
  downloadCount: number;
  purchaseCount: number;
  reviewCount: number;
  ratingCount: number;
  averageRating: number;
  totalRevenue: number;
  uniqueViewers: number;
  uniqueDownloaders: number;
  uniquePurchasers: number;
  firstViewAt: string | null; // ISO 8601
  lastViewAt: string | null; // ISO 8601
  lastPurchaseAt: string | null; // ISO 8601
}
```

### GET /api/analytics/books/popular

**Описание:** Получить популярные книги (реальное время)

**Query Parameters:**

- `limit` (number, default: 10)
- `sortBy` (string, default: "views") - "views", "downloads", "purchases", "revenue"

**Response (200 OK):**

```typescript
interface PopularBooksResponse {
  books: Array<{
    bookId: number;
    bookTitle: string;
    viewCount: number;
    downloadCount: number;
    purchaseCount: number;
    totalRevenue: number;
    rank: number;
  }>;
  total: number;
}
```

### GET /api/analytics/users/{userId}/activity

**Описание:** Получить активность пользователя (реальное время)

**Response (200 OK):**

```typescript
interface UserActivityResponse {
  userId: number;
  booksViewed: number;
  booksDownloaded: number;
  booksPurchased: number;
  reviewsCreated: number;
  ratingsCreated: number;
  totalSpent: number; // Общая сумма покупок в USD
  viewedBooks: number[]; // Массив ID просмотренных книг
  downloadedBooks: number[]; // Массив ID скачанных книг
  purchasedBooks: number[]; // Массив ID купленных книг
  firstActivityAt: string | null; // ISO 8601
  lastActivityAt: string | null; // ISO 8601
}
```

### GET /api/analytics/health

**Описание:** Проверка состояния сервиса аналитики

**Response (200 OK):**

```typescript
interface HealthResponse {
  status: "UP" | "DOWN";
  eventsProcessed: number; // Количество обработанных событий
  booksTracked: number; // Количество отслеживаемых книг
  usersTracked: number; // Количество отслеживаемых пользователей
  uptime: number; // Время работы в миллисекундах
}
```

---

## Рекомендации по реализации UI

### 1. Структура вкладки аналитики

Рекомендуется создать следующие разделы:

#### 1.1. Общая статистика (Dashboard)

- **Компонент:** `AnalyticsOverview`
- **API:** `GET /api/v1/admin/analytics/overview`
- **Отображать:**
  - Карточки с ключевыми метриками:
    - Общее количество книг
    - Общее количество пользователей
    - Общее количество просмотров
    - Общее количество скачиваний
    - Общее количество покупок
    - Общая выручка (с форматированием валюты)
    - Общее количество отзывов
    - Общее количество рейтингов
    - Средний рейтинг
    - Средняя длина отзыва
  - График изменения метрик за период (используя `/overview/history`)
  - Информация о самой популярной книге
  - Информация о топ жанре

#### 1.2. Статистика по книгам

- **Компонент:** `BookAnalytics`
- **API:** `GET /api/v1/admin/analytics/books/{bookId}`
- **Отображать:**
  - Детальная статистика по выбранной книге
  - График изменения метрик за период (используя `/books/{bookId}/history`)
  - Таблица с метриками:
    - Просмотры (viewCount)
    - Скачивания (downloadCount)
    - Покупки (purchaseCount)
    - Отзывы (reviewCount)
    - Рейтинги (ratingCount)
    - Средний рейтинг (averageRating)
    - Выручка (totalRevenue)
    - Уникальные пользователи (uniqueViewers, uniqueDownloaders, uniquePurchasers)

#### 1.3. Популярные книги

- **Компонент:** `PopularBooks`
- **API:** `GET /api/v1/admin/analytics/popular`
- **Отображать:**
  - Таблица/список популярных книг
  - Возможность сортировки по:
    - Просмотрам (views)
    - Скачиваниям (downloads)
    - Покупкам (purchases)
    - Выручке (revenue)
  - Возможность изменить количество отображаемых книг (limit)
  - Рейтинг (rank) для каждой книги

#### 1.4. История статистики

- **Компонент:** `AnalyticsHistory`
- **API:** `GET /api/v1/admin/analytics/overview/history` и `/books/{bookId}/history`
- **Отображать:**
  - Графики изменения метрик за период
  - Выбор периода (startDate, endDate)
  - Возможность экспорта данных

### 2. Компоненты UI

#### 2.1. Компонент карточки метрики

```typescript
interface MetricCardProps {
  title: string;
  value: number | string;
  icon?: React.ReactNode;
  trend?: {
    value: number; // Процент изменения
    isPositive: boolean;
  };
  format?: (value: number) => string; // Функция форматирования
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  icon,
  trend,
  format,
}) => {
  // Отображение карточки с метрикой
};
```

**Примеры использования:**

- `MetricCard title="Общая выручка" value={76500.5} format={(v) => `$${v.toFixed(2)}`}`
- `MetricCard title="Просмотры" value={45000} trend={{value: 5.2, isPositive: true}}`

#### 2.2. Компонент графика

Рекомендуется использовать библиотеку для графиков:

- **Chart.js** с `react-chartjs-2`
- **Recharts**
- **Victory**

**Типы графиков:**

- Линейный график для истории метрик
- Столбчатая диаграмма для сравнения книг
- Круговая диаграмма для распределения по жанрам

#### 2.3. Компонент таблицы статистики

```typescript
interface AnalyticsTableProps {
  data: BookAnalyticsResponse[];
  columns: Array<{
    key: string;
    label: string;
    format?: (value: any) => string;
  }>;
  sortable?: boolean;
  onRowClick?: (bookId: number) => void;
}
```

#### 2.4. Компонент фильтров периода

```typescript
interface DateRangePickerProps {
  startDate: Date | null;
  endDate: Date | null;
  onChange: (start: Date | null, end: Date | null) => void;
  presets?: Array<{
    label: string;
    start: Date;
    end: Date;
  }>; // Например: "Последние 7 дней", "Последний месяц"
}
```

### 3. Форматирование данных

#### 3.1. Форматирование валюты

```typescript
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
};

// Пример: formatCurrency(2519.2) => "$2,519.20"
```

#### 3.2. Форматирование чисел

```typescript
const formatNumber = (value: number): string => {
  return new Intl.NumberFormat("en-US").format(value);
};

// Пример: formatNumber(1250) => "1,250"
```

#### 3.3. Форматирование даты

```typescript
const formatDateTime = (dateString: string): string => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("ru-RU", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

// Пример: formatDateTime("2025-12-17T13:20:00") => "17.12.2025, 13:20"
```

#### 3.4. Форматирование рейтинга

```typescript
const formatRating = (value: number): string => {
  return value.toFixed(2);
};

// Пример: formatRating(8.5) => "8.50"
```

### 4. Обработка ошибок

#### 4.1. Обработка 404 (Статистика не найдена)

```typescript
if (response.status === 404) {
  // Показать сообщение: "Статистика еще не собрана. Данные появятся после первой агрегации (каждые 5 минут)."
  // Можно показать placeholder или предложить обновить страницу позже
}
```

#### 4.2. Обработка 401/403

```typescript
if (response.status === 401 || response.status === 403) {
  // Перенаправить на страницу входа или показать сообщение о недостатке прав
}
```

#### 4.3. Обработка пустых данных

```typescript
if (!data || data.history.length === 0) {
  // Показать сообщение: "Нет данных за выбранный период"
  // Предложить выбрать другой период
}
```

### 5. Автообновление данных

Рекомендуется реализовать автоматическое обновление данных:

```typescript
// Обновление каждые 5 минут (интервал агрегации)
useEffect(() => {
  const interval = setInterval(() => {
    fetchAnalyticsData();
  }, 5 * 60 * 1000); // 5 минут

  return () => clearInterval(interval);
}, []);
```

### 6. Примеры использования API

**Примечание:** В примерах ниже используется `fetch` для наглядности. В реальном проекте рекомендуется использовать `apiClient` из `src/api/client.ts`, который автоматически добавляет токен авторизации и обрабатывает ошибки.

**Пример использования apiClient:**

```typescript
import { apiClient } from "../api/client";
import { SystemAnalyticsResponse } from "../types/api";

const fetchOverview = async (): Promise<SystemAnalyticsResponse> => {
  const response = await apiClient.get<SystemAnalyticsResponse>(
    "/admin/analytics/overview"
  );
  return response.data;
};
```

#### 6.1. Получение общей статистики (с использованием fetch)

```typescript
import { analyticsApi } from "../api/analytics";
import { SystemAnalyticsResponse } from "../types/api";

const fetchOverview = async (): Promise<SystemAnalyticsResponse> => {
  try {
    return await analyticsApi.getOverview();
  } catch (error: any) {
    if (error.response?.status === 404) {
      throw new Error("Статистика еще не собрана");
    }
    throw error;
  }
};
```

#### 6.2. Получение истории статистики

```typescript
import { analyticsApi } from "../api/analytics";
import { SystemAnalyticsHistoryResponse } from "../types/api";

const fetchOverviewHistory = async (
  startDate?: string,
  endDate?: string
): Promise<SystemAnalyticsHistoryResponse> => {
  return await analyticsApi.getOverviewHistory(startDate, endDate);
};
```

#### 6.3. Получение статистики по книге

```typescript
import { analyticsApi } from "../api/analytics";
import { BookAnalyticsResponse } from "../types/api";

const fetchBookAnalytics = async (
  bookId: number
): Promise<BookAnalyticsResponse> => {
  try {
    return await analyticsApi.getBookAnalytics(bookId);
  } catch (error: any) {
    if (error.response?.status === 404) {
      throw new Error(`Статистика не найдена для книги с ID ${bookId}`);
    }
    throw error;
  }
};
```

#### 6.4. Получение популярных книг

```typescript
import { analyticsApi } from "../api/analytics";
import { PopularBooksResponse } from "../types/api";

const fetchPopularBooks = async (
  limit: number = 10,
  sortBy: "views" | "downloads" | "purchases" | "revenue" = "views"
): Promise<PopularBooksResponse> => {
  return await analyticsApi.getPopularBooks(limit, sortBy);
};
```

#### 6.5. Получение истории статистики по книге

```typescript
import { analyticsApi } from "../api/analytics";
import { BookAnalyticsHistoryResponse } from "../types/api";

const fetchBookAnalyticsHistory = async (
  bookId: number,
  startDate?: string,
  endDate?: string
): Promise<BookAnalyticsHistoryResponse> => {
  return await analyticsApi.getBookAnalyticsHistory(bookId, startDate, endDate);
};
```

### 7. Типы TypeScript

```typescript
// Типы для ответов API
interface SystemAnalyticsResponse {
  totalBooks: number;
  totalUsers: number;
  totalViews: number;
  totalDownloads: number;
  totalPurchases: number;
  totalRevenue: number;
  totalReviews: number;
  totalRatings: number;
  averageRating: number;
  averageReviewLength: number;
  mostPopularBookId: number | null;
  mostPopularBookTitle: string | null;
  topGenre: string | null;
  topGenreBookCount: number | null;
  topGenreTotalViews: number | null;
  aggregatedAt: string;
}

interface BookAnalyticsResponse {
  bookId: number;
  bookTitle: string;
  bookGenre: string | null;
  viewCount: number;
  downloadCount: number;
  purchaseCount: number;
  reviewCount: number;
  ratingCount: number;
  averageRating: number;
  totalRevenue: number;
  uniqueViewers: number;
  uniqueDownloaders: number;
  uniquePurchasers: number;
  aggregatedAt: string;
  createdAt: string;
}

interface BookAnalyticsHistoryResponse {
  bookId: number;
  bookTitle: string;
  history: Array<{
    viewCount: number;
    downloadCount: number;
    purchaseCount: number;
    reviewCount: number;
    ratingCount: number;
    averageRating: number;
    totalRevenue: number;
    uniqueViewers: number;
    uniqueDownloaders: number;
    uniquePurchasers: number;
    aggregatedAt: string;
  }>;
}

interface SystemAnalyticsHistoryResponse {
  history: Array<{
    totalBooks: number;
    totalUsers: number;
    totalViews: number;
    totalDownloads: number;
    totalPurchases: number;
    totalRevenue: number;
    totalReviews: number;
    totalRatings: number;
    averageRating: number;
    averageReviewLength: number;
    mostPopularBookId: number | null;
    mostPopularBookTitle: string | null;
    topGenre: string | null;
    topGenreBookCount: number | null;
    topGenreTotalViews: number | null;
    aggregatedAt: string;
  }>;
}

interface PopularBooksResponse {
  books: Array<{
    bookId: number;
    bookTitle: string;
    bookGenre: string | null;
    viewCount: number;
    downloadCount: number;
    purchaseCount: number;
    totalRevenue: number;
    rank: number;
  }>;
  total: number;
  sortBy: string;
}
```

### 8. Важные замечания

#### 8.1. Частота агрегации

- Статистика агрегируется каждые **5 минут** в микросервисе аналитики
- Данные сохраняются в БД основного приложения
- Админ API возвращает данные из БД (не в реальном времени)

#### 8.2. Первая загрузка данных

- Если статистика еще не собрана, API вернет `404`
- Рекомендуется показать сообщение: "Статистика собирается. Данные появятся после первой агрегации (через 5 минут после первого события)."
- Также рекомендуется добавить кнопку "Обновить" для ручной проверки появления данных
- Можно добавить автоматическую повторную попытку через некоторое время (например, каждую минуту)

#### 8.3. Обновление данных

- Рекомендуется реализовать кнопку "Обновить" для ручного обновления
- Можно реализовать автоматическое обновление каждые 5-10 минут (или чаще, например, каждую минуту, если нужны более актуальные данные)
- **Примечание:** Частота автообновления UI может отличаться от частоты агрегации на сервере. Сервер агрегирует данные каждые 5 минут, но UI может обновляться чаще для проверки новых данных

#### 8.4. Производительность

- История может содержать много записей
- Рекомендуется использовать пагинацию или ограничение периода для истории
- Для графиков можно агрегировать данные на клиенте (например, по дням/часам)

#### 8.5. Валидация дат

- Даты должны быть в формате ISO 8601: `YYYY-MM-DDTHH:mm:ss` или `YYYY-MM-DDTHH:mm:ssZ` (с timezone)
- Примеры:
  - `2025-12-17T00:00:00` (без timezone, используется локальное время сервера)
  - `2025-12-17T00:00:00Z` (UTC)
  - `2025-12-17T00:00:00+03:00` (с указанием timezone)
- Рекомендуется использовать библиотеку для работы с датами (например, `date-fns` или `dayjs`)
- При отправке дат на сервер рекомендуется использовать UTC или явно указывать timezone

---

## Пример структуры компонента

```typescript
import React, { useState, useEffect } from "react";
import {
  formatCurrency,
  formatNumber,
  formatDateTime,
} from "../utils/formatters";
import { analyticsApi } from "../api/analytics";
import { SystemAnalyticsResponse } from "../types/api";

const AnalyticsOverview: React.FC = () => {
  const [data, setData] = useState<SystemAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOverview();

    // Автообновление каждые 5 минут (или чаще, например, каждую минуту)
    const interval = setInterval(fetchOverview, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await analyticsApi.getOverview();
      setData(response);
    } catch (err: any) {
      if (err.response?.status === 404) {
        setError(
          "Статистика еще не собрана. Данные появятся после первой агрегации."
        );
      } else {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Произошла ошибка загрузки статистики"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Загрузка...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (!data) {
    return <div>Нет данных</div>;
  }

  return (
    <div className="analytics-overview">
      <h1>Общая статистика</h1>
      <p>Последнее обновление: {formatDateTime(data.aggregatedAt)}</p>

      <div className="metrics-grid">
        <MetricCard
          title="Общая выручка"
          value={formatCurrency(data.totalRevenue)}
          trend={{ value: 2.5, isPositive: true }}
        />
        <MetricCard title="Просмотры" value={formatNumber(data.totalViews)} />
        <MetricCard
          title="Скачивания"
          value={formatNumber(data.totalDownloads)}
        />
        <MetricCard title="Покупки" value={formatNumber(data.totalPurchases)} />
        <MetricCard
          title="Средний рейтинг"
          value={data.averageRating.toFixed(2)}
        />
        <MetricCard
          title="Пользователи"
          value={formatNumber(data.totalUsers)}
        />
      </div>

      {data.mostPopularBookTitle && (
        <div className="most-popular">
          <h2>Самая популярная книга</h2>
          <p>
            {data.mostPopularBookTitle} (ID: {data.mostPopularBookId})
          </p>
        </div>
      )}

      {data.topGenre && (
        <div className="top-genre">
          <h2>Топ жанр</h2>
          <p>
            {data.topGenre} ({data.topGenreBookCount} книг,{" "}
            {formatNumber(data.topGenreTotalViews)} просмотров)
          </p>
        </div>
      )}
    </div>
  );
};

export default AnalyticsOverview;
```

---

## Заключение

Этот документ содержит всю необходимую информацию для реализации UI вкладки аналитики для админа:

1. ✅ Описание всех типов событий
2. ✅ Полное описание API endpoints
3. ✅ Структуры данных (TypeScript интерфейсы)
4. ✅ Примеры использования API
5. ✅ Рекомендации по реализации UI компонентов
6. ✅ Форматирование данных
7. ✅ Обработка ошибок
8. ✅ Примеры кода

**Важно помнить:**

- Все эндпоинты требуют авторизации с ролью ADMIN
- Статистика агрегируется на сервере каждые 5 минут
- При первой загрузке может быть 404 (статистика еще не собрана)
- Рекомендуется реализовать автообновление данных (можно чаще, чем каждые 5 минут, для проверки новых данных)
- Использовать правильное форматирование для валюты, чисел и дат
- В проекте используется `analyticsApi` из `src/api/analytics.ts`, который обернут вокруг `apiClient`
- Токен авторизации автоматически добавляется через interceptor в `apiClient`, не нужно добавлять его вручную
- Все методы `analyticsApi` уже настроены и готовы к использованию
