import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { StudyFieldService } from '../services/study-field.service';
import { StudyField } from '../entities/study-field.entity';
import { PaginationQueryDto } from 'src/common/resolvers/pagination.resolver';
import { PaginatedData } from 'src/common/interfaces/pagination';
import { CreateStudyFieldDto } from '../dto/create-study-field.dto';
import { UpdateStudyFieldDto } from '../dto/update-study-field.dto';

@Resolver()
export class StudyFieldResolver {
  constructor(private readonly studyFieldService: StudyFieldService) {}

  @Query()
  async studyFields(
    @Args('pagination') pagination: PaginationQueryDto,
  ): Promise<PaginatedData<StudyField>> {
    return this.studyFieldService.findAll(pagination);
  }

  @Query()
  async studyField(@Args('id') id: number): Promise<StudyField> {
    return this.studyFieldService.findOne(id);
  }

  @Mutation()
  async createStudyField(
    @Args('input') input: CreateStudyFieldDto,
  ): Promise<StudyField> {
    return this.studyFieldService.create(input);
  }

  @Mutation()
  async updateStudyField(
    @Args('id') id: number,
    @Args('input') input: UpdateStudyFieldDto,
  ): Promise<StudyField> {
    return this.studyFieldService.update(id, input);
  }

  @Mutation()
  async deleteStudyField(@Args('id') id: number): Promise<boolean> {
    await this.studyFieldService.remove(id);
    return true;
  }
}
