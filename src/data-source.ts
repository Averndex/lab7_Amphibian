import 'dotenv/config';
import { DataSource } from 'typeorm';
import { User } from './users/users.entity';
import { RefreshToken } from './auth/refresh-token.entity';
import { AmphibianItem } from './amphibian/entities/amphibian-item.entity';

export const AppDataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    entities: [User, RefreshToken, AmphibianItem],
    migrations: [],
    synchronize: true,  // Временно включаем auto-sync для создания таблиц
    logging: true,
});