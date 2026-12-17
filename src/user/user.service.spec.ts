import { ForbiddenException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { User } from './entities/user.entity.js';
import { UserService } from './user.service.js';

describe('UserService.remove', () => {
  const targetUser = { id: 12 } as User;
  const findOne = vi.fn();
  const remove = vi.fn();

  const createService = async () => {
    const module = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: getRepositoryToken(User),
          useValue: { findOne, remove },
        },
        { provide: JwtService, useValue: {} },
      ],
    }).compile();

    return module.get(UserService);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    findOne.mockResolvedValue(targetUser);
    remove.mockResolvedValue(targetUser);
  });

  it('does not let a regular user delete another user', async () => {
    const service = await createService();

    await expect(
      service.remove(12, { id: 7, role: 'user' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(remove).not.toHaveBeenCalled();
  });

  it('lets a user delete their own account', async () => {
    const service = await createService();

    await expect(
      service.remove(12, { id: 12, role: 'user' }),
    ).resolves.toEqual({ message: 'User with id 12 has been removed' });
    expect(remove).toHaveBeenCalledWith(targetUser);
  });

  it('lets an admin delete another user', async () => {
    const service = await createService();

    await expect(
      service.remove(12, { id: 7, role: 'admin' }),
    ).resolves.toEqual({ message: 'User with id 12 has been removed' });
    expect(remove).toHaveBeenCalledWith(targetUser);
  });
});
