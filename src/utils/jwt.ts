// Простая утилита для декодирования JWT (без проверки подписи)
export const decodeJWT = (token: string): any => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

export const getRoleFromToken = (token: string): string | null => {
  const decoded = decodeJWT(token);
  return decoded?.role || decoded?.authorities?.[0] || null;
};

export const getEmailFromToken = (token: string): string | null => {
  const decoded = decodeJWT(token);
  return decoded?.email || decoded?.sub || null;
};

export const getNicknameFromToken = (token: string): string | null => {
  const decoded = decodeJWT(token);
  return decoded?.nickname || decoded?.name || decoded?.username || null;
};

