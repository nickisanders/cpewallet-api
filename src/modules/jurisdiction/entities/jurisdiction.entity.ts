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
export class Jurisdiction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 2 })
  code: string;

  @Column()
  name: string;

  @Column({ type: 'decimal', precision: 5, scale: 1 })
  totalCreditsRequired: number;

  @Column({ type: 'decimal', precision: 5, scale: 1, default: 0 })
  ethicsCreditsRequired: number;

  @Column({ type: 'int' })
  reportingPeriodMonths: number;

  @Column({ type: 'decimal', precision: 5, scale: 1, default: 0 })
  maxCarryoverCredits: number;

  @Column({ type: 'boolean', default: false })
  ethicsCarryoverAllowed: boolean;

  @Column({ type: 'decimal', precision: 5, scale: 1, nullable: true })
  nanoLearningCreditCap: number | null;

  // Reference period-start date used to derive the current reporting period
  // by stepping forward in reportingPeriodMonths increments (state default).
  @Column({ type: 'date', nullable: true })
  periodAnchorDate: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
