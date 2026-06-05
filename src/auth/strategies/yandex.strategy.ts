import { Injectable, UnauthorizedException } from '@nestjs/common';
import { OAuthStrategy, OAuthProfile, OAuthTokenResponse } from './oauth-strategy.interface';

@Injectable()
export class YandexStrategy implements OAuthStrategy {
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;

  constructor() {
    this.clientId = process.env.YANDEX_CLIENT_ID!;
    this.clientSecret = process.env.YANDEX_CLIENT_SECRET!;
    this.redirectUri = process.env.YANDEX_CALLBACK_URL!;

    if (!this.clientId || !this.clientSecret || !this.redirectUri) {
      throw new Error('Yandex OAuth credentials not configured');
    }
  }

  // Шаг 1: Формируем ссылку для редиректа
  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      state,
    });
    return `https://oauth.yandex.ru/authorize?${params.toString()}`;
  }

  // Шаг 2: Обмениваем code на access_token провайдера
  async exchangeCodeForToken(code: string): Promise<OAuthTokenResponse> {
    const tokenResponse = await fetch('https://oauth.yandex.ru/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: this.redirectUri,
      }),
    });

    if (!tokenResponse.ok) {
      throw new UnauthorizedException('Failed to exchange code for token');
    }

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      throw new UnauthorizedException('No access token received');
    }

    return {
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expires_in: tokenData.expires_in,
    };
  }

  // Шаг 3: Получаем данные пользователя по токену
  async getUserInfo(accessToken: string): Promise<OAuthProfile> {
    const userResponse = await fetch('https://login.yandex.ru/info?format=json', {
      headers: {
        Authorization: `OAuth ${accessToken}`,
      },
    });

    if (!userResponse.ok) {
      throw new UnauthorizedException('Failed to fetch user info');
    }

    const yandexUser = await userResponse.json();

    return {
      id: String(yandexUser.id),
      email: yandexUser.default_email || yandexUser.email || null,
      name: yandexUser.display_name || yandexUser.real_name,
      avatarUrl: yandexUser.default_avatar_id
        ? `https://avatars.yandex.net/get-yapic/${yandexUser.default_avatar_id}/islands-200`
        : undefined,
    };
  }
}