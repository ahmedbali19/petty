import { IsNotEmpty, IsString, Length, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyOtpDto {
  @ApiProperty({
    example: '+21698765432',
    description: 'Phone number the OTP was sent to',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?[0-9]{8,15}$/, {
    message: 'phone must be a valid phone number (8–15 digits, optional leading +)',
  })
  phone: string;

  @ApiProperty({
    example: '482916',
    description: '6-digit OTP code',
  })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: 'code must be exactly 6 characters' })
  code: string;
}
