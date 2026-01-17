import React, { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Layout.css";

interface LayoutProps {
  children: ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { isAuthenticated, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="layout">
      <header className="header">
        <div className="header-content">
          <Link to="/" className="logo">
            <h1>📚 Spring Digital Bookstore</h1>
          </Link>
          <nav className="nav">
            <Link to="/" className="nav-link" data-testid="nav-link-books">
              Книги
            </Link>
            {isAuthenticated && (
              <>
                <Link
                  to="/profile"
                  className="nav-link"
                  data-testid="nav-link-profile"
                >
                  Профиль
                </Link>
                {role === "ADMIN" && (
                  <Link
                    to="/admin"
                    className="nav-link"
                    data-testid="nav-link-admin"
                  >
                    Админ-панель
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="nav-link logout-btn"
                  data-testid="nav-logout-button"
                >
                  Выход
                </button>
              </>
            )}
            {!isAuthenticated && (
              <>
                <Link
                  to="/login"
                  className="nav-link"
                  data-testid="nav-link-login"
                >
                  Вход
                </Link>
                <Link
                  to="/register"
                  className="nav-link"
                  data-testid="nav-link-register"
                >
                  Регистрация
                </Link>
              </>
            )}
            <Link to="/support" className="support-button" title="Техподдержка">
              💬 Техподдержка
            </Link>
            <a
              href="https://it-yura.online/ru/api.html"
              target="_blank"
              rel="noopener noreferrer"
              className="support-button"
              title="About"
            >
              ℹ️ About
            </a>
          </nav>
        </div>
      </header>
      <main className="main-content">{children}</main>
      <footer className="footer">
        <p>&copy; 2023 Spring Digital Bookstore</p>
      </footer>
    </div>
  );
};
