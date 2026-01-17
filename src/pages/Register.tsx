import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Alert } from '../components/Alert';
import { AxiosError } from 'axios';
import { ErrorResponse } from '../types/api';
import './Auth.css';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setErrors({});
    setLoading(true);

    try {
      const result = await register({ nickname, email, password });
      // Перенаправляем на страницу успешной регистрации с сообщением
      navigate('/registration-success', { 
        state: { message: result.message, email } 
      });
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      const errorData = axiosError.response?.data;
      
      if (errorData?.fieldErrors) {
        setErrors(errorData.fieldErrors);
      } else {
        setError(errorData?.message || 'Ошибка регистрации');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Регистрация</h2>
        {error && <Alert type="error">{error}</Alert>}
        <form onSubmit={handleSubmit}>
          <Input
            type="text"
            label="Никнейм"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            error={errors.nickname}
            required
            minLength={3}
            maxLength={50}
            pattern="[a-zA-Z0-9._-]+"
            title="Только буквы, цифры, дефисы, подчеркивания и точки"
            autoComplete="username"
            data-testid="register-nickname-input"
          />
          <Input
            type="email"
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            required
            autoComplete="email"
            data-testid="register-email-input"
          />
          <Input
            type="password"
            label="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            required
            minLength={8}
            pattern="^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&+=])(?!.*\s).{8,}$"
            title="Минимум 8 символов, должна содержать: цифру, строчную букву, заглавную букву, спецсимвол, без пробелов"
            autoComplete="new-password"
            data-testid="register-password-input"
          />
          <Button type="submit" loading={loading} className="auth-submit" data-testid="register-submit-button">
            Зарегистрироваться
          </Button>
        </form>
        <p className="auth-link">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </div>
    </div>
  );
};

