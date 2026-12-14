import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { user_role } from '../../utils/user_role.js';

type UserTokenPayload = {
  id: number;
  role: string;
};

export type AuthenticatedRequest = Request & {
  user: UserTokenPayload;
};

@Injectable()
export class UserRoleGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<user_role[]>(
      'roles',
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token, ...extra] =
      request.headers.authorization?.trim().split(/\s+/) ?? [];

    if (scheme?.toLowerCase() !== 'bearer' || !token || extra.length > 0) {
      throw new UnauthorizedException('A bearer token is required');
    }

    let payload: UserTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<UserTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    if (
      !payload ||
      !Number.isInteger(payload.id) ||
      typeof payload.role !== 'string'
    ) {
      throw new UnauthorizedException('Invalid or expired token');
    }

    if (!requiredRoles.includes(payload.role as user_role)) {
      throw new ForbiddenException('Insufficient role');
    }

    request.user = payload;
    return true;
  }
}