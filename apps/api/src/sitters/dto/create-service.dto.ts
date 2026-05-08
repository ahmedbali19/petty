import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ServiceType, ServiceUnit } from '@prisma/client';

export class CreateServiceDto {
  @IsEnum(ServiceType)
  serviceType: ServiceType;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  pricePerUnit: number;

  @IsEnum(ServiceUnit)
  unit: ServiceUnit;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  additionalPetPrice?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptionAr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptionFr?: string;
}

export class UpdateServiceDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  pricePerUnit?: number;

  @IsOptional()
  @IsEnum(ServiceUnit)
  unit?: ServiceUnit;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  additionalPetPrice?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptionAr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptionFr?: string;

  @IsOptional()
  isActive?: boolean;
}
