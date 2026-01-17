import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authApi } from "../api/auth";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import { Alert } from "../components/Alert";
import { AxiosError } from "axios";
import { ErrorResponse } from "../types/api";
import "./Auth.css";

export const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrors({});
    setLoading(true);

    try {
      const response = await authApi.forgotPassword({ email });
      // Всегда показываем успешное сообщение (security best practice)
      navigate("/forgot-password-success", {
        state: { message: response.message, email },
      });
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      const errorData = axiosError.response?.data;

      if (errorData?.fieldErrors) {
        setErrors(errorData.fieldErrors);
      } else {
        setError(
          errorData?.message || "Произошла ошибка. Пожалуйста, попробуйте снова."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Восстановление пароля</h2>
        {error && <Alert type="error">{error}</Alert>}
        <form onSubmit={handleSubmit}>
          <Input
            type="email"
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            required
            autoComplete="email"
            data-testid="forgot-password-email-input"
          />
          <Button
            type="submit"
            loading={loading}
            className="auth-submit"
            data-testid="forgot-password-submit-button"
          >
            Отправить ссылку для восстановления
          </Button>
        </form>
        <p className="auth-link">
          Вспомнили пароль? <Link to="/login">Войти</Link>
        </p>
      </div>
    </div>
  );
};
