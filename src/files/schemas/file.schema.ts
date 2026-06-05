// src/files/schemas/file.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type FileDocument = File & Document;

@Schema({ timestamps: true })
export class File {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  originalName!: string;

  @Prop({ required: true })
  objectKey!: string;

  @Prop({ required: true })
  size!: number;

  @Prop({ required: true })
  mimetype!: string;

  @Prop({ required: true })
  bucket!: string;

@Prop({ default: null, type: Date })  
deletedAt?: Date | null;
  
  createdAt!: Date;
  updatedAt!: Date;
}

export const FileSchema = SchemaFactory.createForClass(File);