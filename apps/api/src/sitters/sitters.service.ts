import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { VerificationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SearchSittersDto } from './dto/search-sitters.dto';
import {
  CreateSitterProfileDto,
  UpdateSitterProfileDto,
} from './dto/create-sitter-profile.dto';
import { CreateServiceDto, UpdateServiceDto } from './dto/create-service.dto';

@Injectable()
export class SittersService {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: SearchSittersDto) {
    const {
      city,
      serviceType,
      startDate,
      endDate,
      petSpecies: _petSpecies,
      minPrice,
      maxPrice,
      page = 1,
      limit = 12,
    } = query;

    const skip = (page - 1) * limit;

    // Build the where clause for SitterProfile
    const profileWhere: Record<string, unknown> = {
      isActive: true,
      verificationStatus: VerificationStatus.VERIFIED,
    };

    if (city) {
      profileWhere['city'] = { contains: city, mode: 'insensitive' };
    }

    // Filter by service type and price range
    const serviceWhere: Record<string, unknown> = { isActive: true };
    if (serviceType) {
      serviceWhere['serviceType'] = serviceType;
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      serviceWhere['pricePerUnit'] = {
        ...(minPrice !== undefined && { gte: minPrice }),
        ...(maxPrice !== undefined && { lte: maxPrice }),
      };
    }

    if (serviceType || minPrice !== undefined || maxPrice !== undefined) {
      profileWhere['services'] = { some: serviceWhere };
    }

    // Filter by availability for requested date range
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);

      // Generate all dates in range
      const dates: Date[] = [];
      const current = new Date(start);
      while (current <= end) {
        dates.push(new Date(current));
        current.setDate(current.getDate() + 1);
      }

      // Sitter must be available for ALL dates in the range (no unavailability record)
      profileWhere['availability'] = {
        none: {
          date: { in: dates },
          isAvailable: false,
        },
      };
    }

    const [profiles, total] = await Promise.all([
      this.prisma.sitterProfile.findMany({
        where: profileWhere,
        skip,
        take: limit,
        orderBy: [
          { avgRating: { sort: 'desc', nulls: 'last' } },
          { totalReviews: 'desc' },
        ],
        select: {
          id: true,
          userId: true,
          city: true,
          district: true,
          bioAr: true,
          bioFr: true,
          yearsExperience: true,
          hasOwnPets: true,
          homeType: true,
          hasEnclosedGarden: true,
          maxPetsSimultaneous: true,
          avgRating: true,
          totalReviews: true,
          responseRate: true,
          responseTimeHours: true,
          instantBookEnabled: true,
          verificationStatus: true,
          galleryUrls: true,
          user: {
            select: {
              fullName: true,
              avatarUrl: true,
            },
          },
          services: {
            where: serviceType ? { serviceType, isActive: true } : { isActive: true },
            select: {
              id: true,
              serviceType: true,
              pricePerUnit: true,
              unit: true,
              additionalPetPrice: true,
            },
          },
        },
      }),
      this.prisma.sitterProfile.count({ where: profileWhere }),
    ]);

    // Attach only first gallery image
    const data = profiles.map((p) => ({
      ...p,
      coverImage: p.galleryUrls[0] ?? null,
      galleryUrls: undefined,
    }));

    return {
      data,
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

  async findById(id: string) {
    const now = new Date();
    const in30Days = new Date();
    in30Days.setDate(now.getDate() + 30);

    const profile = await this.prisma.sitterProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            createdAt: true,
          },
        },
        services: {
          where: { isActive: true },
          orderBy: { createdAt: 'asc' },
        },
        availability: {
          where: {
            date: { gte: now, lte: in30Days },
          },
          orderBy: { date: 'asc' },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException(`Sitter profile with id ${id} not found`);
    }

    // Latest 10 visible reviews for the sitter's user
    const reviews = await this.prisma.review.findMany({
      where: {
        revieweeId: profile.userId,
        isVisible: true,
      },
      orderBy: { publishedAt: 'desc' },
      take: 10,
      select: {
        id: true,
        overallRating: true,
        communicationRating: true,
        reliabilityRating: true,
        careRating: true,
        valueRating: true,
        textReview: true,
        publishedAt: true,
        reviewer: {
          select: { fullName: true, avatarUrl: true },
        },
      },
    });

    return { ...profile, reviews };
  }

  async createProfile(userId: string, dto: CreateSitterProfileDto) {
    const existing = await this.prisma.sitterProfile.findUnique({
      where: { userId },
    });

    if (existing) {
      throw new ConflictException('Sitter profile already exists for this user');
    }

    return this.prisma.sitterProfile.create({
      data: {
        userId,
        district: dto.district,
        city: dto.city,
        bioAr: dto.bioAr,
        bioFr: dto.bioFr,
        yearsExperience: dto.yearsExperience ?? 0,
        hasOwnPets: dto.hasOwnPets ?? false,
        homeType: dto.homeType,
        hasEnclosedGarden: dto.hasEnclosedGarden ?? false,
        maxPetsSimultaneous: dto.maxPetsSimultaneous ?? 1,
        latitude: dto.latitude,
        longitude: dto.longitude,
        verificationStatus: VerificationStatus.UNVERIFIED,
      },
    });
  }

  async updateProfile(userId: string, dto: UpdateSitterProfileDto) {
    const profile = await this.prisma.sitterProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Sitter profile not found');
    }

    return this.prisma.sitterProfile.update({
      where: { userId },
      data: {
        ...(dto.bioAr !== undefined && { bioAr: dto.bioAr }),
        ...(dto.bioFr !== undefined && { bioFr: dto.bioFr }),
        ...(dto.yearsExperience !== undefined && { yearsExperience: dto.yearsExperience }),
        ...(dto.hasOwnPets !== undefined && { hasOwnPets: dto.hasOwnPets }),
        ...(dto.homeType !== undefined && { homeType: dto.homeType }),
        ...(dto.hasEnclosedGarden !== undefined && {
          hasEnclosedGarden: dto.hasEnclosedGarden,
        }),
        ...(dto.maxPetsSimultaneous !== undefined && {
          maxPetsSimultaneous: dto.maxPetsSimultaneous,
        }),
        ...(dto.district !== undefined && { district: dto.district }),
        ...(dto.city !== undefined && { city: dto.city }),
        ...(dto.latitude !== undefined && { latitude: dto.latitude }),
        ...(dto.longitude !== undefined && { longitude: dto.longitude }),
        ...(dto.instantBookEnabled !== undefined && {
          instantBookEnabled: dto.instantBookEnabled,
        }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });
  }

  async addService(userId: string, dto: CreateServiceDto) {
    const profile = await this.prisma.sitterProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Sitter profile not found');
    }

    // Check for duplicate service type
    const existing = await this.prisma.sitterService.findFirst({
      where: { sitterId: profile.id, serviceType: dto.serviceType },
    });

    if (existing) {
      // Reactivate if soft-deleted, otherwise conflict
      if (!existing.isActive) {
        return this.prisma.sitterService.update({
          where: { id: existing.id },
          data: {
            pricePerUnit: dto.pricePerUnit,
            unit: dto.unit,
            additionalPetPrice: dto.additionalPetPrice ?? 0,
            descriptionAr: dto.descriptionAr,
            descriptionFr: dto.descriptionFr,
            isActive: true,
          },
        });
      }
      throw new ConflictException(
        `A service of type ${dto.serviceType} already exists for this sitter`,
      );
    }

    return this.prisma.sitterService.create({
      data: {
        sitterId: profile.id,
        serviceType: dto.serviceType,
        pricePerUnit: dto.pricePerUnit,
        unit: dto.unit,
        additionalPetPrice: dto.additionalPetPrice ?? 0,
        descriptionAr: dto.descriptionAr,
        descriptionFr: dto.descriptionFr,
      },
    });
  }

  async updateService(
    userId: string,
    serviceId: string,
    dto: UpdateServiceDto,
  ) {
    const profile = await this.prisma.sitterProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Sitter profile not found');
    }

    const service = await this.prisma.sitterService.findUnique({
      where: { id: serviceId },
    });

    if (!service) {
      throw new NotFoundException(`Service with id ${serviceId} not found`);
    }

    if (service.sitterId !== profile.id) {
      throw new ForbiddenException('You do not own this service');
    }

    return this.prisma.sitterService.update({
      where: { id: serviceId },
      data: {
        ...(dto.pricePerUnit !== undefined && { pricePerUnit: dto.pricePerUnit }),
        ...(dto.unit !== undefined && { unit: dto.unit }),
        ...(dto.additionalPetPrice !== undefined && {
          additionalPetPrice: dto.additionalPetPrice,
        }),
        ...(dto.descriptionAr !== undefined && { descriptionAr: dto.descriptionAr }),
        ...(dto.descriptionFr !== undefined && { descriptionFr: dto.descriptionFr }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });
  }

  async setAvailability(
    userId: string,
    dates: { date: string; isAvailable: boolean }[],
  ) {
    const profile = await this.prisma.sitterProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Sitter profile not found');
    }

    // Upsert each date record
    const upserts = dates.map(({ date, isAvailable }) =>
      this.prisma.sitterAvailability.upsert({
        where: {
          sitterId_date: {
            sitterId: profile.id,
            date: new Date(date),
          },
        },
        create: {
          sitterId: profile.id,
          date: new Date(date),
          isAvailable,
        },
        update: { isAvailable },
      }),
    );

    return Promise.all(upserts);
  }

  async getAvailability(sitterId: string, month: number, year: number) {
    const profile = await this.prisma.sitterProfile.findUnique({
      where: { id: sitterId },
    });

    if (!profile) {
      throw new NotFoundException(`Sitter profile with id ${sitterId} not found`);
    }

    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0); // last day of month

    const records = await this.prisma.sitterAvailability.findMany({
      where: {
        sitterId,
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      orderBy: { date: 'asc' },
      select: {
        id: true,
        date: true,
        isAvailable: true,
      },
    });

    return {
      sitterId,
      month,
      year,
      availability: records,
    };
  }

  async getTopSitters(city: string) {
    const profiles = await this.prisma.sitterProfile.findMany({
      where: {
        city: { contains: city, mode: 'insensitive' },
        isActive: true,
        verificationStatus: VerificationStatus.VERIFIED,
        avgRating: { not: null },
      },
      orderBy: [
        { avgRating: { sort: 'desc', nulls: 'last' } },
        { totalReviews: 'desc' },
      ],
      take: 6,
      select: {
        id: true,
        userId: true,
        city: true,
        district: true,
        avgRating: true,
        totalReviews: true,
        yearsExperience: true,
        instantBookEnabled: true,
        verificationStatus: true,
        galleryUrls: true,
        user: {
          select: {
            fullName: true,
            avatarUrl: true,
          },
        },
        services: {
          where: { isActive: true },
          select: {
            serviceType: true,
            pricePerUnit: true,
            unit: true,
          },
        },
      },
    });

    return profiles.map((p) => ({
      ...p,
      coverImage: p.galleryUrls[0] ?? null,
      galleryUrls: undefined,
    }));
  }
}
