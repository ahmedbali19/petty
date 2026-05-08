import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { SittersService } from './sitters.service';
import { SearchSittersDto } from './dto/search-sitters.dto';
import {
  CreateSitterProfileDto,
  UpdateSitterProfileDto,
} from './dto/create-sitter-profile.dto';
import { CreateServiceDto, UpdateServiceDto } from './dto/create-service.dto';

class SetAvailabilityDto {
  dates: { date: string; isAvailable: boolean }[];
}

@Controller('sitters')
export class SittersController {
  constructor(private readonly sittersService: SittersService) {}

  // ─── Public endpoints ───────────────────────────────────────────────────────

  @Get('search')
  @HttpCode(HttpStatus.OK)
  async search(@Query() query: SearchSittersDto) {
    return this.sittersService.search(query);
  }

  @Get('top')
  @HttpCode(HttpStatus.OK)
  async getTopSitters(@Query('city') city: string) {
    return this.sittersService.getTopSitters(city ?? '');
  }

  @Get('availability/:sitterId')
  @HttpCode(HttpStatus.OK)
  async getAvailability(
    @Param('sitterId') sitterId: string,
    @Query('month') month: string,
    @Query('year') year: string,
  ) {
    return this.sittersService.getAvailability(
      sitterId,
      parseInt(month, 10),
      parseInt(year, 10),
    );
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findById(@Param('id') id: string) {
    return this.sittersService.findById(id);
  }

  // ─── Protected endpoints ────────────────────────────────────────────────────

  @Post('profile')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async createProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateSitterProfileDto,
  ) {
    return this.sittersService.createProfile(user.userId, dto);
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async updateProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateSitterProfileDto,
  ) {
    return this.sittersService.updateProfile(user.userId, dto);
  }

  @Post('services')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  async addService(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateServiceDto,
  ) {
    return this.sittersService.addService(user.userId, dto);
  }

  @Patch('services/:serviceId')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async updateService(
    @CurrentUser() user: JwtPayload,
    @Param('serviceId') serviceId: string,
    @Body() dto: UpdateServiceDto,
  ) {
    return this.sittersService.updateService(user.userId, serviceId, dto);
  }

  @Post('availability')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async setAvailability(
    @CurrentUser() user: JwtPayload,
    @Body() body: SetAvailabilityDto,
  ) {
    return this.sittersService.setAvailability(user.userId, body.dates);
  }
}
