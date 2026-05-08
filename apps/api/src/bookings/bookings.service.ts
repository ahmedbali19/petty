import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import {
  BookingStatus,
  NotificationType,
  PayoutStatus,
  VerificationStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  private readonly platformFeePercent: number;
  private readonly bookingFeePercent: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {
    // Owner pays bookingFeePercent (3%), sitter keeps (100 - platformFeePercent)% = 85%
    this.bookingFeePercent =
      parseFloat(process.env.BOOKING_FEE_PERCENT ?? '3') / 100;
    this.platformFeePercent =
      parseFloat(process.env.PLATFORM_FEE_PERCENT ?? '15') / 100;
  }

  // ─── CREATE ───────────────────────────────────────────────────────────────

  async create(ownerId: string, dto: CreateBookingDto) {
    // 1. Resolve the sitter profile by the provided sitterId (profile id)
    const sitterProfile = await this.prisma.sitterProfile.findUnique({
      where: { id: dto.sitterId },
      include: { user: { select: { id: true, fullName: true } } },
    });

    if (!sitterProfile) {
      throw new NotFoundException(`Sitter with id ${dto.sitterId} not found`);
    }

    if (sitterProfile.verificationStatus !== VerificationStatus.VERIFIED) {
      throw new BadRequestException('Sitter is not verified');
    }

    // 2. Verify service belongs to sitter and is active
    const service = await this.prisma.sitterService.findUnique({
      where: { id: dto.serviceId },
    });

    if (!service || service.sitterId !== sitterProfile.id) {
      throw new NotFoundException(
        `Service ${dto.serviceId} not found for this sitter`,
      );
    }

    if (!service.isActive) {
      throw new BadRequestException('This service is not currently available');
    }

    // 3. Verify all pets belong to the owner
    const pets = await this.prisma.pet.findMany({
      where: { id: { in: dto.petIds }, ownerId, isActive: true },
    });

    if (pets.length !== dto.petIds.length) {
      throw new BadRequestException(
        'One or more pets not found or do not belong to you',
      );
    }

    // 4. Build date range array
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    if (startDate >= endDate) {
      throw new BadRequestException('endDate must be after startDate');
    }

    const dateDiffs = Math.round(
      (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24),
    );

    const allDates: Date[] = [];
    const cursor = new Date(startDate);
    while (cursor < endDate) {
      allDates.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }

    // 5a. Check for existing CONFIRMED / IN_PROGRESS bookings that overlap
    const overlapping = await this.prisma.booking.findFirst({
      where: {
        sitterId: sitterProfile.id,
        status: { in: [BookingStatus.CONFIRMED, BookingStatus.IN_PROGRESS] },
        AND: [
          { startDate: { lt: endDate } },
          { endDate: { gt: startDate } },
        ],
      },
    });

    if (overlapping) {
      throw new ConflictException(
        'Sitter already has a confirmed booking that overlaps with the requested dates',
      );
    }

    // 5b. Check SitterAvailability records where isAvailable = false
    const blockedDates = await this.prisma.sitterAvailability.findFirst({
      where: {
        sitterId: sitterProfile.id,
        date: { in: allDates },
        isAvailable: false,
      },
    });

    if (blockedDates) {
      throw new ConflictException(
        'Sitter has marked one or more of the requested dates as unavailable',
      );
    }

    // 6. Calculate pricing
    const numNights = dateDiffs; // nights = endDate - startDate
    const numPets = dto.petIds.length;

    const totalPrice =
      service.pricePerUnit * numNights +
      service.additionalPetPrice * Math.max(numPets - 1, 0) * numNights;

    // platformFee here is what the owner pays (booking fee = 3%)
    const platformFee = parseFloat(
      (totalPrice * this.bookingFeePercent).toFixed(3),
    );

    // Sitter receives 85% of the total price
    const sitterPayout = parseFloat(
      (totalPrice * (1 - this.platformFeePercent)).toFixed(3),
    );

    // 7. Create booking + booking pets in a transaction
    const booking = await this.prisma.$transaction(async (tx) => {
      const newBooking = await tx.booking.create({
        data: {
          ownerId,
          sitterId: sitterProfile.id,
          serviceId: service.id,
          status: BookingStatus.PENDING,
          startDate,
          endDate,
          totalPrice,
          platformFee,
          sitterPayout,
          ownerMessage: dto.ownerMessage,
          pets: {
            create: dto.petIds.map((petId) => ({ petId })),
          },
        },
        include: {
          pets: { include: { pet: true } },
          service: true,
          owner: { select: { id: true, fullName: true } },
          sitter: { include: { user: { select: { id: true, fullName: true } } } },
        },
      });

      return newBooking;
    });

    // 8. Notify sitter of new booking request
    await this.notificationsService.create({
      userId: sitterProfile.user.id,
      type: NotificationType.BOOKING_REQUEST,
      title: 'New Booking Request',
      body: `You have a new booking request from ${booking.owner.fullName}`,
      data: { bookingId: booking.id },
    });

    return booking;
  }

  // ─── FIND OWNER BOOKINGS ──────────────────────────────────────────────────

  async findOwnerBookings(
    ownerId: string,
    status?: BookingStatus,
    page = 1,
    limit = 10,
  ) {
    const skip = (page - 1) * limit;

    const where = {
      ownerId,
      ...(status && { status }),
    };

    const [bookings, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          sitter: {
            include: {
              user: { select: { id: true, fullName: true, avatarUrl: true } },
            },
          },
          service: true,
          pets: { include: { pet: true } },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return {
      data: bookings,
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

  // ─── FIND SITTER BOOKINGS ─────────────────────────────────────────────────

  async findSitterBookings(
    userId: string,
    status?: BookingStatus,
    page = 1,
    limit = 10,
  ) {
    const sitterProfile = await this.prisma.sitterProfile.findUnique({
      where: { userId },
    });

    if (!sitterProfile) {
      throw new NotFoundException('Sitter profile not found for this user');
    }

    const skip = (page - 1) * limit;

    const where = {
      sitterId: sitterProfile.id,
      ...(status && { status }),
    };

    const [bookings, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          owner: { select: { id: true, fullName: true, avatarUrl: true } },
          service: true,
          pets: { include: { pet: true } },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return {
      data: bookings,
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

  // ─── FIND BY ID ───────────────────────────────────────────────────────────

  async findById(id: string, userId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, fullName: true, avatarUrl: true, phone: true } },
        sitter: {
          include: {
            user: { select: { id: true, fullName: true, avatarUrl: true, phone: true } },
          },
        },
        service: true,
        pets: { include: { pet: true } },
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            sender: { select: { id: true, fullName: true, avatarUrl: true } },
          },
        },
        payment: true,
        review: true,
        photos: { orderBy: { uploadedAt: 'asc' } },
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking ${id} not found`);
    }

    // Only the owner or the sitter's user can view this booking
    const isSitterUser = booking.sitter.userId === userId;
    const isOwner = booking.ownerId === userId;

    if (!isOwner && !isSitterUser) {
      throw new ForbiddenException('You do not have access to this booking');
    }

    return booking;
  }

  // ─── ACCEPT BOOKING ───────────────────────────────────────────────────────

  async acceptBooking(bookingId: string, userId: string) {
    const booking = await this._getSitterBookingOrThrow(
      bookingId,
      userId,
      [BookingStatus.PENDING],
      'accept',
    );

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.CONFIRMED,
        confirmedAt: new Date(),
      },
      include: {
        owner: { select: { id: true, fullName: true } },
        sitter: { include: { user: { select: { id: true, fullName: true } } } },
        service: true,
        pets: { include: { pet: true } },
      },
    });

    await this.notificationsService.create({
      userId: booking.ownerId,
      type: NotificationType.BOOKING_CONFIRMED,
      title: 'Booking Confirmed!',
      body: `Your booking with ${updated.sitter.user.fullName} has been confirmed.`,
      data: { bookingId: updated.id },
    });

    return updated;
  }

  // ─── DECLINE BOOKING ──────────────────────────────────────────────────────

  async declineBooking(bookingId: string, userId: string, reason?: string) {
    const booking = await this._getSitterBookingOrThrow(
      bookingId,
      userId,
      [BookingStatus.PENDING],
      'decline',
    );

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.CANCELLED,
        cancelReason: reason,
        cancelledById: userId,
      },
    });

    await this.notificationsService.create({
      userId: booking.ownerId,
      type: NotificationType.BOOKING_DECLINED,
      title: 'Booking Declined',
      body: `Unfortunately your booking request was declined.${reason ? ` Reason: ${reason}` : ''}`,
      data: { bookingId: updated.id, reason },
    });

    return updated;
  }

  // ─── CANCEL BOOKING ───────────────────────────────────────────────────────

  async cancelBooking(bookingId: string, userId: string, reason: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        sitter: { include: { user: { select: { id: true, fullName: true } } } },
        owner: { select: { id: true, fullName: true } },
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking ${bookingId} not found`);
    }

    const isOwner = booking.ownerId === userId;
    const isSitter = booking.sitter.userId === userId;

    if (!isOwner && !isSitter) {
      throw new ForbiddenException('You are not a participant in this booking');
    }

    const cancellableStatuses = [
      BookingStatus.PENDING,
      BookingStatus.CONFIRMED,
    ];

    if (!cancellableStatuses.includes(booking.status)) {
      throw new BadRequestException(
        `Cannot cancel a booking with status ${booking.status}`,
      );
    }

    // Policy note: owner cancelling within 48h of startDate — no refund
    let policyNote: string | undefined;
    if (isOwner && booking.status === BookingStatus.CONFIRMED) {
      const hoursUntilStart =
        (booking.startDate.getTime() - Date.now()) / (1000 * 60 * 60);
      if (hoursUntilStart < 48) {
        policyNote =
          'Cancellation within 48 hours of service start: no refund policy applies.';
      }
    }

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.CANCELLED,
        cancelReason: reason,
        cancelledById: userId,
      },
    });

    // Notify the other party
    const notifyUserId = isOwner ? booking.sitter.user.id : booking.ownerId;
    const cancellerName = isOwner
      ? booking.owner.fullName
      : booking.sitter.user.fullName;

    await this.notificationsService.create({
      userId: notifyUserId,
      type: NotificationType.BOOKING_CANCELLED,
      title: 'Booking Cancelled',
      body: `${cancellerName} has cancelled the booking. Reason: ${reason}`,
      data: { bookingId: updated.id, reason, cancelledBy: userId, policyNote },
    });

    return { booking: updated, policyNote };
  }

  // ─── START SERVICE ────────────────────────────────────────────────────────

  async startService(bookingId: string, userId: string) {
    const booking = await this._getSitterBookingOrThrow(
      bookingId,
      userId,
      [BookingStatus.CONFIRMED],
      'start',
    );

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.IN_PROGRESS,
        startedAt: new Date(),
      },
    });

    await this.notificationsService.create({
      userId: booking.ownerId,
      type: NotificationType.BOOKING_STARTED,
      title: 'Service Started',
      body: 'Your pet\'s service has started! The sitter is now taking care of your pet(s).',
      data: { bookingId: updated.id },
    });

    return updated;
  }

  // ─── COMPLETE SERVICE ─────────────────────────────────────────────────────

  async completeService(bookingId: string, userId: string) {
    const booking = await this._getSitterBookingOrThrow(
      bookingId,
      userId,
      [BookingStatus.IN_PROGRESS],
      'complete',
    );

    const completedAt = new Date();

    // Schedule payout for next Monday
    const scheduledFor = this._nextMonday(completedAt);

    const updated = await this.prisma.$transaction(async (tx) => {
      const completedBooking = await tx.booking.update({
        where: { id: bookingId },
        data: {
          status: BookingStatus.COMPLETED,
          completedAt,
        },
        include: {
          sitter: { select: { id: true, userId: true } },
        },
      });

      // Create a payout record for the sitter
      await tx.payout.create({
        data: {
          sitterId: completedBooking.sitter.id,
          bookingId: completedBooking.id,
          amount: completedBooking.sitterPayout,
          status: PayoutStatus.PENDING,
          scheduledFor,
        },
      });

      return completedBooking;
    });

    await this.notificationsService.create({
      userId: booking.ownerId,
      type: NotificationType.BOOKING_COMPLETED,
      title: 'Service Completed',
      body: 'Your pet\'s service is complete! We hope everything went great — please leave a review for your sitter.',
      data: { bookingId: updated.id, promptReview: true },
    });

    return updated;
  }

  // ─── UPLOAD SERVICE PHOTO ─────────────────────────────────────────────────

  async uploadServicePhoto(
    bookingId: string,
    userId: string,
    url: string,
    caption?: string,
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        sitter: { include: { user: { select: { id: true } } } },
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking ${bookingId} not found`);
    }

    if (booking.sitter.user.id !== userId) {
      throw new ForbiddenException('Only the sitter can upload service photos');
    }

    const allowedStatuses = [
      BookingStatus.IN_PROGRESS,
      BookingStatus.COMPLETED,
    ];

    if (!allowedStatuses.includes(booking.status)) {
      throw new BadRequestException(
        `Cannot upload photos for a booking with status ${booking.status}`,
      );
    }

    const photo = await this.prisma.bookingPhoto.create({
      data: { bookingId, url, caption },
    });

    await this.notificationsService.create({
      userId: booking.ownerId,
      type: NotificationType.BOOKING_STARTED, // reusing closest notification type for "new photo"
      title: 'New Photo from Your Sitter',
      body: caption
        ? `Your sitter shared a new photo: "${caption}"`
        : 'Your sitter has shared a new photo of your pet(s)!',
      data: { bookingId, photoId: photo.id, photoUrl: url },
    });

    return photo;
  }

  // ─── BOOKING STATS ────────────────────────────────────────────────────────

  async getBookingStats(userId: string, role: 'owner' | 'sitter') {
    if (role === 'owner') {
      const [total, completed, cancelled, spentAgg] = await Promise.all([
        this.prisma.booking.count({ where: { ownerId: userId } }),
        this.prisma.booking.count({
          where: { ownerId: userId, status: BookingStatus.COMPLETED },
        }),
        this.prisma.booking.count({
          where: { ownerId: userId, status: BookingStatus.CANCELLED },
        }),
        this.prisma.booking.aggregate({
          where: { ownerId: userId, status: BookingStatus.COMPLETED },
          _sum: { totalPrice: true },
        }),
      ]);

      return {
        role: 'owner',
        totalBookings: total,
        completedBookings: completed,
        cancelledBookings: cancelled,
        totalSpent: spentAgg._sum.totalPrice ?? 0,
      };
    }

    // Sitter stats
    const sitterProfile = await this.prisma.sitterProfile.findUnique({
      where: { userId },
    });

    if (!sitterProfile) {
      throw new NotFoundException('Sitter profile not found');
    }

    const [total, completed, earnedAgg] = await Promise.all([
      this.prisma.booking.count({ where: { sitterId: sitterProfile.id } }),
      this.prisma.booking.count({
        where: { sitterId: sitterProfile.id, status: BookingStatus.COMPLETED },
      }),
      this.prisma.booking.aggregate({
        where: {
          sitterId: sitterProfile.id,
          status: BookingStatus.COMPLETED,
        },
        _sum: { sitterPayout: true },
      }),
    ]);

    return {
      role: 'sitter',
      totalBookings: total,
      completedBookings: completed,
      totalEarned: earnedAgg._sum.sitterPayout ?? 0,
      avgRating: sitterProfile.avgRating,
    };
  }

  // ─── PRIVATE HELPERS ──────────────────────────────────────────────────────

  /**
   * Fetches a booking and verifies that:
   *   1. It exists
   *   2. The requesting user is the sitter for that booking
   *   3. The booking status is one of the allowed statuses
   */
  private async _getSitterBookingOrThrow(
    bookingId: string,
    userId: string,
    allowedStatuses: BookingStatus[],
    action: string,
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        sitter: { include: { user: { select: { id: true } } } },
        owner: { select: { id: true, fullName: true } },
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking ${bookingId} not found`);
    }

    if (booking.sitter.user.id !== userId) {
      throw new ForbiddenException(`Only the sitter can ${action} this booking`);
    }

    if (!allowedStatuses.includes(booking.status)) {
      throw new BadRequestException(
        `Cannot ${action} a booking with status ${booking.status}. ` +
          `Allowed statuses: ${allowedStatuses.join(', ')}`,
      );
    }

    return booking;
  }

  /** Returns the next Monday at 09:00 UTC relative to a given date. */
  private _nextMonday(from: Date): Date {
    const d = new Date(from);
    const dayOfWeek = d.getUTCDay(); // 0=Sun, 1=Mon, …, 6=Sat
    const daysUntilMonday = dayOfWeek === 1 ? 7 : (8 - dayOfWeek) % 7;
    d.setUTCDate(d.getUTCDate() + daysUntilMonday);
    d.setUTCHours(9, 0, 0, 0);
    return d;
  }
}
