import { Controller, Get, Post, Param, Body, Query, UseGuards, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ReviewsService, CreateReviewDto } from './reviews.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@CurrentUser() user: any, @Body() dto: CreateReviewDto) {
    return this.reviewsService.create(user.userId, dto);
  }

  @Get('sitter/:sitterId')
  getSitterReviews(
    @Param('sitterId') sitterId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    return this.reviewsService.getSitterReviews(sitterId, +page, +limit);
  }

  @Get('sitter/:sitterId/breakdown')
  getBreakdown(@Param('sitterId') sitterId: string) {
    return this.reviewsService.getSitterRatingBreakdown(sitterId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('booking/:bookingId')
  getBookingReview(@Param('bookingId', ParseUUIDPipe) bookingId: string, @CurrentUser() user: any) {
    return this.reviewsService.getBookingReview(bookingId, user.userId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post(':id/flag')
  flagReview(@Param('id', ParseUUIDPipe) id: string) {
    return this.reviewsService.flagReview(id);
  }
}
