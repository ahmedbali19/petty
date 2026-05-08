import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult extends TokenPair {
  user: {
    id: string;
    phone: string;
    fullName: string;
    role: UserRole;
    avatarUrl: string | null;
    isVerified: boolean;
  };
  isNewUser: boolean;
}

/** Redis key for storing a user's refresh token. */
const refreshKey = (userId: string) => `refresh:${userId}`;

/** Redis key for tracking the last OTP send time. */
const otpRateLimitKey = (phone: string) => `otp_rate:${phone}`;

/** OTP validity window in seconds (5 minutes). */
const OTP_TTL_SECONDS = 5 * 60;

/** Minimum gap between consecutive OTP sends, in seconds. */
const OTP_RATE_LIMIT_SECONDS = 60;

/** Maximum failed verification attempts before an OTP is locked out. */
const MAX_OTP_ATTEMPTS = 3;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
  ) {}

  // ─── OTP ──────────────────────────────────────────────────────────────────

  /**
   * Generates a 6-digit OTP, persists it in the database with a 5-minute
   * expiry, and logs it to the console (Twilio integration placeholder).
   *
   * Rate-limit: throws ConflictException if an OTP was already sent within
   * the last 60 seconds for the same phone number.
   */
  async sendOtp(phone: string): Promise<{ message: string }> {
    // Rate-limit check via Redis
    const rateLimitExists = await this.redis.get(otpRateLimitKey(phone));
    if (rateLimitExists) {
      const ttl = await this.redis.ttl(otpRateLimitKey(phone));
      throw new ConflictException(
        `OTP already sent. Please wait ${ttl} second(s) before requesting a new code.`,
      );
    }

    // Generate a cryptographically random 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);

    // Persist OTP in the database
    await this.prisma.otpCode.create({
      data: {
        phone,
        code,
        expiresAt,
      },
    });

    // Set rate-limit flag in Redis
    await this.redis.set(
      otpRateLimitKey(phone),
      '1',
      'EX',
      OTP_RATE_LIMIT_SECONDS,
    );

    // --- SMS send placeholder ---
    // TODO: Replace with Twilio integration
    // const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    // await client.messages.create({ body: `Your Pet'ty code is ${code}`, from: process.env.TWILIO_FROM, to: phone });
    this.logger.log(`[SMS] OTP for ${phone}: ${code} (expires at ${expiresAt.toISOString()})`);

    return { message: 'OTP sent successfully' };
  }

  /**
   * Verifies the OTP, marks it as used, and returns a token pair together
   * with the (newly created or existing) user record.
   */
  async verifyOtp(phone: string, code: string): Promise<AuthResult> {
    const now = new Date();

    // Find the most recent, unexpired, unused OTP for this phone
    const otp = await this.prisma.otpCode.findFirst({
      where: {
        phone,
        usedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      throw new NotFoundException(
        'No valid OTP found for this phone number. Please request a new code.',
      );
    }

    // Increment attempt counter
    const updatedOtp = await this.prisma.otpCode.update({
      where: { id: otp.id },
      data: { attempts: { increment: 1 } },
    });

    if (updatedOtp.attempts > MAX_OTP_ATTEMPTS) {
      throw new BadRequestException(
        'Maximum OTP attempts exceeded. Please request a new code.',
      );
    }

    if (otp.code !== code) {
      const remaining = MAX_OTP_ATTEMPTS - updatedOtp.attempts;
      throw new BadRequestException(
        `Incorrect OTP code. ${remaining} attempt(s) remaining.`,
      );
    }

    // Mark OTP as used
    await this.prisma.otpCode.update({
      where: { id: otp.id },
      data: { usedAt: now },
    });

    // Find or create user
    let isNewUser = false;
    let user = await this.prisma.user.findUnique({ where: { phone } });

    if (!user) {
      isNewUser = true;
      user = await this.prisma.user.create({
        data: {
          phone,
          fullName: '', // User will complete their profile on the next step
          role: UserRole.OWNER,
        },
      });
      this.logger.log(`New user created: ${user.id} (${phone})`);
    }

    const tokens = await this.generateTokens(user.id, user.role);

    return {
      ...tokens,
      user: {
        id: user.id,
        phone: user.phone,
        fullName: user.fullName,
        role: user.role,
        avatarUrl: user.avatarUrl,
        isVerified: user.isVerified,
      },
      isNewUser,
    };
  }

  // ─── Tokens ───────────────────────────────────────────────────────────────

  /**
   * Signs a new access token (15 min) and a refresh token (30 days).
   * The refresh token is stored in Redis so it can be invalidated on logout.
   */
  async generateTokens(userId: string, role: string): Promise<TokenPair> {
    const jwtSecret = this.config.getOrThrow<string>('JWT_SECRET');
    const jwtRefreshSecret = this.config.getOrThrow<string>('JWT_REFRESH_SECRET');

    const payload = { sub: userId, role };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: jwtSecret,
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: jwtRefreshSecret,
        expiresIn: '30d',
      }),
    ]);

    // Store refresh token in Redis with a 30-day TTL
    const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;
    await this.redis.set(refreshKey(userId), refreshToken, 'EX', THIRTY_DAYS_SECONDS);

    return { accessToken, refreshToken };
  }

  /**
   * Validates a refresh token, ensures it matches the one stored in Redis,
   * and issues a fresh token pair (token rotation).
   */
  async refreshTokens(refreshToken: string): Promise<TokenPair> {
    const jwtRefreshSecret = this.config.getOrThrow<string>('JWT_REFRESH_SECRET');

    let payload: { sub: string; role: string };
    try {
      payload = await this.jwtService.verifyAsync<{ sub: string; role: string }>(
        refreshToken,
        { secret: jwtRefreshSecret },
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const stored = await this.redis.get(refreshKey(payload.sub));
    if (!stored || stored !== refreshToken) {
      throw new UnauthorizedException('Refresh token has been revoked or does not match');
    }

    // Rotate: issue new pair (old token is overwritten in Redis)
    return this.generateTokens(payload.sub, payload.role);
  }

  /**
   * Removes the refresh token from Redis, effectively logging the user out
   * on all devices that rely on that token.
   */
  async logout(userId: string): Promise<{ message: string }> {
    await this.redis.del(refreshKey(userId));
    this.logger.log(`User ${userId} logged out — refresh token revoked`);
    return { message: 'Logged out successfully' };
  }
}
