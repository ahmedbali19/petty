import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a notification record in the database.
   */
  async create(
    userId: string,
    type: NotificationType,
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ) {
    return this.prisma.notification.create({
      data: {
        userId,
        type,
        title,
        body,
        data: data ?? {},
      },
    });
  }

  /**
   * Paginated list of notifications for a user — unread first, then newest.
   */
  async getUserNotifications(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: [{ isRead: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);

    return {
      data: notifications,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  /**
   * Mark a single notification as read — verifies ownership.
   */
  async markAsRead(userId: string, notificationId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new NotFoundException(
        `Notification ${notificationId} not found or does not belong to user`,
      );
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  /**
   * Mark every unread notification for the user as read.
   */
  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  /**
   * Return count of unread notifications for the user.
   */
  async getUnreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: { userId, isRead: false },
    });
  }

  /**
   * Send an SMS message to a phone number.
   *
   * TODO: Replace console log with real Twilio integration.
   *
   * Twilio integration (commented out — install twilio package first):
   *
   * import twilio from 'twilio';
   *
   * private readonly twilioClient = twilio(
   *   process.env.TWILIO_ACCOUNT_SID,
   *   process.env.TWILIO_AUTH_TOKEN,
   * );
   *
   * async sendSms(phone: string, message: string) {
   *   await this.twilioClient.messages.create({
   *     body: message,
   *     from: process.env.TWILIO_PHONE_NUMBER,
   *     to: phone,
   *   });
   * }
   */
  async sendSms(phone: string, message: string): Promise<void> {
    this.logger.log(`[SMS] To: ${phone} | Message: ${message}`);
  }
}
