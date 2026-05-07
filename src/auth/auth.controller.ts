import { Controller, Post, Body, Res, UseGuards, Get, Req, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import type { Response } from 'express';
import type { Request } from 'express';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Query } from '@nestjs/common';

// ВРЕМЕННОЕ ХРАНИЛИЩЕ ДЛЯ STATE
const stateStore = new Map<string, string>();

@Controller('auth')
export class AuthController {

  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

@Post('login')
async login(
  @Body() loginDto: LoginDto,
  @Res({ passthrough: true }) response: Response,
) {
  const result = await this.authService.login(loginDto);

  response.cookie('access_token', result.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
  });

  response.cookie('refresh_token', result.refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
  });

  return result.user;
}

@UseGuards(JwtAuthGuard)
@Get('whoami')
whoAmI(@Req() request: Request) {
  const user = request['user'];

  return {
    id: user.sub,
    email: user.email,
  };
}

@Post('refresh')
async refresh(
  @Req() request: Request,
  @Res({ passthrough: true }) response: Response,
) {
  const refreshToken = request.cookies?.refresh_token;

  const result = await this.authService.refresh(refreshToken);

  response.cookie('access_token', result.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
  });

  return result.user;
}

@Post('logout')
async logout(
  @Req() request: Request,
  @Res({ passthrough: true }) response: Response,
) {
  const refreshToken = request.cookies?.refresh_token;

  await this.authService.logout(refreshToken);

  response.clearCookie('access_token');
  response.clearCookie('refresh_token');

  return { message: 'Logged out successfully' };
}

@UseGuards(JwtAuthGuard)
@Post('logout-all')
async logoutAll(
  @Req() request: Request,
  @Res({ passthrough: true }) response: Response,
) {

  const userId = request['user'].sub;
  
  await this.authService.logoutAll(userId);

  response.clearCookie('access_token');
  response.clearCookie('refresh_token');

  return { message: 'All sessions terminated' };
}

// Эндпоинт 1: Перенаправляет пользователя на Яндекс для авторизации
@Get('oauth/yandex')
async oauthYandex(@Res() response: Response) {
  // Генерируем случайный state для защиты от CSRF
  const state = Math.random().toString(36).substring(2, 22);
  
  // Сохраняем state с временем создания
  stateStore.set(state, Date.now().toString());
  
  // Очищаем старые state (старше 10 минут)
  for (const [key, timestamp] of stateStore.entries()) {
    if (Date.now() - parseInt(timestamp) > 10 * 60 * 1000) {
      stateStore.delete(key);
    }
  }

  // Получаем URL для редиректа на Яндекс
  const url = this.authService.getYandexAuthUrl(state);
  
  // Редиректим пользователя на Яндекс
  return response.redirect(url);
}

// Эндпоинт 2: Обрабатывает возврат от Яндекса
@Get('oauth/yandex/callback')
async oauthYandexCallback(
  @Query('code') code: string,
  @Query('state') state: string,
  @Res({ passthrough: true }) response: Response,
) {
  // Проверяем state (защита от CSRF)
  const savedTimestamp = stateStore.get(state);
  if (!savedTimestamp) {
    throw new UnauthorizedException('Invalid or expired state parameter');
  }
  stateStore.delete(state);

  // Получаем пользователя и токены
  const result = await this.authService.handleYandexCallback(code);

  // Устанавливаем cookies
  response.cookie('access_token', result.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
  });

  response.cookie('refresh_token', result.refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
  });

  // Редиректим на главную страницу после успешного входа
  return response.redirect('http://localhost:4201');
}
}