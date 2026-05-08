import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        sitterProfile: {
          include: {
            services: { where: { isActive: true } },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    return user;
  }

  async findByPhone(phone: string) {
    const user = await this.prisma.user.findUnique({
      where: { phone },
    });

    if (!user) {
      throw new NotFoundException(`User with phone ${phone} not found`);
    }

    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    // Check email uniqueness if being updated
    if (dto.email) {
      const existing = await this.prisma.user.findFirst({
        where: {
          email: dto.email,
          NOT: { id: userId },
        },
      });

      if (existing) {
        throw new ConflictException('Email is already in use by another account');
      }
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined && { fullName: dto.fullName }),
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
      },
      select: {
        id: true,
        phone: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async updateRole(userId: string, role: UserRole) {
    await this.findById(userId);

    return this.prisma.user.update({
      where: { id: userId },
      data: { role },
    });
  }

  async getUserDashboard(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        sitterProfile: {
          select: {
            id: true,
            city: true,
            district: true,
            avgRating: true,
            totalReviews: true,
            verificationStatus: true,
            isActive: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User with id ${userId} not found`);
    }

    // Recent bookings as owner (last 5)
    const recentBookings = await this.prisma.booking.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        sitter: {
          select: {
            id: true,
            city: true,
            district: true,
            avgRating: true,
            user: {
              select: { fullName: true, avatarUrl: true },
            },
          },
        },
        service: {
          select: { serviceType: true, pricePerUnit: true, unit: true },
        },
        pets: {
          include: {
            pet: { select: { id: true, name: true, species: true, photos: true } },
          },
        },
      },
    });

    // Stats as owner
    const [totalBookings, completedBookings, activePets] = await Promise.all([
      this.prisma.booking.count({ where: { ownerId: userId } }),
      this.prisma.booking.count({
        where: { ownerId: userId, status: 'COMPLETED' },
      }),
      this.prisma.pet.count({ where: { ownerId: userId, isActive: true } }),
    ]);

    // Stats as sitter (if applicable)
    let sitterStats: {
      totalEarnings: number;
      completedAsHost: number;
      pendingRequests: number;
    } | null = null;

    if (user.sitterProfile) {
      const sitterId = user.sitterProfile.id;
      const [completedAsHost, pendingRequests, earningsAgg] = await Promise.all([
        this.prisma.booking.count({
          where: { sitterId, status: 'COMPLETED' },
        }),
        this.prisma.booking.count({
          where: { sitterId, status: 'PENDING' },
        }),
        this.prisma.payout.aggregate({
          where: { sitterId, status: 'COMPLETED' },
          _sum: { amount: true },
        }),
      ]);

      sitterStats = {
        totalEarnings: earningsAgg._sum.amount ?? 0,
        completedAsHost,
        pendingRequests,
      };
    }

    return {
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        role: user.role,
        isActive: user.isActive,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
        sitterProfile: user.sitterProfile,
      },
      recentBookings,
      stats: {
        totalBookings,
        completedBookings,
        activePets,
        ...(sitterStats && { sitter: sitterStats }),
      },
    };
  }
}
