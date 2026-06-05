import { Controller, Post, Body, Res, UseGuards, Get, Req, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import type { Response } from 'express';
import type { Request } from 'express';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

// ВРЕМЕННОЕ ХРАНИЛИЩЕ ДЛЯ STATE
const stateStore = new Map<string, string>();

@ApiTags('auth')  // ← ДОБАВИТЬ (группировка в Swagger)
@Controller('auth')
export class AuthController {

  constructor(private readonly authService: AuthService) {}
  
  @Post('register')
  @ApiOperation({ summary: 'Регистрация нового пользователя' })  // ← ДОБАВИТЬ
  @ApiCreatedResponse({ description: 'Пользователь успешно создан' }) // ← ДОБАВИТЬ
  @ApiResponse({ status: 409, description: 'Email уже существует' })  // ← ДОБАВИТЬ
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Вход в систему (установка cookies)' })  // ← ДОБАВИТЬ
  @ApiBody({ type: LoginDto })  // ← ДОБАВИТЬ
  @ApiOkResponse({ description: 'Успешный вход' })  // ← ДОБАВИТЬ
  @ApiUnauthorizedResponse({ description: 'Неверные email или пароль' })  // ← ДОБАВИТЬ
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
  @ApiOperation({ summary: 'Получить информацию о текущем пользователе' })  // ← ДОБАВИТЬ
  @ApiCookieAuth('access_token')  // ← ДОБАВИТЬ (показывает что нужны cookies)
  @ApiOkResponse({ description: 'Пользователь авторизован' })  // ← ДОБАВИТЬ
  @ApiUnauthorizedResponse({ description: 'Токен отсутствует или невалиден' })  // ← ДОБАВИТЬ
  whoAmI(@Req() request: Request) {
    const user = request['user'];

    return {
      id: user.sub,
      email: user.email,
    };
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Обновление пары токенов' })  // ← ДОБАВИТЬ
  @ApiOkResponse({ description: 'Новые токены установлены в cookies' })  // ← ДОБАВИТЬ
  @ApiUnauthorizedResponse({ description: 'Refresh токен отсутствует или невалиден' })  // ← ДОБАВИТЬ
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
  @ApiOperation({ summary: 'Выход из текущей сессии' })  // ← ДОБАВИТЬ
  @ApiCookieAuth('access_token')  // ← ДОБАВИТЬ
  @ApiOkResponse({ description: 'Успешный выход' })  // ← ДОБАВИТЬ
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
  @ApiOperation({ summary: 'Выход со всех устройств' })  // ← ДОБАВИТЬ
  @ApiCookieAuth('access_token')  // ← ДОБАВИТЬ
  @ApiOkResponse({ description: 'Все сессии завершены' })  // ← ДОБАВИТЬ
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
  @ApiOperation({ summary: 'Вход через Яндекс ID' })  // ← ДОБАВИТЬ
  @ApiResponse({ status: 302, description: 'Редирект на Яндекс' })  // ← ДОБАВИТЬ
  async oauthYandex(@Res() response: Response) {
    const state = Math.random().toString(36).substring(2, 22);
    
    stateStore.set(state, Date.now().toString());
    
    for (const [key, timestamp] of stateStore.entries()) {
      if (Date.now() - parseInt(timestamp) > 10 * 60 * 1000) {
        stateStore.delete(key);
      }
    }

    const url = this.authService.getYandexAuthUrl(state);
    
    return response.redirect(url);
  }

  // Эндпоинт 2: Обрабатывает возврат от Яндекса
  @Get('oauth/yandex/callback')
  @ApiOperation({ summary: 'Callback от Яндекс ID' })  // ← ДОБАВИТЬ
  @ApiResponse({ status: 302, description: 'Редирект на /auth/whoami' })  // ← ДОБАВИТЬ
  @ApiResponse({ status: 401, description: 'Невалидный или истекший state' })  // ← ДОБАВИТЬ
  async oauthYandexCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const savedTimestamp = stateStore.get(state);
    if (!savedTimestamp) {
      throw new UnauthorizedException('Invalid or expired state parameter');
    }
    stateStore.delete(state);

    const result = await this.authService.handleYandexCallback(code);

    response.cookie('access_token', result.accessToken, {
      httpOnly: true,
      sameSite: 'lax',
    });

    response.cookie('refresh_token', result.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
    });

    return response.redirect('http://localhost:4201/auth/whoami');
  }
}