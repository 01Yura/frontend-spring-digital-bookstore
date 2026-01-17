import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Button } from '../components/Button';
import { Alert } from '../components/Alert';
import { authApi } from '../api/auth';
import './Auth.css';

export const RegistrationSuccess: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [showMainMessage, setShowMainMessage] = useState(true);

  const message = location.state?.message || 
    'Registration successful! Please check your email and click the verification link to activate your account.';
  const email = location.state?.email || '';

  // Если пользователь попал на страницу без state, перенаправляем на регистрацию
  React.useEffect(() => {
    if (!location.state) {
      navigate('/register');
    }
  }, [location.state, navigate]);

  const handleResendVerification = async () => {
    if (!email) {
      setResendError('Email address is not available');
      return;
    }

    setResending(true);
    setResendMessage(null);
    setResendError(null);

    try {
      await authApi.resendVerification({ email });
      setResendMessage('Verification email sent successfully. Please check your inbox.');
    } catch (error) {
      setResendError('Failed to resend verification email. Please try again later.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Регистрация успешна!</h2>
        
        {showMainMessage && (
          <Alert 
            type="success" 
            style={{ marginBottom: '1.5rem' }}
            onClose={() => setShowMainMessage(false)}
          >
            {message}
          </Alert>
        )}

        <div style={{ marginBottom: '1.5rem', color: '#666', lineHeight: '1.6' }}>
          <p style={{ marginBottom: '1rem' }}>
            <strong>Что делать дальше:</strong>
          </p>
          <ol style={{ marginLeft: '1.5rem', marginBottom: '1rem' }}>
            <li>Проверьте вашу почту ({email || 'указанный при регистрации'})</li>
            <li>Найдите письмо с темой о подтверждении регистрации (проверьте папку "Спам")</li>
            <li>Перейдите по ссылке из письма</li>
            <li>После подтверждения email вы сможете войти в систему</li>
          </ol>
        </div>

        {email && (
          <div style={{ marginBottom: '1.5rem' }}>
            <Button
              type="button"
              onClick={handleResendVerification}
              loading={resending}
              style={{ width: '100%' }}
            >
              Отправить письмо повторно
            </Button>
            {resendMessage && (
              <Alert 
                type="success" 
                style={{ marginTop: '1rem' }}
                onClose={() => setResendMessage(null)}
              >
                {resendMessage}
              </Alert>
            )}
            {resendError && (
              <Alert 
                type="error" 
                style={{ marginTop: '1rem' }}
                onClose={() => setResendError(null)}
              >
                {resendError}
              </Alert>
            )}
          </div>
        )}

        <p className="auth-link">
          Уже подтвердили email? <Link to="/login">Войти в систему</Link>
        </p>
      </div>
    </div>
  );
};
