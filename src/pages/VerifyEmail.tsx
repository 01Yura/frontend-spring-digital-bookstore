import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { authApi } from "../api/auth";
import { Button } from "../components/Button";
import { Alert } from "../components/Alert";
import { AxiosError } from "axios";
import { ErrorResponse } from "../types/api";
import "./Auth.css";

export const VerifyEmail: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [verifying, setVerifying] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      setError("Неверная ссылка для подтверждения. Токен отсутствует.");
      setVerifying(false);
      return;
    }

    verifyEmail(token);
  }, [searchParams]);

  const verifyEmail = async (token: string) => {
    setVerifying(true);
    setError(null);
    setMessage(null);

    try {
      const response = await authApi.verifyEmail(token);
      setSuccess(true);
      setMessage(response.message || "Email успешно подтвержден!");
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      const errorData = axiosError.response?.data;

      if (errorData?.status === 404) {
        setError(
          "Ссылка для подтверждения email недействительна. Пожалуйста, запросите новую ссылку."
        );
      } else if (errorData?.status === 410) {
        if (errorData.message?.includes("expired")) {
          setError(
            "Ссылка для подтверждения email истекла. Пожалуйста, запросите новую ссылку."
          );
        } else if (errorData.message?.includes("already been used")) {
          setError(
            "Ссылка для подтверждения email уже была использована. Ваш email уже подтвержден."
          );
          setSuccess(true); // Email уже подтвержден, это не ошибка
        } else {
          setError(
            "Ссылка для подтверждения email больше недействительна. Пожалуйста, запросите новую ссылку."
          );
        }
      } else {
        setError(
          errorData?.message ||
            "Произошла ошибка при подтверждении email. Пожалуйста, попробуйте снова."
        );
      }
    } finally {
      setVerifying(false);
    }
  };

  if (verifying) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h2>Подтверждение email</h2>
          <p>Пожалуйста, подождите, подтверждаем ваш email...</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h2>Email подтвержден!</h2>
          {message && (
            <Alert 
              type="success" 
              style={{ marginBottom: "1.5rem" }}
              onClose={() => setMessage(null)}
            >
              {message}
            </Alert>
          )}
          <p style={{ marginBottom: "1.5rem", color: "#666" }}>
            Теперь вы можете войти в систему с вашими учетными данными.
          </p>
          <Button
            type="button"
            onClick={() => navigate("/login")}
            className="auth-submit"
            style={{ width: "100%" }}
          >
            Перейти на страницу входа
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Ошибка подтверждения email</h2>
        {error && (
          <Alert 
            type="error" 
            style={{ marginBottom: "1.5rem" }}
            onClose={() => setError(null)}
          >
            {error}
          </Alert>
        )}
        <p style={{ marginBottom: "1.5rem", color: "#666" }}>
          Если вы не подтвердили email при регистрации, вы можете запросить новое письмо
          подтверждения.
        </p>
        <p className="auth-link">
          <Link to="/register">Зарегистрироваться</Link> | <Link to="/login">Войти</Link>
        </p>
      </div>
    </div>
  );
};
