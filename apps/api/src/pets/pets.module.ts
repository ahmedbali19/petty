import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PetsService } from './pets.service';
import { PetsController } from './pets.controller';

@Module({
  imports: [PrismaModule],
  controllers: [PetsController],
  providers: [PetsService],
  exports: [PetsService],
})
export class PetsModule {}
