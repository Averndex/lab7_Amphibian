import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn} from 'typeorm';
import { OneToMany } from 'typeorm';
import { RefreshToken } from '../auth/refresh-token.entity';
import { AmphibianItem } from '../amphibian/entities/amphibian-item.entity';

@Entity('users')
export class User {

    @PrimaryGeneratedColumn('uuid')
        id!: string;

    @Column({ unique: true })
    email!: string;

    @Column({ nullable: true })
    passwordHash!: string;

    @Column({ nullable: true, unique: true })
    vkId!: string;

    @Column({ nullable: true, unique: true })
    yandexId!: string;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;

    @DeleteDateColumn({ nullable: true })
    deletedAt!: Date | null;

    @OneToMany(() => RefreshToken, token => token.user)
    refreshTokens!: RefreshToken[];

    @OneToMany(() => AmphibianItem, (item) => item.owner)
    amphibians!: AmphibianItem[];

}