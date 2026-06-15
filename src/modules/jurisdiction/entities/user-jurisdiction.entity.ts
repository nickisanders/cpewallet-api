import { ObjectType } from '@nestjs/graphql';
import {
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';
import { User } from '../../user/entities/user.entity';
import { Jurisdiction } from './jurisdiction.entity';

@ObjectType()
@Entity()
export class UserJurisdiction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  jurisdictionId: number;

  @ManyToOne(() => Jurisdiction)
  @JoinColumn({ name: 'jurisdictionId' })
  jurisdiction: Jurisdiction;

  // Optional per-CPA override for their reporting-period start date. When set,
  // it takes precedence over the jurisdiction's calculated period (editable in
  // the user's profile). Null falls back to the jurisdiction default.
  @Column({ type: 'date', nullable: true })
  periodStartDate: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
