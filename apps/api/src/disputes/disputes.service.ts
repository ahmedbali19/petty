import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { DisputeStatus, BookingStatus, PaymentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class DisputesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async raise(userId: string, bookingId: string, reason: string, evidence: string[] = []) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { sitter: true },
    });

    if (!booking) throw new NotFoundException('Booking not found');

    const isSitter = booking.sitter.userId === userId;
    const isOwner = booking.ownerId === userId;
    if (!isSitter && !isOwner) throw new ForbiddenException('Not a participant');

    if (booking.status !== BookingStatus.COMPLETED) {
      throw new BadRequestException('Can only dispute completed bookings');
    }

    if (booking.completedAt) {
      const hoursSince =
        (Date.now() - new Date(booking.completedAt).getTime()) / (1000 * 60 * 60);
      if (hoursSince > 24) {
        throw new BadRequestException('Dispute window has passed (24h after completion)');
      }
    }

    const existing = await this.prisma.dispute.findUnique({ where: { bookingId } });
    if (existing) throw new ConflictException('A dispute already exists for this booking');

    const [dispute] = await this.prisma.$transaction([
      this.prisma.dispute.create({
        data: { bookingId, raisedById: userId, reason, evidence, status: DisputeStatus.OPEN },
      }),
      this.prisma.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.DISPUTED },
      }),
    ]);

    const recipientId = isOwner ? booking.sitter.userId : booking.ownerId;
    if (recipientId) {
      await this.notificationsService.create(
        recipientId,
        'DISPUTE_OPENED',
        'Litige ouvert',
        'Un litige a été ouvert sur une de vos réservations.',
        { bookingId, disputeId: dispute.id },
      );
    }

    return dispute;
  }

  async addEvidence(disputeId: string, userId: string, urls: string[]) {
    const dispute = await this.prisma.dispute.findUnique({
      where: { id: disputeId },
      include: { booking: { include: { sitter: true } } },
    });
    if (!dispute) throw new NotFoundException('Dispute not found');

    const isSitter = dispute.booking.sitter.userId === userId;
    const isOwner = dispute.booking.ownerId === userId;
    if (!isSitter && !isOwner) throw new ForbiddenException();

    if (![DisputeStatus.OPEN, DisputeStatus.UNDER_REVIEW].includes(dispute.status)) {
      throw new BadRequestException('Cannot add evidence to a resolved dispute');
    }

    return this.prisma.dispute.update({
      where: { id: disputeId },
      data: { evidence: [...dispute.evidence, ...urls] },
    });
  }

  async resolve(disputeId: string, adminId: string, resolution: string, refundPercent: number) {
    const dispute = await this.prisma.dispute.findUnique({
      where: { id: disputeId },
      include: {
        booking: {
          include: { sitter: true, payment: true },
        },
        raisedBy: true,
      },
    });
    if (!dispute) throw new NotFoundException('Dispute not found');

    const updates: any[] = [
      this.prisma.dispute.update({
        where: { id: disputeId },
        data: {
          status: DisputeStatus.RESOLVED,
          resolution,
          resolvedById: adminId,
          resolvedAt: new Date(),
        },
      }),
    ];

    if (refundPercent === 100) {
      updates.push(
        this.prisma.booking.update({
          where: { id: dispute.bookingId },
          data: { status: BookingStatus.REFUNDED },
        }),
      );
      if (dispute.booking.payment) {
        updates.push(
          this.prisma.payment.update({
            where: { id: dispute.booking.payment.id },
            data: { status: PaymentStatus.REFUNDED },
          }),
        );
      }
    } else if (refundPercent > 0) {
      updates.push(
        this.prisma.booking.update({
          where: { id: dispute.bookingId },
          data: { status: BookingStatus.COMPLETED },
        }),
      );
    }

    const [resolved] = await this.prisma.$transaction(updates);

    const notifyUserIds = [
      dispute.booking.ownerId,
      dispute.booking.sitter.userId,
    ].filter(Boolean);

    for (const uid of notifyUserIds) {
      await this.notificationsService.create(
        uid,
        'DISPUTE_RESOLVED',
        'Litige résolu',
        `Le litige a été résolu. ${refundPercent > 0 ? `Remboursement de ${refundPercent}%.` : 'Aucun remboursement accordé.'}`,
        { disputeId, bookingId: dispute.bookingId },
      );
    }

    return resolved;
  }

  async getByBooking(bookingId: string, userId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { sitter: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');

    const isSitter = booking.sitter.userId === userId;
    const isOwner = booking.ownerId === userId;
    if (!isSitter && !isOwner) throw new ForbiddenException();

    return this.prisma.dispute.findUnique({
      where: { bookingId },
      include: { raisedBy: { select: { id: true, fullName: true } } },
    });
  }

  async getUserDisputes(userId: string) {
    return this.prisma.dispute.findMany({
      where: {
        booking: {
          OR: [{ ownerId: userId }, { sitter: { userId } }],
        },
      },
      include: {
        booking: {
          select: { id: true, startDate: true, endDate: true, totalPrice: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getAll(status?: DisputeStatus, page = 1, limit = 20) {
    const where = status ? { status } : {};
    const [disputes, total] = await Promise.all([
      this.prisma.dispute.findMany({
        where,
        include: {
          raisedBy: { select: { id: true, fullName: true, phone: true } },
          booking: {
            include: {
              owner: { select: { id: true, fullName: true } },
              sitter: { include: { user: { select: { id: true, fullName: true } } } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.dispute.count({ where }),
    ]);
    return { data: disputes, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }
}
