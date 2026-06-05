import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AmphibianDocument = Amphibian & Document;

@Schema({ timestamps: true })
export class Amphibian {
  @Prop({ required: true, maxlength: 100 })
  name!: string;

  @Prop({ required: true, maxlength: 100 })
  species!: string;

  @Prop({ type: String, default: null })
  description?: string | null;

  @Prop({ required: true, type: Number, min: 0 })
  price!: number;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  ownerId!: Types.ObjectId;

@Prop({ default: null, type: Date })  // ← type: Date уже есть
deletedAt?: Date | null;
  
  createdAt!: Date;
  updatedAt!: Date;
}

export const AmphibianSchema = SchemaFactory.createForClass(Amphibian);

AmphibianSchema.index({ ownerId: 1 });
AmphibianSchema.index({ name: 1 });
AmphibianSchema.index({ deletedAt: 1 });