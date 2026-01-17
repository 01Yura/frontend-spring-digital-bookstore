// Enums
export enum Genre {
  FICTION = "FICTION",
  NON_FICTION = "NON_FICTION",
  MYSTERY = "MYSTERY",
  THRILLER = "THRILLER",
  ROMANCE = "ROMANCE",
  SCIENCE_FICTION = "SCIENCE_FICTION",
  FANTASY = "FANTASY",
  HORROR = "HORROR",
  HISTORICAL = "HISTORICAL",
  BIOGRAPHY = "BIOGRAPHY",
  AUTOBIOGRAPHY = "AUTOBIOGRAPHY",
  MEMOIR = "MEMOIR",
  PHILOSOPHY = "PHILOSOPHY",
  PSYCHOLOGY = "PSYCHOLOGY",
  SELF_HELP = "SELF_HELP",
  BUSINESS = "BUSINESS",
  TECHNOLOGY = "TECHNOLOGY",
  SCIENCE = "SCIENCE",
  EDUCATION = "EDUCATION",
  COOKING = "COOKING",
  TRAVEL = "TRAVEL",
  POETRY = "POETRY",
  DRAMA = "DRAMA",
  COMEDY = "COMEDY",
  ADVENTURE = "ADVENTURE",
  WESTERN = "WESTERN",
  YOUNG_ADULT = "YOUNG_ADULT",
  CHILDREN = "CHILDREN",
  PORNO = "PORNO",
  FOR_NERDS = "FOR_NERDS",
  FOR_PEOPLE_WITHOUT_PERSONAL_LIFE = "FOR_PEOPLE_WITHOUT_PERSONAL_LIFE",
}

export enum Role {
  USER = "USER",
  ADMIN = "ADMIN",
}

// Request DTOs
export interface RegisterRequest {
  nickname: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface CreateBookRequest {
  title: string;
  authorName: string;
  description?: string;
  publishedYear?: number;
  genre?: Genre;
  price?: number;
  discountPercent?: number;
}

export interface UpdateBookRequest {
  title?: string;
  authorName?: string;
  description?: string;
  publishedYear?: number;
  genre?: Genre;
  price?: number;
  discountPercent?: number;
}

export interface PutBookRequest {
  title: string;
  authorName: string;
  description: string;
  publishedYear: number;
  genre: Genre;
  price: number;
  discountPercent: number;
}

export interface CreateReviewRequest {
  text: string;
}

export interface UpdateReviewRequest {
  text: string;
}

export interface CreateRatingRequest {
  value: number;
}

export interface UpdateRatingRequest {
  value: number;
}

export interface MessageRequest {
  message: string;
}

export interface SupportRequest {
  message: string;
  telegram?: string;
}

export interface SupportFileRequest {
  file: File;
  message?: string;
}

export interface SupportResponse {
  message: string;
  contentType: "text" | "photo" | "video" | "document";
}

// Response DTOs
export interface AuthorResponse {
  id: number;
  fullName: string;
}

export interface UserInfoResponse {
  id: number;
  nickname: string;
  email: string;
}

export interface CurrentUserResponse {
  id: number;
  nickname: string;
  email: string;
  role: Role;
}

export interface BookResponse {
  id: number;
  title: string;
  author: AuthorResponse;
  description?: string;
  publishedYear?: number;
  genre?: Genre;
  ratingAvg: number;
  ratingCount: number;
  hasFile: boolean;
  imagePath?: string;
  price: number;
  discountPercent: number;
  finalPrice: number;
  createdAt: string;
  updatedAt?: string;
  reviews?: ReviewResponse[];
}

export interface ReviewResponse {
  id: number;
  bookId: number;
  user: UserInfoResponse;
  text: string;
  createdAt: string;
  updatedAt?: string;
}

export interface RatingResponse {
  id: number;
  bookId: number;
  userId: number;
  value: number;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminUserResponse {
  id: number;
  nickname: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
}

export interface RegisterResponse {
  userId: number;
  email: string;
  role: Role;
  message: string;
}

export interface MessageResponse {
  message: string;
}

// Payment DTOs
export interface CheckoutResponse {
  checkoutUrl?: string;
  message?: string;
}

export interface ErrorResponse {
  status: number;
  error: string;
  message: string;
  fieldErrors?: Record<string, string>;
  timestamp: string;
  path: string;
}

// Pagination
export interface Page<T> {
  content: T[];
  pageable: {
    pageNumber: number;
    pageSize: number;
    sort: {
      sorted: boolean;
      unsorted: boolean;
      empty: boolean;
    };
  };
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
  empty: boolean;
}

// Health check
export interface HealthResponse {
  status: string;
  uptime: number;
  timestamp: string;
}

export interface KubernetesInfoResponse {
  pod: string;
  node: string;
  os: string;
}

// Analytics DTOs
export interface SystemAnalyticsResponse {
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

export interface SystemAnalyticsHistoryItem {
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

export interface SystemAnalyticsHistoryResponse {
  history: SystemAnalyticsHistoryItem[];
}

export interface BookAnalyticsResponse {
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

export interface BookAnalyticsHistoryItem {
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
}

export interface BookAnalyticsHistoryResponse {
  bookId: number;
  bookTitle: string;
  history: BookAnalyticsHistoryItem[];
}

export interface PopularBook {
  bookId: number;
  bookTitle: string;
  bookGenre: string | null;
  viewCount: number;
  downloadCount: number;
  purchaseCount: number;
  totalRevenue: number;
  rank: number;
}

export interface PopularBooksResponse {
  books: PopularBook[];
  total: number;
  sortBy: string;
}
