import React from 'react';
import './PaymentBanner.css';

interface PaymentBannerProps {
  type: 'success' | 'pending' | 'cancelled';
  message: string;
  onClose?: () => void;
}

export const PaymentBanner: React.FC<PaymentBannerProps> = ({ type, message, onClose }) => {
  return (
    <div 
      className={`payment-banner payment-banner-${type}`}
      role="alert"
      aria-live="polite"
    >
      <div className="payment-banner-content">
        {type === 'pending' && (
          <span className="payment-banner-spinner" aria-hidden="true">
            ⏳
          </span>
        )}
        <span>{message}</span>
      </div>
      {onClose && (
        <button 
          className="payment-banner-close" 
          onClick={onClose}
          aria-label="Закрыть сообщение"
        >
          ×
        </button>
      )}
    </div>
  );
};
