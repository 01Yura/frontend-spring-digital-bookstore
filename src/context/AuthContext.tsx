import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authApi } from '../api/auth';
import { LoginRequest, RegisterRequest, Role } from '../types/api';
import { STORAGE_KEYS } from '../utils/constants';
import { getRoleFromToken } from '../utils/jwt';

interface AuthContextType {
  isAuthenticated: boolean;
  role: Role | null;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<{ message: string }>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Проверяем наличие токена при загрузке
    const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (token) {
      setIsAuthenticated(true);
      const tokenRole = getRoleFromToken(token);
      if (tokenRole) {
        setRole(tokenRole as Role);
      } else {
        // Если не удалось получить роль из токена, устанавливаем USER по умолчанию
        setRole(Role.USER);
      }
    }
    setLoading(false);
  }, []);

  const login = async (data: LoginRequest) => {
    const response = await authApi.login(data);
    setIsAuthenticated(true);
    const tokenRole = getRoleFromToken(response.accessToken);
    if (tokenRole) {
      setRole(tokenRole as Role);
    } else {
      setRole(Role.USER);
    }
  };

  const register = async (data: RegisterRequest) => {
    const response = await authApi.register(data);
    // Возвращаем сообщение из ответа, НЕ логинимся автоматически
    return { message: response.message };
  };

  const logout = () => {
    authApi.logout();
    setIsAuthenticated(false);
    setRole(null);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        role,
        login,
        register,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

