import {
  AnthropicConfiguration,
  AppConfiguration,
  AppEnvironment,
  CpaSocietyConfiguration,
  DigitalOceanConfiguration,
  MongoConfiguration,
  SQLConfiguration,
  Web3Configuration,
} from './interfaces/config.interface';

/**
 * Configuration docs
 * https://docs.nestjs.com/techniques/configuration
 */
export default () => {
  const app: AppConfiguration = {
    env: process.env.NODE_ENV as AppEnvironment,
    port: parseInt(process.env.APP_PORT ?? '3100'),
    name: process.env.APP_NAME,
    version: process.env.APP_VERSION,
    hostName: process.env.APP_HOST_NAME,
    corsHeaders: process.env.CORS_HEADERS?.split(' '),
    corsMethods: process.env.CORS_METHODS?.split(' '),
    saltRounds: parseInt(process.env.SALT_ROUNDS ?? '1'),
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiration: process.env.JWT_EXPIRATION,
    webUrl: process.env.WEB_APP_URL,
    corsOrigins: process.env.CORS_ORIGINS?.split(','),
    privyAppId: process.env.PRIVY_APP_ID,
    privyAppSecret: process.env.PRIVY_APP_SECRET,
    privyVerificationKey: process.env.PRIVY_VERIFICATION_KEY,
  };

  const postgres: SQLConfiguration = {
    name: process.env.POSTGRES_DB_NAME,
    host: process.env.POSTGRES_DB_HOST,
    port: parseInt(process.env.POSTGRES_DB_PORT ?? '5432'),
    user: process.env.POSTGRES_DB_USER,
    password: process.env.POSTGRES_DB_PASSWORD,
  };

  const mongo: MongoConfiguration = {
    uri: process.env.MONGO_DB_URI,
  };

  const digitalOcean = {
    cdnEndpoint: process.env.DIGITAL_OCEAN_SPACES_CDN_ENDPOINT,
    spacesEndpoint: process.env.DIGITAL_OCEAN_SPACES_ENDPOINT,
    rootFolder: process.env.DIGITAL_OCEAN_ROOT_FOLDER,
    key: process.env.DIGITAL_OCEAN_SPACES_KEY,
    secret: process.env.DIGITAL_OCEAN_SPACES_SECRET,
    bucket: process.env.DIGITAL_OCEAN_BUCKET,
  } as DigitalOceanConfiguration;

  const web3: Web3Configuration = {
    contractAddress: process.env.CONTRACT_ADDRESS,
    rpcUrl: process.env.WEB3_RPC_URL,
  };

  const cpaSociety: CpaSocietyConfiguration = {
    apiKey: process.env.CPA_SOCIETY_API_KEY,
    apiUser: process.env.CPA_SOCIETY_API_USER,
    apiUrl: process.env.CPA_SOCIETY_API_URL,
  };

  const anthropic: AnthropicConfiguration = {
    apiKey: process.env.ANTHROPIC_API_KEY,
  };

  return { app, postgres, mongo, digitalOcean, web3, cpaSociety, anthropic };
};
