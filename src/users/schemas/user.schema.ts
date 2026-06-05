import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true })
  email!: string;

  @Prop()
  passwordHash?: string;

  @Prop({ unique: true, sparse: true })
  yandexId?: string;

  @Prop({ type: Types.ObjectId, ref: 'File', default: null })
  avatarFileId?: Types.ObjectId | null;

  @Prop({ default: null })
  displayName?: string;

  @Prop({ default: null })
  bio?: string;

  @Prop({ default: null, type: Date })  // ← ВОТ ЭТО ВАЖНО! Добавить type: Date
  deletedAt?: Date | null;
  
  createdAt!: Date;
  updatedAt!: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ email: 1 });
UserSchema.index({ yandexId: 1 });
UserSchema.index({ deletedAt: 1 });