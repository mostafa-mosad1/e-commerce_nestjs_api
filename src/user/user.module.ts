import { Module } from '@nestjs/common';
import { UserService } from './user.service.js';
import { UserController } from './user.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity.js';
import { JwtModule } from '@nestjs/jwt';
import type { JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UserGuard } from './guard/user.guard.js';
import { UserRoleGuard } from './guard/UserRoleGuard.guard.js';

@Module({
  controllers: [UserController],
  providers: [UserService, UserGuard, UserRoleGuard],
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        return {
          secret: configService.get<string>('JWT_SECRET'),
          signOptions: {
            expiresIn: configService.get<JwtSignOptions['expiresIn']>(
              'token_expiration',
            ),
          },
        };
      },
    }),
    TypeOrmModule.forFeature([User])],
})
export class UserModule {}
