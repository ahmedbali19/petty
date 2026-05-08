import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import Redis from 'ioredis';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    // PrismaModule is @Global() so it is already available, but explicit
    // import is fine and serves as documentation.
    PrismaModule,

    PassportModule.register({ defaultStrategy: 'jwt' }),

    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        // We intentionally omit a global secret here because auth.service
        // signs access and refresh tokens with different secrets.  The
        // JwtModule instance is still required so JwtService is injectable.
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,

    // Redis client for refresh-token storage and OTP rate-limiting
    {
      provide: 'REDIS_CLIENT',
      useFactory: () =>
        new Redis({
          host: process.env.REDIS_HOST ?? 'localhost',
          port: +(process.env.REDIS_PORT ?? 6379),
          // Reconnect up to 10 times with an exponential back-off
          retryStrategy: (times: number) =>
            times > 10 ? null : Math.min(times * 100, 3000),
        }),
    },
  ],
  exports: [AuthService, JwtStrategy, PassportModule],
})
export class AuthModule {}
