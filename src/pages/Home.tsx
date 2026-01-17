import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { booksApi } from "../api/books";
import { BookResponse } from "../types/api";
import { GENRE_LABELS } from "../utils/constants";
import { Select } from "../components/Select";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import { Alert } from "../components/Alert";
import { BookImage } from "../components/BookImage";
import "./Home.css";

export const Home: React.FC = () => {
  const [books, setBooks] = useState<BookResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [size, setSize] = useState(10);
  const [sort, setSort] = useState("title,asc");
  const [genreFilter, setGenreFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchActive, setSearchActive] = useState(false);

  const sortOptions = [
    { value: "title,asc", label: "Название (А-Я)" },
    { value: "title,desc", label: "Название (Я-А)" },
    { value: "author.fullName,asc", label: "Автор (А-Я)" },
    { value: "author.fullName,desc", label: "Автор (Я-А)" },
    { value: "ratingAvg,desc", label: "Рейтинг (высокий)" },
    { value: "ratingAvg,asc", label: "Рейтинг (низкий)" },
    { value: "createdAt,desc", label: "Дата добавления (новые)" },
    { value: "createdAt,asc", label: "Дата добавления (старые)" },
    { value: "publishedYear,desc", label: "Год (новые)" },
    { value: "publishedYear,asc", label: "Год (старые)" },
  ];

  const genreOptions = [
    { value: "", label: "Все жанры" },
    ...Object.entries(GENRE_LABELS).map(([key, label]) => ({
      value: key,
      label,
    })),
  ];

  const loadBooks = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: any = { page, size, sort };
      // Отправляем genre только если он выбран (не пустая строка)
      if (genreFilter && genreFilter.trim() !== "") {
        params.genre = genreFilter;
      }
      const response = await booksApi.getBooks(params);
      setBooks(response.content);
      setTotalPages(response.totalPages);
    } catch (err) {
      setError("Ошибка загрузки книг");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, size, sort, genreFilter]);

  const handleSearch = React.useCallback(async () => {
    if (!searchQuery.trim()) {
      setSearchActive(false);
      setPage(0);
      // loadBooks вызовется автоматически через useEffect
      return;
    }

    setLoading(true);
    setError(null);
    setSearchActive(true);
    setPage(0);

    try {
      // Загружаем все книги для поиска (используем большой size)
      // Если бэкенд поддерживает поиск через параметр, можно добавить его здесь
      const params: any = { page: 0, size: 1000, sort };
      // Применяем фильтр по жанру и при поиске
      if (genreFilter && genreFilter.trim() !== "") {
        params.genre = genreFilter;
      }
      const response = await booksApi.getBooks(params);

      // Фильтруем на клиенте по всем загруженным книгам
      const filtered = response.content.filter(
        (book) =>
          book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          book.author.fullName.toLowerCase().includes(searchQuery.toLowerCase())
      );

      setBooks(filtered);
      setTotalPages(1); // При поиске показываем все результаты на одной странице
    } catch (err) {
      setError("Ошибка поиска книг");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, sort, genreFilter]);

  const handleClearSearch = React.useCallback(() => {
    setSearchQuery("");
    setSearchActive(false);
    setPage(0);
    // loadBooks вызовется автоматически через useEffect
  }, []);

  // Загружаем книги при изменении параметров (когда поиск не активен)
  useEffect(() => {
    if (!searchActive) {
      loadBooks();
    }
  }, [page, size, sort, genreFilter, searchActive, loadBooks]);

  // Автоматический поиск при вводе с debounce
  useEffect(() => {
    if (searchQuery.trim()) {
      const timer = setTimeout(() => {
        handleSearch();
      }, 500); // Задержка 500мс после последнего ввода

      return () => clearTimeout(timer);
    } else if (searchActive) {
      // Если поиск был активен, но запрос очищен, возвращаемся к обычному списку
      handleClearSearch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, searchActive]);

  const filteredBooks = books;

  return (
    <div className="home">
      <div className="home-header">
        <h1>Каталог книг</h1>
        <div className="filters">
          <div className="search-bar">
            <Input
              type="text"
              placeholder="Поиск по названию или автору..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="home-search-input"
            />
            {searchActive && (
              <Button onClick={handleClearSearch} variant="outline" data-testid="home-search-clear-button">
                Очистить
              </Button>
            )}
          </div>
          <div className="filter-controls">
            <Select
              label="Жанр"
              value={genreFilter}
              onChange={(e) => {
                setGenreFilter(e.target.value);
                setPage(0);
                setSearchActive(false); // Сбрасываем поиск при изменении жанра
                setSearchQuery(""); // Очищаем поисковый запрос
              }}
              options={genreOptions}
              data-testid="home-genre-filter"
            />
            <Select
              label="Сортировка"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(0);
              }}
              options={sortOptions}
              data-testid="home-sort-filter"
            />
            <Select
              label="На странице"
              value={size.toString()}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(0);
              }}
              options={[
                { value: "10", label: "10" },
                { value: "20", label: "20" },
                { value: "50", label: "50" },
              ]}
              data-testid="home-page-size-filter"
            />
          </div>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {loading ? (
        <div className="loading">Загрузка...</div>
      ) : filteredBooks.length === 0 ? (
        <div className="empty-state">Книги не найдены</div>
      ) : (
        <>
          <div className="books-grid">
            {filteredBooks.map((book) => (
              <Link
                key={book.id}
                to={`/books/${book.id}`}
                className="book-card"
              >
                <div className="book-image">
                  <BookImage bookId={book.id} alt={book.title} />
                </div>
                <div className="book-info">
                  <h3 className="book-title">{book.title}</h3>
                  <p className="book-author">{book.author.fullName}</p>
                  {book.genre && (
                    <span className="book-genre">
                      {GENRE_LABELS[book.genre] || book.genre}
                    </span>
                  )}
                  <div className="book-rating">
                    <span>⭐ {book.ratingAvg.toFixed(1)}</span>
                    <span className="rating-count">({book.ratingCount})</span>
                  </div>
                  <div className="book-price-card">
                    {book.price === 0 ? (
                      <span className="price-free">Бесплатно</span>
                    ) : (
                      <>
                        {book.discountPercent > 0 ? (
                          <>
                            <span className="price-original-small">${book.price.toFixed(2)}</span>
                            <span className="price-final-small">${book.finalPrice.toFixed(2)}</span>
                          </>
                        ) : (
                          <span className="price-final-small">${book.price.toFixed(2)}</span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {totalPages > 1 && !searchActive && (
            <div className="pagination">
              <Button
                onClick={() => setPage(0)}
                disabled={page === 0}
                variant="outline"
                data-testid="home-pagination-first-button"
              >
                Первая
              </Button>
              <Button
                onClick={() => setPage(page - 1)}
                disabled={page === 0}
                variant="outline"
                data-testid="home-pagination-prev-button"
              >
                Предыдущая
              </Button>
              <span className="pagination-info">
                Страница {page + 1} из {totalPages}
              </span>
              <Button
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages - 1}
                variant="outline"
                data-testid="home-pagination-next-button"
              >
                Следующая
              </Button>
              <Button
                onClick={() => setPage(totalPages - 1)}
                disabled={page >= totalPages - 1}
                variant="outline"
                data-testid="home-pagination-last-button"
              >
                Последняя
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
