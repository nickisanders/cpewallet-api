import { ObjectType } from '@nestjs/graphql';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Media } from '../../media/entities/media.entity';
import { User } from '../../user/entities/user.entity';
import { StudyField } from '../../study-field/entities/study-field.entity';

export enum CertificateSource {
  PORTAL = 'PORTAL',
  SOCIETY = 'SOCIETY',
}

export enum MintStatus {
  PENDING = 'PENDING',
  MINTED = 'MINTED',
  FAILED = 'FAILED',
}

@ObjectType()
@Entity()
export class Certificate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: CertificateSource,
    default: CertificateSource.PORTAL,
  })
  source: CertificateSource;

  @Column()
  title: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => parseFloat(value),
    },
  })
  credits: number;

  @Column({ type: 'varchar', nullable: true })
  organization: string | null;

  @Column({ type: 'date' })
  dateIssued: Date;

  @Column({ type: 'varchar', nullable: true })
  participantName: string | null;

  @Column({ type: 'varchar', nullable: true })
  location: string | null;

  @Column()
  deliveryMethod: string;

  @Column({ type: 'int', nullable: true })
  studyFieldId: number | null;

  @ManyToOne(() => StudyField, { nullable: true })
  @JoinColumn({ name: 'studyFieldId' })
  fieldOfStudy: StudyField | null;

  @Column()
  sponsorID: string;

  @Column({ type: 'varchar', nullable: true })
  stateRegistrationNumber: string | null;

  @Column({ type: 'varchar', nullable: true })
  courseNumber: string | null;

  @Column({ type: 'int', nullable: true })
  mediaId: number | null;

  @ManyToOne(() => Media, { nullable: true })
  @JoinColumn({ name: 'mediaId' })
  media: Media | null;

  @Column()
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 32, default: MintStatus.PENDING })
  mintStatus: MintStatus;

  @Column({ type: 'varchar', nullable: true })
  transactionHash: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
