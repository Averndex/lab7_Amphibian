import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { YandexStrategy } from './strategies/yandex.strategy';
import { OAuthProfile } from './strategies/oauth-strategy.interface';


import { User } from '../users/users.entity';
import { RefreshToken } from './refresh-token.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,

    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,

    private readonly yandexStrategy: YandexStrategy,
  ) {}

  async register(registerDto: RegisterDto): Promise<{ id: string; email: string; createdAt: Date }> {
        const existingUser = await this.usersRepository.findOne({
    where: { email: registerDto.email },
    });

    if (existingUser) {
    throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(registerDto.password, 10);

    const user = this.usersRepository.create({
    email: registerDto.email,
    passwordHash,
    });

    const savedUser = await this.usersRepository.save(user);
    
    return {
    id: savedUser.id,
    email: savedUser.email,
    createdAt: savedUser.createdAt,
    };
    
    
  }

  
async login(loginDto: LoginDto): Promise<{
  user: { id: string; email: string };
  accessToken: string;
  refreshToken: string;
}> {
  const accessSecret = process.env.JWT_ACCESS_SECRET as string;
  const refreshSecret = process.env.JWT_REFRESH_SECRET as string;
  const accessExpiration = process.env.JWT_ACCESS_EXPIRATION as string;
  const refreshExpiration = process.env.JWT_REFRESH_EXPIRATION as string;
    const user = await this.usersRepository.findOne({
    where: { email: loginDto.email },
  });

  if (!user) {
    throw new UnauthorizedException('Invalid credentials');
  }

  const correctPassword = await bcrypt.compare(
    loginDto.password,
    user.passwordHash!,
  );

  if (!correctPassword) {
    throw new UnauthorizedException('Invalid credentials');
  }

  const accessToken = jwt.sign(
    { sub: user.id, email: user.email },
    accessSecret,
    { expiresIn: accessExpiration } as jwt.SignOptions
  );

  const refreshToken = jwt.sign(
    { sub: user.id },
    refreshSecret,
    { expiresIn: refreshExpiration } as jwt.SignOptions
  );

  const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

  await this.refreshTokenRepository.save({
  user,
  tokenHash: refreshTokenHash,
  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  isRevoked: false,
});

return {
  user: {
    id: user.id,
    email: user.email,
  },
  accessToken,
  refreshToken,
};
}

async refresh(refreshToken: string | undefined) {

  if (!refreshToken) {
    throw new UnauthorizedException('Refresh token missing');
  }

  let payload: any;

  try {
    payload = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET as string,
    );
  } catch (error) {
    throw new UnauthorizedException('Invalid refresh token');
  }

  // Найти все токены пользователя
  const tokens = await this.refreshTokenRepository.find({
    where: { isRevoked: false },
    relations: ['user'],
  });

  let matchedToken: RefreshToken | null = null;

  for (const token of tokens) {
    const isMatch = await bcrypt.compare(refreshToken, token.tokenHash);
    if (isMatch) {
      matchedToken = token;
      break;
    }
  }

  if (!matchedToken) {
    throw new UnauthorizedException('Refresh token not found');
  }

  const user = matchedToken.user;

  const newAccessToken = jwt.sign(
    { sub: user.id, email: user.email },
    process.env.JWT_ACCESS_SECRET as string,
    { expiresIn: process.env.JWT_ACCESS_EXPIRATION as string } as jwt.SignOptions
  );

  return {
    user: { 
      id: user.id,
      email: user.email,
    },
    accessToken: newAccessToken,
  };
}

async logout(refreshToken: string | undefined): Promise<void> {
  if (!refreshToken) {
    return;
  }

  const tokens = await this.refreshTokenRepository.find();

  for (const token of tokens) {
    const isMatch = await bcrypt.compare(refreshToken, token.tokenHash);
    if (isMatch) {
      await this.refreshTokenRepository.remove(token);
      break;
    }
  }
}


async logoutAll(userId: string): Promise<{ message: string }> {
  
  await this.refreshTokenRepository.delete({ user: { id: userId } });

  return { message: 'All sessions have been terminated' };
}

// Возвращает URL для редиректа на Яндекс
getYandexAuthUrl(state: string): string {
  return this.yandexStrategy.getAuthUrl(state);
}

// Обрабатывает callback от Яндекса
async handleYandexCallback(code: string): Promise<{
  user: User;
  accessToken: string;
  refreshToken: string;
}> {
  // 1. Получаем профиль пользователя от Яндекса
  const profile = await this.yandexStrategy.getUserFromCode(code);

  // 2. Находим или создаем пользователя в нашей БД
  const user = await this.findOrCreateOAuthUser(profile, 'yandexId');

  // 3. Генерируем JWT токены
  return this.generateAuthTokens(user);
}

// Находит существующего пользователя или создает нового
private async findOrCreateOAuthUser(
  profile: OAuthProfile,
  providerField: 'yandexId' | 'vkId',
): Promise<User> {
  // Сначала ищем по ID провайдера
  let user = await this.usersRepository.findOne({
    where: { [providerField]: profile.id },
  });

  if (user) {
    return user; // Уже есть → возвращаем
  }

  // Если есть email, ищем по email
  if (profile.email) {
    user = await this.usersRepository.findOne({
      where: { email: profile.email },
    });

    if (user) {
      // Нашли по email → связываем с провайдером
      user[providerField] = profile.id;
      return await this.usersRepository.save(user);
    }
  }

  // Создаем нового пользователя
  const newUser = this.usersRepository.create({
    email: profile.email || `${profile.id}@yandex.temp`,
    passwordHash: await bcrypt.hash(Math.random().toString(36), 10),
    [providerField]: profile.id,
  });

  return await this.usersRepository.save(newUser);
}

// Генерирует пару JWT токенов и сохраняет Refresh токен в БД
private async generateAuthTokens(user: User): Promise<{
  user: User;
  accessToken: string;
  refreshToken: string;
}> {
  const accessSecret = process.env.JWT_ACCESS_SECRET as string;
  const refreshSecret = process.env.JWT_REFRESH_SECRET as string;
  const accessExpiration = process.env.JWT_ACCESS_EXPIRATION as string;
  const refreshExpiration = process.env.JWT_REFRESH_EXPIRATION as string;

  // Создаем Access Token (15 минут жизни)
  const accessToken = jwt.sign(
    { sub: user.id, email: user.email },
    accessSecret,
    { expiresIn: accessExpiration } as jwt.SignOptions,
  );

  // Создаем Refresh Token (7 дней жизни)
  const refreshToken = jwt.sign(
    { sub: user.id },
    refreshSecret,
    { expiresIn: refreshExpiration } as jwt.SignOptions,
  );

  // Хешируем Refresh Token перед сохранением в БД
  const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

  // Сохраняем хеш Refresh Token в БД
  await this.refreshTokenRepository.save({
    user,
    tokenHash: refreshTokenHash,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    isRevoked: false,
  });

  return { user, accessToken, refreshToken };
}
}