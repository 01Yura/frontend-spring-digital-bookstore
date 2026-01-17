import React, { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Alert } from "../components/Alert";
import "./Auth.css";

export const ForgotPasswordSuccess: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showMessage, setShowMessage] = useState(true);

  const message =
    location.state?.message ||
    "Если email существует, ссылка для восстановления пароля была отправлена.";
  const email = location.state?.email || "";

  // Если пользователь попал на страницу без state, перенаправляем на forgot-password
  React.useEffect(() => {
    if (!location.state) {
      navigate("/forgot-password");
    }
  }, [location.state, navigate]);

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Проверьте вашу почту</h2>

        {showMessage && (
          <Alert 
            type="success" 
            style={{ marginBottom: "1.5rem" }}
            onClose={() => setShowMessage(false)}
          >
            {message}
          </Alert>
        )}

        <div
          style={{
            marginBottom: "1.5rem",
            color: "#666",
            lineHeight: "1.6",
          }}
        >
          <p style={{ marginBottom: "1rem" }}>
            <strong>Что делать дальше:</strong>
          </p>
          <ol style={{ marginLeft: "1.5rem", marginBottom: "1rem" }}>
            <li>
              Проверьте вашу почту ({email || "указанный при запросе"})
            </li>
            <li>Найдите письмо с темой "Восстановление пароля" (проверьте папку "Спам")</li>
            <li>Перейдите по ссылке из письма</li>
            <li>Введите новый пароль</li>
            <li>После сброса пароля вы сможете войти в систему</li>
          </ol>
          <p style={{ marginTop: "1rem", fontSize: "0.9rem", color: "#888" }}>
            <strong>Важно:</strong> Ссылка действительна в течение 1 часа.
          </p>
        </div>

        <p className="auth-link">
          Вспомнили пароль? <Link to="/login">Войти в систему</Link>
        </p>
      </div>
    </div>
  );
};
