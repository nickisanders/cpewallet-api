import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { User } from '../entities/user.entity';
import { Certificate } from 'src/modules/certificate/entities/certificate.entity';
import { UpdateUserDto } from '../dto/updateUser.dto';
import { PrivyService } from 'src/integrations/privy/services/privy.service';
import { Wallet } from '@privy-io/node';
import {
  ProfileSharing,
  PublicProfile,
} from '../interfaces/public-profile.interface';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Certificate)
    private readonly certificateRepository: Repository<Certificate>,
    private readonly privyService: PrivyService,
  ) {}

  async create(
    email: string,
    privyId: string,
    walletAddress?: string,
    cpaLicenseNumber?: string,
  ) {
    const user = this.userRepository.create({
      email,
      privyId,
      walletAddress,
      cpaLicenseNumber,
    });
    return this.userRepository.save(user);
  }

  findAll() {
    return this.userRepository.find();
  }

  findOne(options: any) {
    return this.userRepository.findOne(options);
  }

  findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email: ILike(email) },
      relations: [],
    });
  }

  findById(id: number): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
    });
  }

  findByPrivyId(privyId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { privyId },
    });
  }

  async update(data: UpdateUserDto, privyId: string): Promise<User> {
    await this.userRepository.update({ privyId }, { ...data });

    const updatedUser = await this.findByPrivyId(privyId);

    if (!updatedUser) {
      throw new NotFoundException(`User with privyId ${privyId} not found`);
    }

    return updatedUser;
  }

  findByCpaLicenseNumber(licenseNumber: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { cpaLicenseNumber: licenseNumber },
    });
  }

  async createWalletForUser(privyId: string): Promise<Wallet> {
    const wallet = await this.privyService.createWallet(privyId);

    await this.update({ walletAddress: wallet.address }, privyId);

    return wallet;
  }

  // ---- Public profile sharing -------------------------------------------

  private generateShareToken(): string {
    // ~12 URL-safe chars; unguessable.
    return randomBytes(9).toString('base64url');
  }

  async getProfileSharing(privyId: string): Promise<ProfileSharing> {
    const user = await this.findByPrivyId(privyId);
    if (!user) throw new NotFoundException('User not found');
    return {
      isPublic: !!user.publicShareToken,
      shareToken: user.publicShareToken ?? null,
    };
  }

  async setProfileSharing(
    privyId: string,
    enabled: boolean,
  ): Promise<ProfileSharing> {
    const user = await this.findByPrivyId(privyId);
    if (!user) throw new NotFoundException('User not found');

    if (enabled && !user.publicShareToken) {
      user.publicShareToken = this.generateShareToken();
      await this.userRepository.save(user);
    } else if (!enabled && user.publicShareToken) {
      user.publicShareToken = null;
      await this.userRepository.save(user);
    }

    return {
      isPublic: !!user.publicShareToken,
      shareToken: user.publicShareToken ?? null,
    };
  }

  async regenerateShareToken(privyId: string): Promise<ProfileSharing> {
    const user = await this.findByPrivyId(privyId);
    if (!user) throw new NotFoundException('User not found');
    user.publicShareToken = this.generateShareToken();
    await this.userRepository.save(user);
    return { isPublic: true, shareToken: user.publicShareToken };
  }

  /**
   * Public, unauthenticated lookup by share token. Returns ONLY whitelisted,
   * non-sensitive fields — never the User entity (which holds email, phone,
   * license number, wallet, privyId, etc.).
   */
  async getPublicProfile(token: string): Promise<PublicProfile> {
    if (!token) throw new NotFoundException('Profile not found');

    const user = await this.userRepository.findOne({
      where: { publicShareToken: token },
    });
    if (!user) throw new NotFoundException('Profile not found');

    const certificates = await this.certificateRepository.find({
      where: { userId: user.id },
      relations: ['fieldOfStudy'],
      order: { dateIssued: 'DESC' },
    });

    return {
      firstName: user.firstName ?? null,
      lastName: user.lastName ?? null,
      introduction: user.introduction ?? null,
      certificates: certificates.map((c) => ({
        title: c.title,
        organization: c.organization ?? null,
        dateIssued:
          c.dateIssued instanceof Date
            ? c.dateIssued.toISOString().slice(0, 10)
            : String(c.dateIssued),
        fieldOfStudy: c.fieldOfStudy?.name ?? null,
      })),
    };
  }
}
