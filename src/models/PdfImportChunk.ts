import { Schema, models, model } from "mongoose";

const PdfImportChunkSchema = new Schema({
  uploadId: { type: String, required: true },
  chunkIndex: { type: Number, required: true },
  data: { type: Buffer, required: true },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    expires: 0,
  },
});

PdfImportChunkSchema.index({ uploadId: 1, chunkIndex: 1 }, { unique: true });

export const PdfImportChunk = models.PdfImportChunk || model("PdfImportChunk", PdfImportChunkSchema);
