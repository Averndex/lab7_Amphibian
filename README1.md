# Сервер дней до Нового года

Простой веб-сервер на NestJS, возвращающий количество дней до 31 декабря текущего года.

## Запуск через Docker

### 1. Сборка образа
```bash
docker build -t days-to-new-year-server .
### Запуск
docker run -p 4200:3000 days-to-new-year-server
