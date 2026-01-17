// В режиме разработки используем относительный путь для работы с Vite proxy
// В production используем относительный путь для работы через nginx proxy
// Если нужен прямой доступ к API, установите VITE_API_URL
const isDevelopment = import.meta.env.DEV;
export const API_BASE_URL = isDevelopment
  ? "" // Относительный путь для Vite proxy
  : import.meta.env.VITE_API_URL || ""; // Относительный путь для nginx proxy в production
export const API_V1_URL = `${API_BASE_URL}/api/v1`;

export const GENRE_LABELS: Record<string, string> = {
  FICTION: "Художественная литература",
  NON_FICTION: "Нехудожественная литература",
  MYSTERY: "Детектив",
  THRILLER: "Триллер",
  ROMANCE: "Романтика",
  SCIENCE_FICTION: "Научная фантастика",
  FANTASY: "Фэнтези",
  HORROR: "Ужасы",
  HISTORICAL: "Историческая литература",
  BIOGRAPHY: "Биография",
  AUTOBIOGRAPHY: "Автобиография",
  MEMOIR: "Мемуары",
  PHILOSOPHY: "Философия",
  PSYCHOLOGY: "Психология",
  SELF_HELP: "Саморазвитие",
  BUSINESS: "Бизнес",
  TECHNOLOGY: "Технологии",
  SCIENCE: "Наука",
  EDUCATION: "Образование",
  COOKING: "Кулинария",
  TRAVEL: "Путешествия",
  POETRY: "Поэзия",
  DRAMA: "Драма",
  COMEDY: "Комедия",
  ADVENTURE: "Приключения",
  WESTERN: "Вестерн",
  YOUNG_ADULT: "Молодежная литература",
  CHILDREN: "Детская литература",
  PORNO: "Порно",
  FOR_NERDS: "Для задротов",
  FOR_PEOPLE_WITHOUT_PERSONAL_LIFE: "Для людей без личной жизни",
};

export const STORAGE_KEYS = {
  ACCESS_TOKEN: "accessToken",
  REFRESH_TOKEN: "refreshToken",
};
