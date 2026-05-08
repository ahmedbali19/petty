import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePetDto, UpdatePetDto } from './dto/create-pet.dto';

@Injectable()
export class PetsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(ownerId: string, dto: CreatePetDto) {
    return this.prisma.pet.create({
      data: {
        ownerId,
        name: dto.name,
        species: dto.species,
        breed: dto.breed,
        ageYears: dto.ageYears,
        weightKg: dto.weightKg,
        isVaccinated: dto.isVaccinated ?? false,
        isNeutered: dto.isNeutered ?? false,
        medicalNotes: dto.medicalNotes,
        feedingSchedule: dto.feedingSchedule,
        behaviorNotes: dto.behaviorNotes,
        emergencyVet: dto.emergencyVet,
        photos: dto.photos ?? [],
      },
    });
  }

  async findAllByOwner(ownerId: string) {
    return this.prisma.pet.findMany({
      where: { ownerId, isActive: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string, ownerId: string) {
    const pet = await this.prisma.pet.findUnique({
      where: { id },
    });

    if (!pet) {
      throw new NotFoundException(`Pet with id ${id} not found`);
    }

    if (pet.ownerId !== ownerId) {
      throw new ForbiddenException('You do not have access to this pet');
    }

    return pet;
  }

  async update(id: string, ownerId: string, dto: UpdatePetDto) {
    // Verify ownership
    await this.findById(id, ownerId);

    return this.prisma.pet.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.breed !== undefined && { breed: dto.breed }),
        ...(dto.ageYears !== undefined && { ageYears: dto.ageYears }),
        ...(dto.weightKg !== undefined && { weightKg: dto.weightKg }),
        ...(dto.isVaccinated !== undefined && { isVaccinated: dto.isVaccinated }),
        ...(dto.isNeutered !== undefined && { isNeutered: dto.isNeutered }),
        ...(dto.medicalNotes !== undefined && { medicalNotes: dto.medicalNotes }),
        ...(dto.feedingSchedule !== undefined && {
          feedingSchedule: dto.feedingSchedule,
        }),
        ...(dto.behaviorNotes !== undefined && { behaviorNotes: dto.behaviorNotes }),
        ...(dto.emergencyVet !== undefined && { emergencyVet: dto.emergencyVet }),
        ...(dto.photos !== undefined && { photos: dto.photos }),
      },
    });
  }

  async softDelete(id: string, ownerId: string) {
    // Verify ownership
    await this.findById(id, ownerId);

    return this.prisma.pet.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
