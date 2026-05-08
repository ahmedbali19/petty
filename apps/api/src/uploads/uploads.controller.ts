import {
  Controller, Post, UseGuards, UseInterceptors,
  UploadedFile, UploadedFiles, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { UploadsService } from './uploads.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

const imageFilter = (_req: any, file: Express.Multer.File, cb: Function) => {
  if (/\/(jpeg|jpg|png|webp)$/.test(file.mimetype)) cb(null, true);
  else cb(new BadRequestException('Only image files are allowed'), false);
};

const storageConfig = { storage: memoryStorage(), fileFilter: imageFilter };

@ApiTags('Uploads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('avatar')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { ...storageConfig, limits: { fileSize: 5 * 1024 * 1024 } }))
  async uploadAvatar(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file provided');
    const url = await this.uploadsService.uploadFile(file, 'avatars');
    return { url };
  }

  @Post('pet-photos')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 6, { ...storageConfig, limits: { fileSize: 8 * 1024 * 1024 } }))
  async uploadPetPhotos(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException('No files provided');
    const urls = await this.uploadsService.uploadMultiple(files, 'pets');
    return { urls };
  }

  @Post('sitter-gallery')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 8, { ...storageConfig, limits: { fileSize: 8 * 1024 * 1024 } }))
  async uploadSitterGallery(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException('No files provided');
    const urls = await this.uploadsService.uploadMultiple(files, 'sitters');
    return { urls };
  }

  @Post('verification')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 3, { ...storageConfig, limits: { fileSize: 10 * 1024 * 1024 } }))
  async uploadVerification(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException('No files provided');
    const urls = await this.uploadsService.uploadMultiple(files, 'verifications');
    return { urls };
  }

  @Post('booking-photos')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 5, { ...storageConfig, limits: { fileSize: 8 * 1024 * 1024 } }))
  async uploadBookingPhotos(@UploadedFiles() files: Express.Multer.File[]) {
    if (!files?.length) throw new BadRequestException('No files provided');
    const urls = await this.uploadsService.uploadMultiple(files, 'bookings');
    return { urls };
  }
}
