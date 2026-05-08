import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { HomeType } from '@prisma/client';

export class CreateSitterProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bioAr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bioFr?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  yearsExperience?: number;

  @IsOptional()
  @IsBoolean()
  hasOwnPets?: boolean;

  @IsOptional()
  @IsEnum(HomeType)
  homeType?: HomeType;

  @IsOptional()
  @IsBoolean()
  hasEnclosedGarden?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(20)
  maxPetsSimultaneous?: number;

  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  district: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  city: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  longitude?: number;
}

export class UpdateSitterProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bioAr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bioFr?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  yearsExperience?: number;

  @IsOptional()
  @IsBoolean()
  hasOwnPets?: boolean;

  @IsOptional()
  @IsEnum(HomeType)
  homeType?: HomeType;

  @IsOptional()
  @IsBoolean()
  hasEnclosedGarden?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(20)
  maxPetsSimultaneous?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  district?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsBoolean()
  instantBookEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
