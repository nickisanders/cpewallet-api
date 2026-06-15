import { ArgsType, Field } from '@nestjs/graphql';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export enum OrderDir {
  ASC = 'ASC',
  DESC = 'DESC',
}

@ArgsType()
export class PaginationQueryDto {
  // Size of page
  @Field({ defaultValue: 10 })
  @IsNumber()
  @IsOptional()
  limit: number;

  // Number to skip.  PageNumber x PageSize
  @Field({ defaultValue: 0 })
  @IsNumber()
  @IsOptional()
  skip: number;

  // String path to apply ordering. Example: name or user.name or user.books.name
  @Field({ defaultValue: 'createdAt' })
  @IsString()
  @IsOptional()
  orderBy: string;

  // String to indicate sorting direction
  @Field({ defaultValue: 'desc' })
  @IsString()
  @IsOptional()
  orderByDir: OrderDir;

  // A search string to search in all fields.  This is not implemented yet
  @Field()
  @IsString()
  @IsOptional()
  search: string;
}
