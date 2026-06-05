// Ничего дополнительного не нужно, это чистый интерфейс
export interface OAuthProfile {
  id: string;
  email: string | null;
  name?: string;
  avatarUrl?: string;
}

export interface OAuthTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
}

export interface OAuthStrategy {
  getAuthUrl(state: string): string;
  exchangeCodeForToken(code: string): Promise<OAuthTokenResponse>;
  getUserInfo(accessToken: string): Promise<OAuthProfile>;
}