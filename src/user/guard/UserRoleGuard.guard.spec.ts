import {
  ForbiddenException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { user_role } from '../../utils/user_role.js';
import { UserRoleGuard } from './UserRoleGuard.guard.js';

describe('UserRoleGuard', () => {
  const createGuard = async (
    roles: user_role[],
    verifyAsync: ReturnType<typeof vi.fn>,
  ) => {
    const module = await Test.createTestingModule({
      providers: [
        UserRoleGuard,
        { provide: JwtService, useValue: { verifyAsync } },
        {
          provide: Reflector,
          useValue: { getAllAndOverride: vi.fn().mockReturnValue(roles) },
        },
      ],
    }).compile();

    return module.get(UserRoleGuard);
  };

  const createContext = (request: object) =>
    ({
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({ getRequest: () => request }),
    }) as ExecutionContext;

  it('allows a verified user with a required role', async () => {
    const payload = { id: 7, role: user_role.admin };
    const request = {
      headers: { authorization: 'Bearer valid-token' },
    };
    const guard = await createGuard(
      [user_role.admin],
      vi.fn().mockResolvedValue(payload),
    );

    await expect(guard.canActivate(createContext(request))).resolves.toBe(true);
    expect(request).toHaveProperty('user', payload);
  });

  it('rejects a verified user without a required role', async () => {
    const guard = await createGuard(
      [user_role.admin],
      vi.fn().mockResolvedValue({ id: 7, role: user_role.user }),
    );
    const request = {
      headers: { authorization: 'Bearer valid-token' },
    };

    await expect(
      guard.canActivate(createContext(request)),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects requests without a bearer token', async () => {
    const verifyAsync = vi.fn();
    const guard = await createGuard([user_role.admin], verifyAsync);

    await expect(
      guard.canActivate(createContext({ headers: {} })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(verifyAsync).not.toHaveBeenCalled();
  });
});
