import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // ============================================
  // SWAGGER UI - ТОЛЬКО ДЛЯ РАЗРАБОТКИ
  // ============================================
  const isDevelopment = process.env.NODE_ENV !== 'production';
  
  if (isDevelopment) {
    const config = new DocumentBuilder()
      .setTitle('Amphibian Shop API')
      .setDescription(`
        ## 🐸 Документация API для управления амфибиями
        
        ### Возможности:
        - Регистрация и вход (JWT в HttpOnly cookies)
        - Вход через Яндекс ID (OAuth 2.0)
        - CRUD операции с амфибиями
        - Пагинация и Soft Delete
        - Logout / Logout-all
        - 📁 Загрузка файлов в MinIO
        - 👤 Управление профилем с аватаром
        
        ### 🔐 Как тестировать защищенные эндпоинты:
        1. Выполните запрос \`POST /auth/login\` или \`GET /auth/oauth/yandex\`
        2. Swagger автоматически подхватит cookies из браузера
        3. После этого все защищенные эндпоинты будут доступны
        
        ### 📁 Загрузка файлов:
        1. Авторизуйтесь
        2. Перейдите в раздел \`files\` → \`POST /files\`
        3. Выберите файл и нажмите Execute
        4. Сохраните полученный \`id\`
        5. Используйте \`GET /files/{id}\` для скачивания
      `)
      .setVersion('3.0')
      .setContact('Автор', 'https://github.com/your-repo', 'your-email@example.com')
      .setLicense('UNLICENSED', 'https://opensource.org/licenses/UNLICENSED')
      
      // Добавляем теги для группировки эндпоинтов
      .addTag('auth', 'Аутентификация и управление сессиями')
      .addTag('amphibian', 'CRUD операции с амфибиями')
      .addTag('files', '📁 Загрузка и скачивание файлов (MinIO)')
      .addTag('profile', '👤 Управление профилем пользователя')
      .addTag('app', 'Общие эндпоинты')
      
      // Настраиваем схему безопасности
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT токен (Access Token). Обычно передается в HttpOnly cookies, но для тестов можно вставить сюда.',
        },
        'access-token',
      )
      .addCookieAuth('access_token', {
        type: 'apiKey',
        in: 'cookie',
        name: 'access_token',
        description: 'Access токен хранится в HttpOnly cookies. Swagger автоматически подхватит его после логина.',
      })
      .build();
      
    const document = SwaggerModule.createDocument(app, config);
    
    // Настраиваем UI
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        tryItOutEnabled: true,
        displayRequestDuration: true,
        filter: true,
        showExtensions: true,
        showCommonExtensions: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
      },
      customCss: `
        .swagger-ui .topbar { background-color: #2c3e50; }
        .swagger-ui .topbar .download-url-wrapper { display: none; }
      `,
      customSiteTitle: 'Amphibian Shop API Docs',
      customfavIcon: 'https://nestjs.com/img/favicon.ico',
    });
    
    console.log('📚 Swagger UI доступен по адресу: http://localhost:4201/api/docs');
  }


  await app.listen(process.env.PORT ?? 4201);
  console.log(`🚀 Сервер запущен на порту ${process.env.PORT ?? 4201}`);

  
}
bootstrap();