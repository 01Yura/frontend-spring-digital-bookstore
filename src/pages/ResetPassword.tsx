import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { authApi } from "../api/auth";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import { Alert } from "../components/Alert";
import { AxiosError } from "axios";
import { ErrorResponse } from "../types/api";
import "./Auth.css";

export const ResetPassword: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState<string>("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [validatingToken, setValidatingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const tokenFromUrl = searchParams.get("token");
    if (!tokenFromUrl) {
      setError("Неверная ссылка для восстановления. Токен отсутствует.");
      setValidatingToken(false);
      return;
    }

    setToken(tokenFromUrl);
    validateToken(tokenFromUrl);
  }, [searchParams]);

  const validateToken = async (tokenToValidate: string) => {
    setValidatingToken(true);
    setError(null);

    try {
      await authApi.validateResetToken(tokenToValidate);
      setTokenValid(true);
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      const errorData = axiosError.response?.data;

      if (errorData?.status === 404) {
        setError(
          "Ссылка для восстановления пароля недействительна. Пожалуйста, запросите новую ссылку."
        );
      } else if (errorData?.status === 410) {
        if (errorData.message?.includes("expired")) {
          setError(
            "Ссылка для восстановления пароля истекла. Пожалуйста, запросите новую ссылку."
          );
        } else if (errorData.message?.includes("already been used")) {
          setError(
            "Ссылка для восстановления пароля уже была использована. Пожалуйста, запросите новую ссылку."
          );
        } else {
          setError(
            "Ссылка для восстановления пароля больше недействительна. Пожалуйста, запросите новую ссылку."
          );
        }
      } else {
        setError(
          errorData?.message ||
            "Произошла ошибка при проверке ссылки. Пожалуйста, попробуйте снова."
        );
      }
      setTokenValid(false);
    } finally {
      setValidatingToken(false);
    }
  };

  const validatePassword = (password: string): string | null => {
    if (password.length < 8) {
      return "Пароль должен содержать минимум 8 символов";
    }
    if (!/(?=.*[0-9])/.test(password)) {
      return "Пароль должен содержать минимум одну цифру";
    }
    if (!/(?=.*[a-z])/.test(password)) {
      return "Пароль должен содержать минимум одну строчную букву";
    }
    if (!/(?=.*[A-Z])/.test(password)) {
      return "Пароль должен содержать минимум одну заглавную букву";
    }
    if (!/(?=.*[!@#$%^&+=])/.test(password)) {
      return "Пароль должен содержать минимум один специальный символ (!@#$%^&+=)";
    }
    if (/\s/.test(password)) {
      return "Пароль не должен содержать пробелы";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrors({});

    // Валидация пароля на фронтенде
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      setErrors({ newPassword: passwordError });
      return;
    }

    // Проверка совпадения паролей
    if (newPassword !== confirmPassword) {
      setErrors({ confirmPassword: "Пароли не совпадают" });
      return;
    }

    if (!token) {
      setError("Токен восстановления отсутствует. Пожалуйста, запросите новую ссылку.");
      return;
    }

    setLoading(true);

    try {
      await authApi.resetPassword({ token, newPassword });
      setSuccess(true);
      // Перенаправляем на страницу входа через 5 секунд
      setTimeout(() => {
        navigate("/login");
      }, 5000);
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      const errorData = axiosError.response?.data;

      if (errorData?.status === 404) {
        setError(
          "Ссылка для восстановления пароля недействительна. Пожалуйста, запросите новую ссылку."
        );
      } else if (errorData?.status === 410) {
        if (errorData.message?.includes("expired")) {
          setError(
            "Ссылка для восстановления пароля истекла. Пожалуйста, запросите новую ссылку."
          );
        } else if (errorData.message?.includes("already been used")) {
          setError(
            "Ссылка для восстановления пароля уже была использована. Пожалуйста, запросите новую ссылку."
          );
        } else {
          setError(
            "Ссылка для восстановления пароля больше недействительна. Пожалуйста, запросите новую ссылку."
          );
        }
      } else if (errorData?.fieldErrors) {
        setErrors(errorData.fieldErrors);
      } else {
        setError(
          errorData?.message ||
            "Произошла ошибка при сбросе пароля. Пожалуйста, попробуйте снова."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  if (validatingToken) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h2>Проверка ссылки</h2>
          <p>Пожалуйста, подождите, проверяем ссылку для восстановления пароля...</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h2>Пароль успешно изменен</h2>
          <Alert type="success" style={{ marginBottom: "1.5rem" }}>
            Пароль был успешно изменен. Вы будете перенаправлены на страницу входа...
          </Alert>
          <p className="auth-link">
            <Link to="/login">Перейти на страницу входа</Link>
          </p>
        </div>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h2>Сброс пароля</h2>
          {error && <Alert type="error">{error}</Alert>}
          <p className="auth-link" style={{ marginTop: "1.5rem" }}>
            <Link to="/forgot-password">Запросить новую ссылку</Link> |{" "}
            <Link to="/login">Войти</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Сброс пароля</h2>
        {error && <Alert type="error">{error}</Alert>}
        <form onSubmit={handleSubmit}>
          <Input
            type="password"
            label="Новый пароль"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={errors.newPassword}
            required
            minLength={8}
            pattern="^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&+=])(?!.*\s).{8,}$"
            title="Минимум 8 символов, должна содержать: цифру, строчную букву, заглавную букву, спецсимвол (!@#$%^&+=), без пробелов"
            autoComplete="new-password"
            data-testid="reset-password-new-password-input"
          />
          <Input
            type="password"
            label="Подтверждение пароля"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={errors.confirmPassword}
            required
            autoComplete="new-password"
            data-testid="reset-password-confirm-password-input"
          />
          <div
            style={{
              fontSize: "0.875rem",
              color: "#666",
              marginBottom: "1rem",
            }}
          >
            <strong>Требования к паролю:</strong>
            <ul style={{ marginTop: "0.5rem", marginLeft: "1.5rem" }}>
              <li>Минимум 8 символов</li>
              <li>Минимум одна цифра (0-9)</li>
              <li>Минимум одна строчная буква (a-z)</li>
              <li>Минимум одна заглавная буква (A-Z)</li>
              <li>Минимум один специальный символ (!@#$%^&+=)</li>
              <li>Без пробелов</li>
            </ul>
          </div>
          <Button
            type="submit"
            loading={loading}
            className="auth-submit"
            data-testid="reset-password-submit-button"
            disabled={!token}
          >
            Сбросить пароль
          </Button>
        </form>
        <p className="auth-link">
          <Link to="/forgot-password">Запросить новую ссылку</Link> |{" "}
          <Link to="/login">Войти</Link>
        </p>
      </div>
    </div>
  );
};
