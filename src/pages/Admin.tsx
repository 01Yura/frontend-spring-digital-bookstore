import React, { useState, useEffect, useCallback } from "react";
import { booksApi, adminBooksApi } from "../api/books";
import { adminUsersApi } from "../api/users";
import { BookResponse, AdminUserResponse, Genre } from "../types/api";
import { GENRE_LABELS } from "../utils/constants";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Textarea } from "../components/Textarea";
import { Select } from "../components/Select";
import { Alert } from "../components/Alert";
import { BookImage } from "../components/BookImage";
import { AnalyticsOverview } from "../components/analytics/AnalyticsOverview";
import { PopularBooks } from "../components/analytics/PopularBooks";
import { BookAnalytics } from "../components/analytics/BookAnalytics";
import { AxiosError } from "axios";
import { ErrorResponse } from "../types/api";
import "./Admin.css";

export const Admin: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"books" | "users" | "analytics">("books");
  const [books, setBooks] = useState<BookResponse[]>([]);
  const [users, setUsers] = useState<AdminUserResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showBookForm, setShowBookForm] = useState(false);
  const [editingBook, setEditingBook] = useState<BookResponse | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchActive, setSearchActive] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userSearchActive, setUserSearchActive] = useState(false);
  const [allUsers, setAllUsers] = useState<AdminUserResponse[]>([]);

  // Book form state
  const [bookTitle, setBookTitle] = useState("");
  const [bookAuthor, setBookAuthor] = useState("");
  const [bookDescription, setBookDescription] = useState("");
  const [bookYear, setBookYear] = useState<number | undefined>();
  const [bookGenre, setBookGenre] = useState<Genre | "">("");
  const [bookPrice, setBookPrice] = useState<number | undefined>();
  const [bookDiscountPercent, setBookDiscountPercent] = useState<number | undefined>();
  const [bookImage, setBookImage] = useState<File | null>(null);
  const [bookPdf, setBookPdf] = useState<File | null>(null);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Загружаем все книги с сортировкой по имени и большим размером страницы
      const params = { page: 0, size: 1000, sort: "title,asc" };
      const response = await booksApi.getBooks(params);
      setBooks(response.content);
    } catch (err) {
      setError("Ошибка загрузки книг");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) {
      setSearchActive(false);
      loadBooks();
      return;
    }

    setLoading(true);
    setError(null);
    setSearchActive(true);

    try {
      // Загружаем все книги для поиска (используем большой size)
      const params = { page: 0, size: 1000, sort: "title,asc" };
      const response = await booksApi.getBooks(params);

      // Фильтруем на клиенте по всем загруженным книгам
      const filtered = response.content.filter(
        (book) =>
          book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          book.author.fullName.toLowerCase().includes(searchQuery.toLowerCase())
      );

      setBooks(filtered);
    } catch (err) {
      setError("Ошибка поиска книг");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, loadBooks]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
    setSearchActive(false);
    loadBooks();
  }, [loadBooks]);

  const filterUsers = (usersList: AdminUserResponse[], query: string) => {
    if (!query.trim()) {
      setUsers(usersList);
      setUserSearchActive(false);
      return;
    }

    const filtered = usersList.filter(
      (user) =>
        user.nickname.toLowerCase().includes(query.toLowerCase()) ||
        user.email.toLowerCase().includes(query.toLowerCase())
    );

    setUsers(filtered);
    setUserSearchActive(true);
  };

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const usersList = await adminUsersApi.getUsers();
      setAllUsers(usersList);
      // Всегда показываем всех пользователей при загрузке
      // Фильтрация будет применяться отдельно через handleUserSearch
      setUsers(usersList);
    } catch (err) {
      setError("Ошибка загрузки пользователей");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleUserSearch = useCallback(() => {
    if (allUsers.length > 0) {
      filterUsers(allUsers, userSearchQuery);
    }
  }, [userSearchQuery, allUsers]);

  const handleClearUserSearch = useCallback(() => {
    setUserSearchQuery("");
    setUserSearchActive(false);
    setUsers(allUsers);
  }, [allUsers]);

  useEffect(() => {
    if (activeTab === "books") {
      if (!searchActive) {
        loadBooks();
      }
    } else {
      loadUsers();
    }
  }, [activeTab, searchActive, loadBooks, loadUsers]);

  // Автоматический поиск при вводе с debounce
  useEffect(() => {
    if (activeTab === "books" && searchQuery.trim()) {
      const timer = setTimeout(() => {
        handleSearch();
      }, 500); // Задержка 500мс после последнего ввода

      return () => clearTimeout(timer);
    } else if (activeTab === "books" && searchActive && !searchQuery.trim()) {
      // Если поиск был активен, но запрос очищен, возвращаемся к обычному списку
      handleClearSearch();
    }
  }, [searchQuery, activeTab, searchActive, handleSearch, handleClearSearch]);

  // Автоматический поиск пользователей при вводе с debounce
  useEffect(() => {
    if (activeTab === "users" && userSearchQuery.trim() && allUsers.length > 0) {
      const timer = setTimeout(() => {
        handleUserSearch();
      }, 500); // Задержка 500мс после последнего ввода

      return () => clearTimeout(timer);
    } else if (activeTab === "users" && userSearchActive && !userSearchQuery.trim()) {
      // Если поиск был активен, но запрос очищен, возвращаемся к обычному списку
      handleClearUserSearch();
    }
  }, [userSearchQuery, activeTab, userSearchActive, allUsers, handleUserSearch, handleClearUserSearch]);

  const resetBookForm = () => {
    setBookTitle("");
    setBookAuthor("");
    setBookDescription("");
    setBookYear(undefined);
    setBookGenre("");
    setBookPrice(undefined);
    setBookDiscountPercent(undefined);
    setBookImage(null);
    setBookPdf(null);
    setEditingBook(null);
    setShowBookForm(false);
  };


  const handleCreateBook = async () => {
    if (!bookTitle || !bookAuthor) {
      setError("Название и автор обязательны");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const bookData: any = {
        title: bookTitle,
        authorName: bookAuthor,
      };
      if (bookDescription) bookData.description = bookDescription;
      if (bookYear) bookData.publishedYear = bookYear;
      if (bookGenre) bookData.genre = bookGenre;
      if (bookPrice !== undefined) bookData.price = bookPrice;
      if (bookDiscountPercent !== undefined) bookData.discountPercent = bookDiscountPercent;

      const newBook = await adminBooksApi.createBook(bookData);

      if (bookImage) {
        await adminBooksApi.uploadBookImage(newBook.id, bookImage);
      }

      if (bookPdf) {
        await adminBooksApi.uploadBookPdf(newBook.id, bookPdf);
      }

      setSuccess("Книга успешно создана");
      resetBookForm();
      setSearchQuery("");
      setSearchActive(false);
      await loadBooks();
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      setError(axiosError.response?.data?.message || "Ошибка создания книги");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateBook = async () => {
    if (!editingBook || !bookTitle || !bookAuthor) {
      setError("Название и автор обязательны");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const updateData: any = {};
      if (bookTitle !== editingBook.title) updateData.title = bookTitle;
      if (bookAuthor !== editingBook.author.fullName)
        updateData.authorName = bookAuthor;
      if (bookDescription !== (editingBook.description || ""))
        updateData.description = bookDescription;
      if (bookYear !== editingBook.publishedYear)
        updateData.publishedYear = bookYear;
      if (bookGenre !== (editingBook.genre || "")) updateData.genre = bookGenre;
      if (bookPrice !== editingBook.price) updateData.price = bookPrice;
      if (bookDiscountPercent !== editingBook.discountPercent)
        updateData.discountPercent = bookDiscountPercent;

      // Если есть файлы (изображение или PDF), используем multipart/form-data
      if (bookImage || bookPdf) {
        const formData = new FormData();
        if (bookImage) {
          formData.append("image", bookImage);
        }
        if (bookPdf) {
          formData.append("pdf", bookPdf);
        }

        // Добавляем все текстовые поля в FormData (даже если не изменились)
        // Это необходимо, чтобы сохранить текущие значения при обновлении файлов
        formData.append("title", bookTitle);
        formData.append("authorName", bookAuthor);
        if (bookDescription) {
          formData.append("description", bookDescription);
        }
        if (bookYear) {
          formData.append("publishedYear", bookYear.toString());
        }
        if (bookGenre) {
          formData.append("genre", bookGenre);
        }
        if (bookPrice !== undefined) {
          formData.append("price", bookPrice.toString());
        }
        if (bookDiscountPercent !== undefined) {
          formData.append("discountPercent", bookDiscountPercent.toString());
        }

        await adminBooksApi.patchBookWithFiles(editingBook.id, formData);
      } else if (Object.keys(updateData).length > 0) {
        // Если нет файлов, но есть изменения в полях, используем обычный PATCH
        await adminBooksApi.patchBook(editingBook.id, updateData);
      }

      setSuccess("Книга успешно обновлена");
      resetBookForm();
      setSearchQuery("");
      setSearchActive(false);
      await loadBooks();
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      setError(axiosError.response?.data?.message || "Ошибка обновления книги");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBook = async (bookId: number) => {
    if (!confirm("Вы уверены, что хотите удалить эту книгу?")) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await adminBooksApi.deleteBook(bookId);
      setSuccess("Книга успешно удалена");
      setSearchQuery("");
      setSearchActive(false);
      await loadBooks();
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      setError(axiosError.response?.data?.message || "Ошибка удаления книги");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (!confirm("Вы уверены, что хотите удалить этого пользователя?")) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await adminUsersApi.deleteUser(userId);
      setSuccess("Пользователь успешно удален");
      await loadUsers();
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      setError(
        axiosError.response?.data?.message || "Ошибка удаления пользователя"
      );
    } finally {
      setLoading(false);
    }
  };

  const startEditBook = (book: BookResponse) => {
    setEditingBook(book);
    setBookTitle(book.title);
    setBookAuthor(book.author.fullName);
    setBookDescription(book.description || "");
    setBookYear(book.publishedYear);
    setBookGenre(book.genre || "");
    setBookPrice(book.price);
    setBookDiscountPercent(book.discountPercent);
    setBookImage(null);
    setBookPdf(null);
    setShowBookForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };


  const genreOptions = Object.entries(GENRE_LABELS).map(([key, label]) => ({
    value: key,
    label,
  }));

  return (
    <div className="admin">
      <h1>Админ-панель</h1>

      <div className="admin-tabs">
        <button
          className={`tab-button ${activeTab === "books" ? "active" : ""}`}
          onClick={() => setActiveTab("books")}
          data-testid="admin-tab-books"
        >
          Книги
        </button>
        <button
          className={`tab-button ${activeTab === "users" ? "active" : ""}`}
          onClick={() => setActiveTab("users")}
          data-testid="admin-tab-users"
        >
          Пользователи
        </button>
        <button
          className={`tab-button ${activeTab === "analytics" ? "active" : ""}`}
          onClick={() => setActiveTab("analytics")}
          data-testid="admin-tab-analytics"
        >
          Аналитика
        </button>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {activeTab === "books" && (
        <div className="admin-books">
          <div className="admin-header">
            <h2>Управление книгами</h2>
            <Button
              onClick={() => {
                setShowBookForm(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              data-testid="admin-add-book-button"
            >
              Добавить книгу
            </Button>
          </div>

          <div className="admin-search-bar">
            <Input
              type="text"
              placeholder="Поиск по названию или автору..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="admin-search-input"
            />
            {searchActive && (
              <Button
                onClick={handleClearSearch}
                variant="outline"
                data-testid="admin-search-clear-button"
              >
                Очистить
              </Button>
            )}
          </div>

          {showBookForm && (
            <div className="book-form">
              <h3>{editingBook ? "Редактировать книгу" : "Новая книга"}</h3>
              <Input
                label="Название"
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                required
                data-testid="admin-book-title-input"
              />
              <Input
                label="Автор"
                value={bookAuthor}
                onChange={(e) => setBookAuthor(e.target.value)}
                required
                data-testid="admin-book-author-input"
              />
              <Textarea
                label="Описание"
                value={bookDescription}
                onChange={(e) => setBookDescription(e.target.value)}
                data-testid="admin-book-description-textarea"
              />
              <Input
                type="number"
                label="Год издания"
                value={bookYear || ""}
                onChange={(e) =>
                  setBookYear(
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                min={1000}
                max={9999}
                data-testid="admin-book-year-input"
              />
              <Select
                label="Жанр"
                value={bookGenre}
                onChange={(e) => setBookGenre(e.target.value as Genre | "")}
                options={[{ value: "", label: "Не выбран" }, ...genreOptions]}
                data-testid="admin-book-genre-select"
              />
              <Input
                type="number"
                label="Цена (USD)"
                value={bookPrice !== undefined ? bookPrice.toString() : ""}
                onChange={(e) =>
                  setBookPrice(
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                min={0}
                step="0.01"
                data-testid="admin-book-price-input"
              />
              <Input
                type="number"
                label="Скидка (%)"
                value={bookDiscountPercent !== undefined ? bookDiscountPercent.toString() : ""}
                onChange={(e) =>
                  setBookDiscountPercent(
                    e.target.value ? Number(e.target.value) : undefined
                  )
                }
                min={0}
                max={100}
                step="0.01"
                data-testid="admin-book-discount-input"
              />
              <Input
                type="file"
                label="Изображение"
                accept="image/*"
                onChange={(e) => setBookImage(e.target.files?.[0] || null)}
                data-testid="admin-book-image-input"
              />
              <Input
                type="file"
                label="PDF файл"
                accept="application/pdf"
                onChange={(e) => setBookPdf(e.target.files?.[0] || null)}
                data-testid="admin-book-pdf-input"
              />
              <div className="form-actions">
                <Button
                  onClick={editingBook ? handleUpdateBook : handleCreateBook}
                  loading={loading}
                  data-testid="admin-book-submit-button"
                >
                  {editingBook ? "Обновить" : "Создать"}
                </Button>
                <Button
                  onClick={resetBookForm}
                  variant="outline"
                  data-testid="admin-book-cancel-button"
                >
                  Отмена
                </Button>
              </div>
            </div>
          )}

          {loading && !showBookForm ? (
            <div className="loading">Загрузка...</div>
          ) : books.length === 0 ? (
            <div className="empty-state">Книги не найдены</div>
          ) : (
            <div className="books-list">
              {books.map((book) => (
                <div key={book.id} className="book-item">
                  <div className="book-item-content">
                    <div className="book-item-image">
                      <BookImage bookId={book.id} alt={book.title} />
                    </div>
                    <div className="book-item-info">
                      <h4>{book.title}</h4>
                      <p>Автор: {book.author.fullName}</p>
                      {book.genre && (
                        <p>Жанр: {GENRE_LABELS[book.genre] || book.genre}</p>
                      )}
                      <p>
                        Рейтинг: ⭐ {book.ratingAvg.toFixed(1)} (
                        {book.ratingCount})
                      </p>
                      <p>
                        Цена: {book.price === 0 ? (
                          <span className="price-free">Бесплатно</span>
                        ) : (
                          <>
                            {book.discountPercent > 0 ? (
                              <>
                                <span className="price-original">${book.price.toFixed(2)}</span>
                                <span className="price-discount">-{book.discountPercent}%</span>
                                <span className="price-final">${book.finalPrice.toFixed(2)}</span>
                              </>
                            ) : (
                              <span className="price-final">${book.price.toFixed(2)}</span>
                            )}
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="book-item-actions">
                    <Button
                      onClick={() => startEditBook(book)}
                      variant="outline"
                      size="small"
                      data-testid={`admin-book-edit-button-${book.id}`}
                    >
                      Редактировать
                    </Button>
                    <Button
                      onClick={() => handleDeleteBook(book.id)}
                      variant="danger"
                      size="small"
                      data-testid={`admin-book-delete-button-${book.id}`}
                    >
                      Удалить
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "users" && (
        <div className="admin-users">
          <h2>Управление пользователями</h2>

          <div className="admin-search-bar">
            <Input
              type="text"
              placeholder="Поиск по имени или email..."
              value={userSearchQuery}
              onChange={(e) => setUserSearchQuery(e.target.value)}
              data-testid="admin-user-search-input"
            />
            {userSearchActive && (
              <Button
                onClick={handleClearUserSearch}
                variant="outline"
                data-testid="admin-user-search-clear-button"
              >
                Очистить
              </Button>
            )}
          </div>

          {loading ? (
            <div className="loading">Загрузка...</div>
          ) : users.length === 0 ? (
            <div className="empty-state">Пользователи не найдены</div>
          ) : (
            <div className="users-list">
              {users.map((user) => (
                <div key={user.id} className="user-item">
                  <div className="user-info">
                    <h4>{user.nickname}</h4>
                    <p>Email: {user.email}</p>
                    <p>Роль: {user.role}</p>
                    <p>
                      Создан:{" "}
                      {new Date(user.createdAt).toLocaleDateString("ru-RU")}
                    </p>
                  </div>
                  <div className="user-actions">
                    <Button
                      onClick={() => handleDeleteUser(user.id)}
                      variant="danger"
                      size="small"
                      disabled={user.role === "ADMIN"}
                      data-testid={`admin-user-delete-button-${user.id}`}
                    >
                      Удалить
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "analytics" && (
        <div className="admin-analytics">
          <AnalyticsOverview />
          <div style={{ marginTop: "3rem" }}>
            <PopularBooks />
          </div>
          <div style={{ marginTop: "3rem" }}>
            <BookAnalytics />
          </div>
        </div>
      )}
    </div>
  );
};
