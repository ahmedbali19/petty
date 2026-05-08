import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Bookings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a booking request' })
  create(@CurrentUser() user: any, @Body() dto: CreateBookingDto) {
    return this.bookingsService.create(user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: "Get owner's bookings" })
  findOwnerBookings(
    @CurrentUser() user: any,
    @Query('status') status?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.bookingsService.findOwnerBookings(user.userId, status, +page, +limit);
  }

  @Get('sitter')
  @ApiOperation({ summary: "Get sitter's bookings" })
  findSitterBookings(
    @CurrentUser() user: any,
    @Query('status') status?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.bookingsService.findSitterBookings(user.userId, status, +page, +limit);
  }

  @Get('stats')
  getStats(@CurrentUser() user: any) {
    return this.bookingsService.getBookingStats(user.userId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.findById(id, user.userId);
  }

  @Patch(':id/accept')
  accept(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.acceptBooking(id, user.userId);
  }

  @Patch(':id/decline')
  decline(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body('reason') reason?: string,
  ) {
    return this.bookingsService.declineBooking(id, user.userId, reason);
  }

  @Patch(':id/cancel')
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body('reason') reason: string,
  ) {
    return this.bookingsService.cancelBooking(id, user.userId, reason);
  }

  @Patch(':id/start')
  start(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.startService(id, user.userId);
  }

  @Patch(':id/complete')
  complete(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.bookingsService.completeService(id, user.userId);
  }

  @Post(':id/photos')
  uploadPhoto(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body('url') url: string,
    @Body('caption') caption?: string,
  ) {
    return this.bookingsService.uploadServicePhoto(id, user.userId, url, caption);
  }
}
