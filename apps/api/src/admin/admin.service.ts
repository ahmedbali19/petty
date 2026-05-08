import { Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, UserRole, VerificationStatus, PayoutStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getDashboardStats() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    const startOfToday = new Date(now.setHours(0, 0, 0, 0));
    const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers, ownerCount, sitterCount, newToday, newThisWeek,
      bookingCounts, totalSitters, verifiedSitters, pendingSitters,
      revenueThisMonth, revenueLastMonth, totalRevenue,
      topCities,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: UserRole.OWNER } }),
      this.prisma.user.count({ where: { OR: [{ role: UserRole.SITTER }, { role: UserRole.BOTH }] } }),
      this.prisma.user.count({ where: { createdAt: { gte: startOfToday } } }),
      this.prisma.user.count({ where: { createdAt: { gte: startOfWeek } } }),
      this.prisma.booking.groupBy({ by: ['status'], _count: { id: true } }),
      this.prisma.sitterProfile.count(),
      this.prisma.sitterProfile.count({ where: { verificationStatus: VerificationStatus.VERIFIED } }),
      this.prisma.sitterProfile.count({ where: { verificationStatus: VerificationStatus.PENDING } }),
      this.prisma.payment.aggregate({
        where: { status: 'CAPTURED', createdAt: { gte: startOfMonth } },
        _sum: { amount: true },
      }),
      this.prisma.payment.aggregate({
        where: { status: 'CAPTURED', createdAt: { gte: startOfLastMonth, lte: endOfLastMonth } },
        _sum: { amount: true },
      }),
      this.prisma.payment.aggregate({ where: { status: 'CAPTURED' }, _sum: { amount: true } }),
      this.prisma.booking.groupBy({
        by: ['sitterId'],
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 5,
      }),
    ]);

    const bookingStatusMap = bookingCounts.reduce(
      (acc, b) => ({ ...acc, [b.status]: b._count.id }),
      {} as Record<string, number>,
    );

    const platformFeePercent = parseFloat(process.env.PLATFORM_FEE_PERCENT ?? '15') / 100;

    return {
      users: { total: totalUsers, owners: ownerCount, sitters: sitterCount, newToday, newThisWeek },
      bookings: {
        total: Object.values(bookingStatusMap).reduce((a, b) => a + b, 0),
        ...bookingStatusMap,
      },
      revenue: {
        totalCollected: totalRevenue._sum.amount || 0,
        thisMonth: revenueThisMonth._sum.amount || 0,
        lastMonth: revenueLastMonth._sum.amount || 0,
        platformFeesCollected: (totalRevenue._sum.amount || 0) * platformFeePercent,
      },
      sitters: { total: totalSitters, verified: verifiedSitters, pending: pendingSitters },
    };
  }

  async getUsers(search?: string, role?: UserRole, page = 1, limit = 20) {
    const where: any = {};
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        include: { sitterProfile: { select: { verificationStatus: true, avgRating: true, totalReviews: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { data: users, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async getUserDetail(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        sitterProfile: { include: { services: true } },
        pets: true,
        bookingsAsOwner: { take: 5, orderBy: { createdAt: 'desc' } },
        identityVerification: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async suspendUser(userId: string, reason: string) {
    return this.prisma.user.update({ where: { id: userId }, data: { isActive: false } });
  }

  async activateUser(userId: string) {
    return this.prisma.user.update({ where: { id: userId }, data: { isActive: true } });
  }

  async getVerificationQueue(status?: VerificationStatus) {
    const where = status ? { status } : {};
    return this.prisma.identityVerification.findMany({
      where,
      include: { user: { select: { id: true, fullName: true, phone: true, createdAt: true } } },
      orderBy: { submittedAt: 'asc' },
    });
  }

  async approveVerification(verificationId: string, adminId: string) {
    const verification = await this.prisma.identityVerification.findUnique({
      where: { id: verificationId },
      include: { user: true },
    });
    if (!verification) throw new NotFoundException('Verification not found');

    await this.prisma.$transaction([
      this.prisma.identityVerification.update({
        where: { id: verificationId },
        data: { status: VerificationStatus.VERIFIED, reviewedById: adminId, reviewedAt: new Date() },
      }),
      this.prisma.user.update({ where: { id: verification.userId }, data: { isVerified: true } }),
      this.prisma.sitterProfile.updateMany({
        where: { userId: verification.userId },
        data: { verificationStatus: VerificationStatus.VERIFIED },
      }),
    ]);

    await this.notificationsService.create(
      verification.userId,
      'VERIFICATION_APPROVED',
      'Vérification approuvée ✓',
      'Votre identité a été vérifiée. Votre badge de sitter vérifié est maintenant actif !',
    );

    return { success: true };
  }

  async rejectVerification(verificationId: string, adminId: string, reason: string) {
    const verification = await this.prisma.identityVerification.findUnique({
      where: { id: verificationId },
    });
    if (!verification) throw new NotFoundException();

    await this.prisma.$transaction([
      this.prisma.identityVerification.update({
        where: { id: verificationId },
        data: {
          status: VerificationStatus.REJECTED,
          reviewedById: adminId,
          reviewedAt: new Date(),
          rejectionReason: reason,
        },
      }),
      this.prisma.sitterProfile.updateMany({
        where: { userId: verification.userId },
        data: { verificationStatus: VerificationStatus.REJECTED },
      }),
    ]);

    await this.notificationsService.create(
      verification.userId,
      'VERIFICATION_REJECTED',
      'Vérification refusée',
      `Votre demande de vérification a été refusée. Raison: ${reason}`,
    );

    return { success: true };
  }

  async getBookings(status?: BookingStatus, city?: string, page = 1, limit = 20) {
    const where: any = {};
    if (status) where.status = status;
    if (city) where.sitter = { city };

    const [bookings, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        include: {
          owner: { select: { id: true, fullName: true, phone: true } },
          sitter: { include: { user: { select: { id: true, fullName: true } } } },
          service: true,
          payment: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.booking.count({ where }),
    ]);
    return { data: bookings, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async overrideBookingStatus(bookingId: string, status: BookingStatus) {
    return this.prisma.booking.update({ where: { id: bookingId }, data: { status } });
  }

  async getRevenueSummary(startDate: string, endDate: string) {
    const result = await this.prisma.payment.aggregate({
      where: {
        status: 'CAPTURED',
        createdAt: { gte: new Date(startDate), lte: new Date(endDate) },
      },
      _sum: { amount: true },
      _count: { id: true },
    });
    const platformFeePercent = parseFloat(process.env.PLATFORM_FEE_PERCENT ?? '15') / 100;
    return {
      totalRevenue: result._sum.amount || 0,
      platformFees: (result._sum.amount || 0) * platformFeePercent,
      transactionCount: result._count.id,
    };
  }

  async getPendingPayouts(page = 1, limit = 20) {
    const [payouts, total] = await Promise.all([
      this.prisma.payout.findMany({
        where: { status: PayoutStatus.PENDING },
        include: {
          booking: {
            include: {
              sitter: { include: { user: { select: { fullName: true, phone: true } } } },
            },
          },
        },
        orderBy: { scheduledFor: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.payout.count({ where: { status: PayoutStatus.PENDING } }),
    ]);
    return { data: payouts, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async processPayout(payoutId: string, bankRef: string) {
    const payout = await this.prisma.payout.findUnique({
      where: { id: payoutId },
      include: { booking: { include: { sitter: true } } },
    });
    if (!payout) throw new NotFoundException('Payout not found');

    const updated = await this.prisma.payout.update({
      where: { id: payoutId },
      data: { status: PayoutStatus.COMPLETED, bankRef, processedAt: new Date() },
    });

    if (payout.booking.sitter?.userId) {
      await this.notificationsService.create(
        payout.booking.sitter.userId,
        'PAYOUT_SENT',
        'Virement effectué',
        `Votre virement de ${payout.amount} TND a été effectué. Référence: ${bankRef}`,
        { payoutId },
      );
    }

    return updated;
  }

  async getFlaggedReviews(page = 1, limit = 20) {
    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { isFlagged: true },
        include: {
          reviewer: { select: { id: true, fullName: true } },
          reviewee: { select: { id: true, fullName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.review.count({ where: { isFlagged: true } }),
    ]);
    return { data: reviews, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async removeReview(reviewId: string) {
    return this.prisma.review.update({ where: { id: reviewId }, data: { isVisible: false } });
  }
}
