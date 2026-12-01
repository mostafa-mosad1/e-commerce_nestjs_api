import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { UserGuard } from './user.guard.js';

describe('UserGuard', () => {
  it('rejects requests without a bearer token', async () => {
    const request = { headers: {} };
    const verifyAsync = vi.fn();
    const module = await Test.createTestingModule({
      providers: [
        UserGuard,
        { provide: JwtService, useValue: { verifyAsync } },
      ],
    }).compile();
    const guard = module.get(UserGuard);
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(verifyAsync).not.toHaveBeenCalled();
  });

  it('attaches the verified token payload to the request', async () => {
    const payload = { id: 7, role: 'user' };
    const request = { headers: { authorization: 'Bearer valid-token' } };
    const verifyAsync = vi.fn().mockResolvedValue(payload);
    const module = await Test.createTestingModule({
      providers: [
        UserGuard,
        { provide: JwtService, useValue: { verifyAsync } },
      ],
    }).compile();
    const guard = module.get(UserGuard);
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as ExecutionContext;

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request).toHaveProperty('user', payload);
  });

  it('rejects invalid tokens', async () => {
    const request = { headers: { authorization: 'Bearer invalid-token' } };
    const verifyAsync = vi.fn().mockRejectedValue(new Error('Invalid token'));
    const module = await Test.createTestingModule({
      providers: [
        UserGuard,
        { provide: JwtService, useValue: { verifyAsync } },
      ],
    }).compile();
    const guard = module.get(UserGuard);
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
