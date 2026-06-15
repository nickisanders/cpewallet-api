import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StudyField } from '../entities/study-field.entity';
import { CreateStudyFieldDto } from '../dto/create-study-field.dto';
import { UpdateStudyFieldDto } from '../dto/update-study-field.dto';
import {
  OrderDir,
  PaginationQueryDto,
} from 'src/common/resolvers/pagination.resolver';
import { PaginatedData } from 'src/common/interfaces/pagination';

@Injectable()
export class StudyFieldService {
  constructor(
    @InjectRepository(StudyField)
    private readonly studyFieldRepository: Repository<StudyField>,
  ) {}

  async create(dto: CreateStudyFieldDto): Promise<StudyField> {
    const studyField = this.studyFieldRepository.create(dto);
    return this.studyFieldRepository.save(studyField);
  }

  async findAll(
    pagination: PaginationQueryDto,
  ): Promise<PaginatedData<StudyField>> {
    const {
      limit,
      skip,
      orderBy = 'studyField.createdAt',
      orderByDir = OrderDir.DESC,
    } = pagination;

    const query = this.studyFieldRepository
      .createQueryBuilder('studyField')
      .orderBy(orderBy, orderByDir)
      .skip(skip)
      .take(limit);

    const [data, total] = await query.getManyAndCount();

    return {
      pagingMeta: {
        count: total,
        startIndex: skip,
        endIndex: skip + limit,
        hasNextPage: skip + limit < total,
      },
      data,
    };
  }

  /** All rows for name → id mapping (e.g. society subject area sync). */
  async findAllForSync(): Promise<Pick<StudyField, 'id' | 'name'>[]> {
    return this.studyFieldRepository.find({
      select: { id: true, name: true },
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number): Promise<StudyField> {
    const studyField = await this.studyFieldRepository.findOne({
      where: { id },
    });

    if (!studyField) {
      throw new NotFoundException(`StudyField with id ${id} not found`);
    }

    return studyField;
  }

  async update(id: number, dto: UpdateStudyFieldDto): Promise<StudyField> {
    await this.studyFieldRepository.update({ id }, dto);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const result = await this.studyFieldRepository.delete({ id });

    if (result.affected === 0) {
      throw new NotFoundException(`StudyField with id ${id} not found`);
    }
  }
}
