import { Injectable, UnauthorizedException } from '@nestjs/common';
import { OAuthStrategy, OAuthProfile } from './oauth-strategy.interface';

@Injectable()
export class YandexStrategy implements OAuthStrategy {
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;

  constructor() {
    // Берем данные из переменных окружения
    this.clientId = process.env.YANDEX_CLIENT_ID!;
    this.clientSecret = process.env.YANDEX_CLIENT_SECRET!;
    this.redirectUri = process.env.YANDEX_CALLBACK_URL!;

    // Проверяем, что все данные есть
    if (!this.clientId || !this.clientSecret || !this.redirectUri) {
      throw new Error('Yandex OAuth credentials not configured');
    }
  }

  // Шаг 1: Формируем ссылку для редиректа на Яндекс
  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      response_type: 'code',           // Запрашиваем авторизационный код
      client_id: this.clientId,        // Наш ID приложения
      redirect_uri: this.redirectUri,  // Куда Яндекс вернет пользователя
      state,                           // Защита от CSRF
    });

    return `https://oauth.yandex.ru/authorize?${params.toString()}`;
  }

  // Шаг 2: Обрабатываем callback от Яндекса
  async getUserFromCode(code: string): Promise<OAuthProfile> {
    // 2A: Обмениваем code на access_token
    const tokenResponse = await fetch('https://oauth.yandex.ru/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,                     // Код от Яндекса
        client_id: this.clientId,       // Наш ID
        client_secret: this.clientSecret, // Наш секрет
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

    // 2B: Получаем данные пользователя через access_token
    const userResponse = await fetch('https://login.yandex.ru/info?format=json', {
      headers: {
        Authorization: `OAuth ${tokenData.access_token}`,
      },
    });

    if (!userResponse.ok) {
      throw new UnauthorizedException('Failed to fetch user info');
    }

    const yandexUser = await userResponse.json();

    // 2C: Приводим данные к единому формату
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