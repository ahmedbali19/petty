import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { MessageType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

const OFF_PLATFORM_PATTERNS = [
  /(\+?216\s?\d{2}\s?\d{3}\s?\d{3})/,
  /whatsapp/i,
  /telegram/i,
  /\b\d{8}\b/,
  /@[\w.]+\.[a-z]{2,}/i,
];

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async verifyParticipant(bookingId: string, userId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { sitter: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');

    const isSitter = booking.sitter.userId === userId;
    const isOwner = booking.ownerId === userId;
    if (!isSitter && !isOwner) throw new ForbiddenException('Not a participant in this booking');

    return { booking, isSitter, isOwner };
  }

  async getMessages(bookingId: string, userId: string, page = 1, limit = 50) {
    await this.verifyParticipant(bookingId, userId);

    const [messages, total] = await Promise.all([
      this.prisma.message.findMany({
        where: { bookingId },
        include: { sender: { select: { id: true, fullName: true, avatarUrl: true } } },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.message.count({ where: { bookingId } }),
    ]);

    // Mark messages from the other party as read
    await this.prisma.message.updateMany({
      where: { bookingId, senderId: { not: userId }, isRead: false },
      data: { isRead: true },
    });

    return { data: messages, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async sendMessage(
    bookingId: string,
    senderId: string,
    content: string,
    messageType: MessageType = MessageType.TEXT,
  ) {
    const { booking, isSitter, isOwner } = await this.verifyParticipant(bookingId, senderId);

    if (['CANCELLED', 'REFUNDED'].includes(booking.status)) {
      throw new BadRequestException('Cannot message on a cancelled booking');
    }

    // Check for off-platform contact sharing attempts
    const isFlagged = OFF_PLATFORM_PATTERNS.some((p) => p.test(content));

    const message = await this.prisma.message.create({
      data: { bookingId, senderId, content, messageType, isFlagged },
      include: { sender: { select: { id: true, fullName: true, avatarUrl: true } } },
    });

    // Notify the other participant
    const recipientId = isSitter ? booking.ownerId : booking.sitter.userId;
    if (recipientId) {
      await this.notificationsService.create(
        recipientId,
        'NEW_MESSAGE',
        'Nouveau message',
        content.length > 60 ? content.substring(0, 60) + '...' : content,
        { bookingId },
      );
    }

    return message;
  }

  async flagMessage(messageId: string) {
    return this.prisma.message.update({
      where: { id: messageId },
      data: { isFlagged: true },
    });
  }

  async getFlaggedMessages(page = 1, limit = 20) {
    const [messages, total] = await Promise.all([
      this.prisma.message.findMany({
        where: { isFlagged: true },
        include: {
          sender: { select: { id: true, fullName: true, phone: true } },
          booking: { select: { id: true, ownerId: true, sitterId: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.message.count({ where: { isFlagged: true } }),
    ]);
    return { data: messages, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }
}
