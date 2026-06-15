import { ObjectType } from '@nestjs/graphql';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@ObjectType()
@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  email: string;

  // Email registered with the CPA society (UACPA) for transcript sync, used
  // when it differs from the account email. Falls back to `email` when null.
  @Column({ type: 'varchar', length: 254, nullable: true })
  societyEmail: string | null;

  @Column({ unique: true })
  privyId: string;

  @Column({ nullable: true })
  firstName: string;

  @Column({ nullable: true })
  lastName: string;

  @Column({ nullable: true })
  profilePicture: string;

  @Column({ nullable: true })
  phoneNumber: string;

  @Column({ nullable: true })
  introduction: string;

  @Column({ nullable: true })
  walletAddress: string;

  @Column({ type: 'varchar', nullable: true, unique: true })
  cpaLicenseNumber: string | null;

  // Unguessable token for opt-in public profile sharing. Null = sharing off.
  @Column({ type: 'varchar', nullable: true, unique: true })
  publicShareToken: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
