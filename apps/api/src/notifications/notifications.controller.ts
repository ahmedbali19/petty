import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, JwtPayload } from '../auth/decorators/current-user.decorator';
import { NotificationsService } from './notifications.service';

@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  /**
   * GET /notifications
   * List paginated notifications for the current user — unread first.
   */
  @Get()
  getUserNotifications(
    @CurrentUser() user: JwtPayload,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.notificationsService.getUserNotifications(user.userId, page, limit);
  }

  /**
   * GET /notifications/unread-count
   * Return the number of unread notifications for the current user.
   */
  @Get('unread-count')
  async getUnreadCount(@CurrentUser() user: JwtPayload) {
    const count = await this.notificationsService.getUnreadCount(user.userId);
    return { count };
  }

  /**
   * PATCH /notifications/read-all
   * Mark every unread notification as read for the current user.
   * This route must be declared before /:id/read to avoid being swallowed by
   * the parameterised route.
   */
  @Patch('read-all')
  markAllAsRead(@CurrentUser() user: JwtPayload) {
    return this.notificationsService.markAllAsRead(user.userId);
  }

  /**
   * PATCH /notifications/:id/read
   * Mark a single notification as read (ownership verified in service).
   */
  @Patch(':id/read')
  markAsRead(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.notificationsService.markAsRead(user.userId, id);
  }
}
