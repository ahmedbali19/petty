import { Controller, Get, Patch, Param, Body, Query, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { BookingStatus, UserRole, VerificationStatus } from '@prisma/client';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  getDashboard() { return this.adminService.getDashboardStats(); }

  @Get('users')
  getUsers(
    @Query('search') search?: string,
    @Query('role') role?: UserRole,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) { return this.adminService.getUsers(search, role, +page, +limit); }

  @Get('users/:id')
  getUserDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getUserDetail(id);
  }

  @Patch('users/:id/suspend')
  suspendUser(@Param('id', ParseUUIDPipe) id: string, @Body('reason') reason: string) {
    return this.adminService.suspendUser(id, reason);
  }

  @Patch('users/:id/activate')
  activateUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.activateUser(id);
  }

  @Get('verifications')
  getVerificationQueue(@Query('status') status?: VerificationStatus) {
    return this.adminService.getVerificationQueue(status);
  }

  @Patch('verifications/:id/approve')
  approveVerification(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: any) {
    return this.adminService.approveVerification(id, user.userId);
  }

  @Patch('verifications/:id/reject')
  rejectVerification(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body('reason') reason: string,
  ) { return this.adminService.rejectVerification(id, user.userId, reason); }

  @Get('bookings')
  getBookings(
    @Query('status') status?: BookingStatus,
    @Query('city') city?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) { return this.adminService.getBookings(status, city, +page, +limit); }

  @Patch('bookings/:id/status')
  overrideStatus(@Param('id', ParseUUIDPipe) id: string, @Body('status') status: BookingStatus) {
    return this.adminService.overrideBookingStatus(id, status);
  }

  @Get('revenue')
  getRevenue(@Query('startDate') startDate: string, @Query('endDate') endDate: string) {
    return this.adminService.getRevenueSummary(startDate, endDate);
  }

  @Get('payouts/pending')
  getPendingPayouts(@Query('page') page = '1', @Query('limit') limit = '20') {
    return this.adminService.getPendingPayouts(+page, +limit);
  }

  @Patch('payouts/:id/process')
  processPayout(@Param('id', ParseUUIDPipe) id: string, @Body('bankRef') bankRef: string) {
    return this.adminService.processPayout(id, bankRef);
  }

  @Get('reviews/flagged')
  getFlaggedReviews(@Query('page') page = '1', @Query('limit') limit = '20') {
    return this.adminService.getFlaggedReviews(+page, +limit);
  }

  @Patch('reviews/:id/remove')
  removeReview(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.removeReview(id);
  }
}
