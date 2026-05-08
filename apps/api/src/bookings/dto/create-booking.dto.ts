import {
  IsUUID,
  IsDateString,
  IsArray,
  IsString,
  IsOptional,
  MaxLength,
  ArrayMinSize,
} from 'class-validator';

export class CreateBookingDto {
  @IsUUID()
  sitterId: string;

  @IsUUID()
  serviceId: string;

  /**
   * ISO date string for the first day of the booking (inclusive).
   * Example: "2026-06-01"
   */
  @IsDateString()
  startDate: string;

  /**
   * ISO date string for the last day of the booking (inclusive).
   * Example: "2026-06-05"
   */
  @IsDateString()
  endDate: string;

  /**
   * UUIDs of the pets belonging to the owner that will be included in this booking.
   * At least one pet is required.
   */
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('all', { each: true })
  petIds: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  ownerMessage?: string;
}
