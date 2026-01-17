import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Textarea } from "../components/Textarea";
import { Button } from "../components/Button";
import { Alert } from "../components/Alert";
import { Input } from "../components/Input";
import { supportApi } from "../api/support";
import { AxiosError } from "axios";
import { ErrorResponse } from "../types/api";
import "./Support.css";

export const Support: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [message, setMessage] = useState("");
  const [telegram, setTelegram] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileMessage, setFileMessage] = useState("");
  const [fileTelegram, setFileTelegram] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    if (!message.trim()) {
      setError("Пожалуйста, введите сообщение");
      setLoading(false);
      return;
    }

    if (message.length > 1000) {
      setError("Сообщение не должно превышать 1000 символов");
      setLoading(false);
      return;
    }

    if (telegram && telegram.length > 100) {
      setError("Telegram ник не должен превышать 100 символов");
      setLoading(false);
      return;
    }

    try {
      const response = await supportApi.sendMessage({ 
        message,
        telegram: telegram.trim() || undefined
      });
      setSuccess(response.message);
      setMessage("");
      setTelegram("");
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      setError(
        axiosError.response?.data?.message ||
          "Ошибка при отправке сообщения. Попробуйте позже."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    if (!file) {
      setError("Пожалуйста, выберите файл");
      setLoading(false);
      return;
    }

    if (fileMessage.length > 1000) {
      setError("Сообщение не должно превышать 1000 символов");
      setLoading(false);
      return;
    }

    if (fileTelegram && fileTelegram.length > 100) {
      setError("Telegram ник не должен превышать 100 символов");
      setLoading(false);
      return;
    }

    try {
      const response = await supportApi.sendFile(
        file,
        fileMessage.trim() || undefined,
        fileTelegram.trim() || undefined
      );
      setSuccess(response.message);
      setFile(null);
      setFileMessage("");
      setFileTelegram("");
      // Сброс input файла
      const fileInput = document.getElementById(
        "file-input"
      ) as HTMLInputElement;
      if (fileInput) {
        fileInput.value = "";
      }
    } catch (err) {
      const axiosError = err as AxiosError<ErrorResponse>;
      setError(
        axiosError.response?.data?.message ||
          "Ошибка при отправке файла. Попробуйте позже."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Проверка размера файла (5MB)
      if (selectedFile.size > 5 * 1024 * 1024) {
        setError("Размер файла не должен превышать 5MB");
        return;
      }
      setFile(selectedFile);
      setError(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="support-container">
        <div className="support-card">
          <Alert type="warning">
            Для отправки сообщения в техподдержку необходимо войти в систему.
          </Alert>
        </div>
      </div>
    );
  }

  return (
    <div className="support-container">
      <div className="support-card">
        <h2>Служба поддержки</h2>
        <p className="support-description">
          Отправьте сообщение или файл в службу поддержки. Мы постараемся
          ответить как можно скорее. Вы можете указать свой Telegram для обратной связи.
        </p>

        {error && <Alert type="error">{error}</Alert>}
        {success && <Alert type="success">{success}</Alert>}

        <div className="support-forms">
          <div className="support-form-section">
            <h3>Отправить текстовое сообщение</h3>
            <form onSubmit={handleTextSubmit}>
              <Textarea
                label="Сообщение"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={6}
                maxLength={1000}
                placeholder="Опишите вашу проблему или вопрос..."
              />
              <div className="support-char-count">
                {message.length}/1000 символов
              </div>
              <Input
                type="text"
                label="Telegram (необязательно)"
                value={telegram}
                onChange={(e) => setTelegram(e.target.value)}
                maxLength={100}
                placeholder="@username или username"
              />
              {telegram && (
                <div className="support-char-count">
                  {telegram.length}/100 символов
                </div>
              )}
              <Button type="submit" loading={loading} className="support-submit">
                Отправить сообщение
              </Button>
            </form>
          </div>

          <div className="support-form-section">
            <h3>Отправить файл (изображение или видео)</h3>
            <form onSubmit={handleFileSubmit}>
              <div className="support-file-input">
                <label htmlFor="file-input" className="input-label">
                  Выберите файл
                </label>
                <input
                  type="file"
                  id="file-input"
                  onChange={handleFileChange}
                  accept="image/*,video/*"
                  className="input"
                />
                {file && (
                  <div className="support-file-info">
                    <p>
                      Выбран файл: <strong>{file.name}</strong>
                    </p>
                    <p>
                      Размер:{" "}
                      <strong>
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </strong>
                    </p>
                  </div>
                )}
              </div>
              <Textarea
                label="Описание (необязательно)"
                value={fileMessage}
                onChange={(e) => setFileMessage(e.target.value)}
                rows={4}
                maxLength={1000}
                placeholder="Добавьте описание к файлу..."
              />
              {fileMessage && (
                <div className="support-char-count">
                  {fileMessage.length}/1000 символов
                </div>
              )}
              <Input
                type="text"
                label="Telegram (необязательно)"
                value={fileTelegram}
                onChange={(e) => setFileTelegram(e.target.value)}
                maxLength={100}
                placeholder="@username или username"
              />
              {fileTelegram && (
                <div className="support-char-count">
                  {fileTelegram.length}/100 символов
                </div>
              )}
              <Button type="submit" loading={loading} className="support-submit">
                Отправить файл
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
