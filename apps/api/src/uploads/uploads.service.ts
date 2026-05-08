import { Injectable, BadRequestException } from '@nestjs/common';
import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';

@Injectable()
export class UploadsService {
  private supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!,
  );

  private readonly bucket = process.env.SUPABASE_BUCKET || 'petty-uploads';

  async uploadFile(file: Express.Multer.File, folder: string): Promise<string> {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp'];
    if (!allowedExts.includes(ext)) {
      throw new BadRequestException(`File type ${ext} not allowed`);
    }

    const filename = `${folder}/${uuidv4()}${ext}`;

    const { error } = await this.supabase.storage
      .from(this.bucket)
      .upload(filename, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) throw new BadRequestException(`Upload failed: ${error.message}`);

    const { data } = this.supabase.storage.from(this.bucket).getPublicUrl(filename);
    return data.publicUrl;
  }

  async uploadMultiple(files: Express.Multer.File[], folder: string): Promise<string[]> {
    return Promise.all(files.map((f) => this.uploadFile(f, folder)));
  }

  async deleteFile(url: string): Promise<void> {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split(`/${this.bucket}/`);
    if (pathParts.length < 2) return;

    const filePath = pathParts[1];
    const { error } = await this.supabase.storage.from(this.bucket).remove([filePath]);
    if (error) console.warn(`[UPLOAD] Delete failed for ${filePath}: ${error.message}`);
  }
}
