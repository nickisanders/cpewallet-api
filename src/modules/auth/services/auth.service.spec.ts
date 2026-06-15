jest.mock('@privy-io/node', () => ({}));

import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserService } from '../../user/services/user.service';
import { LicenseStatus } from '../dto/verify-license.dto';

describe('AuthService', () => {
  let service: AuthService;
  let mockUserService: Partial<UserService>;

  beforeEach(async () => {
    mockUserService = {
      findByEmail: jest.fn(),
      findByCpaLicenseNumber: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: mockUserService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('verifyLicense', () => {
    it('returns available when license is not bound to a user', async () => {
      (mockUserService.findByCpaLicenseNumber as jest.Mock).mockResolvedValue(null);

      const result = await service.verifyLicense('CPA-12345');

      expect(result).toEqual({ status: LicenseStatus.AVAILABLE });
    });

    it('returns bound with masked email when license is already bound', async () => {
      (mockUserService.findByCpaLicenseNumber as jest.Mock).mockResolvedValue({
        id: 1,
        email: 'john.doe@bigfirm.com',
      });

      const result = await service.verifyLicense('CPA-12345');

      expect(result.status).toBe(LicenseStatus.BOUND);
      expect(result.maskedEmail).toBe('j***@b***.com');
    });

    it('masks short local parts fully', async () => {
      (mockUserService.findByCpaLicenseNumber as jest.Mock).mockResolvedValue({
        id: 1,
        email: 'ab@example.com',
      });

      const result = await service.verifyLicense('CPA-99999');

      expect(result.maskedEmail).toBe('***@e***.com');
    });

    it('masks short domain names fully', async () => {
      (mockUserService.findByCpaLicenseNumber as jest.Mock).mockResolvedValue({
        id: 1,
        email: 'john@ab.com',
      });

      const result = await service.verifyLicense('CPA-88888');

      expect(result.maskedEmail).toBe('j***@***.com');
    });
  });

  describe('syncUser', () => {
    const baseInput = {
      email: 'jane@example.com',
      privyId: 'privy-123',
      walletAddress: '0xWallet',
    };

    it('throws BadRequestException when creating user without license', async () => {
      (mockUserService.findByEmail as jest.Mock).mockResolvedValue(null);

      await expect(service.syncUser(baseInput)).rejects.toThrow(
        BadRequestException,
      );

      expect(mockUserService.create).not.toHaveBeenCalled();
    });

    it('creates a new user with license number included', async () => {
      const input = { ...baseInput, cpaLicenseNumber: 'CPA-555' };
      const newUser = { id: 1, ...input };
      (mockUserService.findByEmail as jest.Mock).mockResolvedValue(null);
      (mockUserService.create as jest.Mock).mockResolvedValue(newUser);

      const result = await service.syncUser(input);

      expect(mockUserService.create).toHaveBeenCalledWith(
        baseInput.email,
        baseInput.privyId,
        baseInput.walletAddress,
        'CPA-555',
      );
      expect(result).toEqual(newUser);
    });

    it('throws ConflictException on unique violation during create', async () => {
      (mockUserService.findByEmail as jest.Mock).mockResolvedValue(null);
      (mockUserService.create as jest.Mock).mockRejectedValue({ code: '23505' });

      await expect(
        service.syncUser({ ...baseInput, cpaLicenseNumber: 'CPA-555' }),
      ).rejects.toThrow(ConflictException);
    });

    it('returns existing user when email is found', async () => {
      const existingUser = { id: 1, ...baseInput, cpaLicenseNumber: null };
      (mockUserService.findByEmail as jest.Mock).mockResolvedValue(existingUser);

      const result = await service.syncUser(baseInput);

      expect(mockUserService.create).not.toHaveBeenCalled();
      expect(result).toEqual(existingUser);
    });

    it('binds license number to existing user', async () => {
      const user = { id: 1, privyId: 'privy-123', cpaLicenseNumber: null };
      const updatedUser = { ...user, cpaLicenseNumber: 'CPA-555' };

      (mockUserService.findByEmail as jest.Mock).mockResolvedValue(user);
      (mockUserService.findByCpaLicenseNumber as jest.Mock).mockResolvedValue(null);
      (mockUserService.update as jest.Mock).mockResolvedValue(updatedUser);

      const result = await service.syncUser({
        ...baseInput,
        cpaLicenseNumber: 'CPA-555',
      });

      expect(mockUserService.update).toHaveBeenCalledWith(
        { cpaLicenseNumber: 'CPA-555' },
        'privy-123',
      );
      expect(result.cpaLicenseNumber).toBe('CPA-555');
    });

    it('skips binding when user already has a license number', async () => {
      const user = { id: 1, privyId: 'privy-123', cpaLicenseNumber: 'CPA-111' };
      (mockUserService.findByEmail as jest.Mock).mockResolvedValue(user);

      const result = await service.syncUser({
        ...baseInput,
        cpaLicenseNumber: 'CPA-222',
      });

      expect(mockUserService.findByCpaLicenseNumber).not.toHaveBeenCalled();
      expect(mockUserService.update).not.toHaveBeenCalled();
      expect(result.cpaLicenseNumber).toBe('CPA-111');
    });

    it('throws ConflictException when license is bound to a different user', async () => {
      const user = { id: 1, privyId: 'privy-123', cpaLicenseNumber: null };
      const otherUser = { id: 2, privyId: 'privy-other', cpaLicenseNumber: 'CPA-555' };

      (mockUserService.findByEmail as jest.Mock).mockResolvedValue(user);
      (mockUserService.findByCpaLicenseNumber as jest.Mock).mockResolvedValue(otherUser);

      await expect(
        service.syncUser({ ...baseInput, cpaLicenseNumber: 'CPA-555' }),
      ).rejects.toThrow(ConflictException);

      expect(mockUserService.update).not.toHaveBeenCalled();
    });

    it('throws ConflictException on unique-violation race during update', async () => {
      const user = { id: 1, privyId: 'privy-123', cpaLicenseNumber: null };

      (mockUserService.findByEmail as jest.Mock).mockResolvedValue(user);
      (mockUserService.findByCpaLicenseNumber as jest.Mock).mockResolvedValue(null);
      (mockUserService.update as jest.Mock).mockRejectedValue({ code: '23505' });

      await expect(
        service.syncUser({ ...baseInput, cpaLicenseNumber: 'CPA-555' }),
      ).rejects.toThrow(ConflictException);
    });

    it('allows binding when license lookup returns the same user', async () => {
      const user = { id: 1, privyId: 'privy-123', cpaLicenseNumber: null };
      const updatedUser = { ...user, cpaLicenseNumber: 'CPA-555' };

      (mockUserService.findByEmail as jest.Mock).mockResolvedValue(user);
      (mockUserService.findByCpaLicenseNumber as jest.Mock).mockResolvedValue(user);
      (mockUserService.update as jest.Mock).mockResolvedValue(updatedUser);

      const result = await service.syncUser({
        ...baseInput,
        cpaLicenseNumber: 'CPA-555',
      });

      expect(mockUserService.update).toHaveBeenCalled();
      expect(result.cpaLicenseNumber).toBe('CPA-555');
    });

    it('does not attempt binding when no license number is provided', async () => {
      const user = { id: 1, privyId: 'privy-123', cpaLicenseNumber: null };
      (mockUserService.findByEmail as jest.Mock).mockResolvedValue(user);

      await service.syncUser(baseInput);

      expect(mockUserService.findByCpaLicenseNumber).not.toHaveBeenCalled();
      expect(mockUserService.update).not.toHaveBeenCalled();
    });
  });
});
