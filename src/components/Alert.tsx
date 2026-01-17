import React, { ReactNode, useRef, useEffect } from 'react';
import './Alert.css';

interface AlertProps {
  type?: 'success' | 'error' | 'warning' | 'info';
  children: ReactNode;
  onClose?: () => void;
  autoScroll?: boolean; // Опция для отключения автоскролла, если нужно
  autoHide?: boolean; // Автоматическое скрытие через 5 секунд
  style?: React.CSSProperties;
}

export const Alert: React.FC<AlertProps> = ({ type = 'info', children, onClose, autoScroll = true, autoHide = true, style }) => {
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Автоматически прокручиваем к сообщению при его появлении или изменении
    if (autoScroll && alertRef.current && children) {
      // Небольшая задержка для того, чтобы DOM успел обновиться
      const timeoutId = setTimeout(() => {
        alertRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 100);
      
      return () => clearTimeout(timeoutId);
    }
  }, [autoScroll, children]);

  useEffect(() => {
    // Автоматическое скрытие через 5 секунд
    if (autoHide && onClose && children) {
      const hideTimer = setTimeout(() => {
        onClose();
      }, 5000);

      return () => clearTimeout(hideTimer);
    }
  }, [autoHide, onClose, children]);

  return (
    <div ref={alertRef} className={`alert alert-${type}`} style={style}>
      <div className="alert-content">{children}</div>
      {onClose && (
        <button className="alert-close" onClick={onClose}>
          ×
        </button>
      )}
    </div>
  );
};

