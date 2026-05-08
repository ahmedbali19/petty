import { Controller, Get, Post, Patch, Param, Body, UseGuards, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { DisputesService } from './disputes.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole, DisputeStatus } from '@prisma/client';
import { IsArray, IsNotEmpty, IsNumber, IsOptional, IsString, IsUrl, Max, MaxLength, Min } from 'class-validator';

class RaiseDisputeDto {
  @IsNotEmpty() bookingId: string;
  @IsNotEmpty() @IsString() @MaxLength(2000) reason: string;
  @IsOptional() @IsArray() evidence?: string[];
}

class ResolveDisputeDto {
  @IsNotEmpty() @IsString() resolution: string;
  @IsNumber() @Min(0) @Max(100) refundPercent: number;
}

@ApiTags('Disputes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('disputes')
export class DisputesController {
  constructor(private readonly disputesService: DisputesService) {}

  @Post()
  raise(@CurrentUser() user: any, @Body() dto: RaiseDisputeDto) {
    return this.disputesService.raise(user.userId, dto.bookingId, dto.reason, dto.evidence);
  }

  @Get('my')
  getUserDisputes(@CurrentUser() user: any) {
    return this.disputesService.getUserDisputes(user.userId);
  }

  @Get(':bookingId/booking')
  getByBooking(@Param('bookingId', ParseUUIDPipe) bookingId: string, @CurrentUser() user: any) {
    return this.disputesService.getByBooking(bookingId, user.userId);
  }

  @Post(':id/evidence')
  addEvidence(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body('urls') urls: string[],
  ) {
    return this.disputesService.addEvidence(id, user.userId, urls);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('admin/all')
  getAll(@Query('status') status?: DisputeStatus, @Query('page') page = '1', @Query('limit') limit = '20') {
    return this.disputesService.getAll(status, +page, +limit);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @Patch(':id/resolve')
  resolve(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any, @Body() dto: ResolveDisputeDto) {
    return this.disputesService.resolve(id, user.userId, dto.resolution, dto.refundPercent);
  }
}
