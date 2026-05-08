import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SittersService } from './sitters.service';
import { SittersController } from './sitters.controller';

@Module({
  imports: [PrismaModule],
  controllers: [SittersController],
  providers: [SittersService],
  exports: [SittersService],
})
export class SittersModule {}
