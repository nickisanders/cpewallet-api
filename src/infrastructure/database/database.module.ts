import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SQLModuleConfigAsync } from './postgres/postgres.config';

@Module({
  imports: [TypeOrmModule.forRootAsync(SQLModuleConfigAsync)],
  providers: [],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
