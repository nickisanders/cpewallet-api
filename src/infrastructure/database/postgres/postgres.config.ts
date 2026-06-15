import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  TypeOrmModuleAsyncOptions,
  TypeOrmModuleOptions,
} from '@nestjs/typeorm';
import {
  AppConfiguration,
  AppEnvironment,
  SQLConfiguration,
} from 'src/config/interfaces/config.interface';
import { User } from 'src/modules/user/entities/user.entity';

export default class SQLTypeOrmConfig {
  static getSQLConfig(config: ConfigService): TypeOrmModuleOptions {
    const postgresConfig = config.get<SQLConfiguration>('postgres');
    const appConfig = config.get<AppConfiguration>('app');

    const IS_LOCAL = appConfig?.env === AppEnvironment.Local;

    return {
      type: 'postgres',
      host: postgresConfig?.host,
      port: postgresConfig?.port,
      username: postgresConfig?.user,
      password: postgresConfig?.password,
      database: postgresConfig?.name,
      autoLoadEntities: true,
      synchronize: true,
      entities: [User],
      ssl: IS_LOCAL ? false : { rejectUnauthorized: false },
    };
  }
}

export const SQLModuleConfigAsync: TypeOrmModuleAsyncOptions = {
  imports: [ConfigModule],
  useFactory: (config: ConfigService) => SQLTypeOrmConfig.getSQLConfig(config),
  inject: [ConfigService],
};
