import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { YandexStrategy } from './strategies/yandex.strategy';
import { OAuthProfile } from './strategies/oauth-strategy.interface';
import { CacheService } from '../common/cache/cache.service';
import { User, UserDocument } from '../users/schemas/user.schema';
import { RefreshToken, RefreshTokenDocument } from './schemas/refresh-token.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(RefreshToken.name) private refreshTokenModel: Model<RefreshTokenDocument>,
    private readonly yandexStrategy: YandexStrategy,
    private readonly cacheService: CacheService,
  ) {}

  async register(registerDto: RegisterDto): Promise<{ id: string; email: string; createdAt: Date }> {
    const existingUser = await this.userModel.findOne({
      email: registerDto.email,
      deletedAt: null
    }).exec();

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(registerDto.password, 10);
    const user = new this.userModel({
      email: registerDto.email,
      passwordHash,
    });
    const savedUser = await user.save();
    
    return {
      id: savedUser._id.toString(),
      email: savedUser.email,
      createdAt: savedUser.createdAt,
    };
  }

  async login(loginDto: LoginDto): Promise<{
    user: { id: string; email: string };
    accessToken: string;
    refreshToken: string;
  }> {
    const user = await this.userModel.findOne({
      email: loginDto.email,
      deletedAt: null
    }).exec();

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

    const tokens = await this.generateAuthTokens(user);

    return {
      user: {
        id: user._id.toString(),
        email: user.email,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  async refresh(refreshToken: string | undefined): Promise<{
    user: { id: string; email: string };
    accessToken: string;
  }> {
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

    // Находим все токены
    const tokens = await this.refreshTokenModel.find().exec();
    
    let matchedToken: RefreshTokenDocument | null = null;
    let userId: string | null = null;

    // Ищем совпадающий токен
    for (const token of tokens) {
      const isMatch = await bcrypt.compare(refreshToken, token.tokenHash);
      if (isMatch && !token.isRevoked && token.expiresAt > new Date()) {
        matchedToken = token;
        userId = token.userId.toString();
        break;
      }
    }

    if (!matchedToken || !userId) {
      throw new UnauthorizedException('Refresh token not found or expired');
    }

    // Находим пользователя по userId
    const user = await this.userModel.findById(userId).exec();
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const jti = Date.now().toString(36) + Math.random().toString(36).substring(2, 15);
    const newAccessToken = jwt.sign(
      { sub: user._id.toString(), email: user.email, jti },
      process.env.JWT_ACCESS_SECRET as string,
      { expiresIn: process.env.JWT_ACCESS_EXPIRATION as string } as jwt.SignOptions,
    );

    const accessTtl = 15 * 60;
    await this.cacheService.set(`auth:access:${user._id}:${jti}`, 'valid', accessTtl);

    return {
      user: {
        id: user._id.toString(),
        email: user.email,
      },
      accessToken: newAccessToken,
    };
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token missing');
    }

    const tokens = await this.refreshTokenModel.find().exec();
    
    let matchedToken: RefreshTokenDocument | null = null;
    let userId: string | null = null;

    for (const token of tokens) {
      const isMatch = await bcrypt.compare(refreshToken, token.tokenHash);
      if (isMatch) {
        matchedToken = token;
        userId = token.userId.toString();
        break;
      }
    }

    if (!matchedToken || !userId) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    await this.refreshTokenModel.deleteOne({ _id: matchedToken._id });
    await this.cacheService.delByPattern(`auth:access:${userId}:*`);
  }

  async logoutAll(userId: string): Promise<{ message: string }> {
    await this.refreshTokenModel.deleteMany({ userId: new Types.ObjectId(userId) });
    await this.cacheService.delByPattern(`auth:access:${userId}:*`);
    return { message: 'All sessions have been terminated' };
  }

  getYandexAuthUrl(state: string): string {
    return this.yandexStrategy.getAuthUrl(state);
  }

  async handleYandexCallback(code: string): Promise<{
    user: UserDocument;
    accessToken: string;
    refreshToken: string;
  }> {
    const tokenData = await this.yandexStrategy.exchangeCodeForToken(code);
    const profile = await this.yandexStrategy.getUserInfo(tokenData.access_token);
    const user = await this.findOrCreateOAuthUser(profile, 'yandexId');
    return this.generateAuthTokens(user);
  }

  private async findOrCreateOAuthUser(
    profile: OAuthProfile,
    providerField: 'yandexId' | 'vkId',
  ): Promise<UserDocument> {
    let user = await this.userModel.findOne({
      [providerField]: profile.id,
      deletedAt: null
    }).exec();

    if (user) {
      return user;
    }

    if (profile.email) {
      user = await this.userModel.findOne({
        email: profile.email,
        deletedAt: null
      }).exec();

      if (user) {
        user[providerField] = profile.id;
        return await user.save();
      }
    }

    const newUser = new this.userModel({
      email: profile.email || `${profile.id}@yandex.temp`,
      passwordHash: await bcrypt.hash(Math.random().toString(36), 10),
      [providerField]: profile.id,
    });

    return await newUser.save();
  }

  async revokeAccessToken(userId: string, jti: string): Promise<void> {
    await this.cacheService.del(`auth:access:${userId}:${jti}`);
  }

  async revokeAllAccessTokens(userId: string): Promise<void> {
    await this.cacheService.delByPattern(`auth:access:${userId}:*`);
  }

  private async generateAuthTokens(user: UserDocument): Promise<{
    user: UserDocument;
    accessToken: string;
    refreshToken: string;
  }> {
    const accessSecret = process.env.JWT_ACCESS_SECRET as string;
    const refreshSecret = process.env.JWT_REFRESH_SECRET as string;
    const accessExpiration = process.env.JWT_ACCESS_EXPIRATION as string;
    const refreshExpiration = process.env.JWT_REFRESH_EXPIRATION as string;

    const jti = Date.now().toString(36) + Math.random().toString(36).substring(2, 15);
    console.log('🟢 generateAuthTokens вызван для пользователя:', user._id.toString());
    console.log('🟢 Сгенерирован JTI:', jti);

    const accessToken = jwt.sign(
      { sub: user._id.toString(), email: user.email, jti },
      accessSecret,
      { expiresIn: accessExpiration } as jwt.SignOptions,
    );

    const redisKey = `auth:access:${user._id}:${jti}`;
    console.log('🟢 Сохраняю в Redis ключ:', redisKey);
    await this.cacheService.set(redisKey, 'valid', 15 * 60);
    console.log('🟢 JTI сохранён в Redis');

    const refreshToken = jwt.sign(
      { sub: user._id.toString() },
      refreshSecret,
      { expiresIn: refreshExpiration } as jwt.SignOptions,
    );

    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);

    const refreshTokenDoc = new this.refreshTokenModel({
      userId: user._id,
      tokenHash: refreshTokenHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      isRevoked: false,
    });
    await refreshTokenDoc.save();

    return { user, accessToken, refreshToken };
  }
}