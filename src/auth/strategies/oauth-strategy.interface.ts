// Это контракт (интерфейс) для всех OAuth провайдеров
export interface OAuthProfile {
  id: string;           // Уникальный ID пользователя у провайдера
  email: string | null; // Email пользователя
  name?: string;        // Имя (опционально)
  avatarUrl?: string;   // Аватар (опционально)
}

export interface OAuthStrategy {
  // Возвращает ссылку для редиректа на провайдера
  getAuthUrl(state: string): string;
  
  // Получает code от провайдера и возвращает профиль пользователя
  getUserFromCode(code: string): Promise<OAuthProfile>;
}