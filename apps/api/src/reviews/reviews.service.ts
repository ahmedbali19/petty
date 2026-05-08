import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

export class CreateReviewDto {
  bookingId: string;
  overallRating: number;
  communicationRating?: number;
  reliabilityRating?: number;
  careRating?: number;
  valueRating?: number;
  textReview?: string;
}

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(reviewerId: string, dto: CreateReviewDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: { sitter: true },
    });

    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== 'COMPLETED') {
      throw new BadRequestException('Booking must be completed before reviewing');
    }

    const isSitter = booking.sitter.userId === reviewerId;
    const isOwner = booking.ownerId === reviewerId;
    if (!isSitter && !isOwner) throw new ForbiddenException('Not a participant');

    const revieweeId = isOwner ? booking.sitter.userId : booking.ownerId;
    const reviewerRole = isOwner ? UserRole.OWNER : UserRole.SITTER;

    const existing = await this.prisma.review.findFirst({
      where: { bookingId: dto.bookingId, reviewerId },
    });
    if (existing) throw new ConflictException('You have already reviewed this booking');

    const review = await this.prisma.review.create({
      data: {
        bookingId: dto.bookingId,
        reviewerId,
        revieweeId,
        reviewerRole,
        overallRating: dto.overallRating,
        communicationRating: dto.communicationRating,
        reliabilityRating: dto.reliabilityRating,
        careRating: dto.careRating,
        valueRating: dto.valueRating,
        textReview: dto.textReview,
        isVisible: false,
      },
    });

    // Check if both parties have reviewed — if so, publish both
    const reviews = await this.prisma.review.findMany({ where: { bookingId: dto.bookingId } });
    if (reviews.length === 2) {
      await this.prisma.review.updateMany({
        where: { bookingId: dto.bookingId },
        data: { isVisible: true, publishedAt: new Date() },
      });
      await this.updateSitterRating(booking.sitterId);
    }

    if (revieweeId) {
      await this.notificationsService.create(
        revieweeId,
        'NEW_REVIEW',
        'Nouvel avis reçu',
        'Vous avez reçu un nouvel avis sur une réservation.',
        { bookingId: dto.bookingId },
      );
    }

    return review;
  }

  private async updateSitterRating(sitterId: string) {
    const result = await this.prisma.review.aggregate({
      where: {
        booking: { sitterId },
        reviewerRole: UserRole.OWNER,
        isVisible: true,
      },
      _avg: { overallRating: true },
      _count: { id: true },
    });

    await this.prisma.sitterProfile.update({
      where: { id: sitterId },
      data: {
        avgRating: result._avg.overallRating ?? 0,
        totalReviews: result._count.id,
      },
    });
  }

  async getSitterReviews(sitterId: string, page = 1, limit = 10) {
    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { booking: { sitterId }, reviewerRole: UserRole.OWNER, isVisible: true },
        include: {
          reviewer: { select: { id: true, fullName: true, avatarUrl: true } },
        },
        orderBy: { publishedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.review.count({
        where: { booking: { sitterId }, reviewerRole: UserRole.OWNER, isVisible: true },
      }),
    ]);
    return { data: reviews, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async getSitterRatingBreakdown(sitterId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { booking: { sitterId }, reviewerRole: UserRole.OWNER, isVisible: true },
      select: {
        overallRating: true,
        communicationRating: true,
        reliabilityRating: true,
        careRating: true,
        valueRating: true,
      },
    });

    const count = reviews.length;
    if (count === 0) return { count: 0, distribution: {}, averages: {} };

    const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach((r) => {
      const star = Math.round(r.overallRating);
      distribution[star] = (distribution[star] || 0) + 1;
    });

    const avg = (key: keyof typeof reviews[0]) =>
      reviews.reduce((s, r) => s + ((r[key] as number) || 0), 0) / count;

    return {
      count,
      distribution,
      averages: {
        overall: avg('overallRating'),
        communication: avg('communicationRating'),
        reliability: avg('reliabilityRating'),
        care: avg('careRating'),
        value: avg('valueRating'),
      },
    };
  }

  async getBookingReview(bookingId: string, userId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { sitter: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    const isSitter = booking.sitter.userId === userId;
    const isOwner = booking.ownerId === userId;
    if (!isSitter && !isOwner) throw new ForbiddenException();

    return this.prisma.review.findFirst({
      where: { bookingId, reviewerId: userId },
    });
  }

  async flagReview(reviewId: string) {
    return this.prisma.review.update({ where: { id: reviewId }, data: { isFlagged: true } });
  }

  async publishPendingReviews() {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const result = await this.prisma.review.updateMany({
      where: { isVisible: false, createdAt: { lt: sevenDaysAgo } },
      data: { isVisible: true, publishedAt: new Date() },
    });

    // Update sitter ratings for affected bookings
    const affected = await this.prisma.review.findMany({
      where: { isVisible: true, publishedAt: { gte: new Date(Date.now() - 60000) } },
      select: { booking: { select: { sitterId: true } } },
    });

    const sitterIds = [...new Set(affected.map((r) => r.booking.sitterId))];
    await Promise.all(sitterIds.map((id) => this.updateSitterRating(id)));

    return result;
  }
}
