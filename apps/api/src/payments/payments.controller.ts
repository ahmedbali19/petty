import { Controller, Post, Get, Body, Param, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { IsEnum, IsUUID } from 'class-validator';
import { PaymentMethod } from '@prisma/client';

class InitiatePaymentDto {
  @IsUUID() bookingId: string;
  @IsEnum(PaymentMethod) method: PaymentMethod;
}

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('initiate')
  @ApiOperation({ summary: 'Initiate payment for a confirmed booking' })
  initiate(@CurrentUser() user: any, @Body() dto: InitiatePaymentDto) {
    return this.paymentsService.initiatePayment(dto.bookingId, user.userId, dto.method);
  }

  @Post('webhook/konnect')
  @ApiOperation({ summary: 'Konnect payment webhook' })
  konnectWebhook(@Body() payload: any) {
    return this.paymentsService.handleKonnectWebhook(payload);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('booking/:bookingId')
  getByBooking(@Param('bookingId', ParseUUIDPipe) bookingId: string, @CurrentUser() user: any) {
    return this.paymentsService.getPaymentByBooking(bookingId, user.userId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('payouts/booking/:bookingId')
  getPayoutByBooking(@Param('bookingId', ParseUUIDPipe) bookingId: string) {
    return this.paymentsService.getPayoutByBooking(bookingId);
  }
}
