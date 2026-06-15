export enum AppEnvironment {
  Development = 'dev',
  Staging = 'staging',
  Production = 'prod',
  Local = 'local',
}

export interface AppConfiguration {
  env: AppEnvironment;
  port: number | undefined;
  name: string | undefined;
  version: string | undefined;
  hostName: string | undefined;
  webUrl: string | undefined;
  corsHeaders: string[] | undefined;
  corsMethods: string[] | undefined;
  saltRounds: number;
  jwtSecret: string | undefined;
  jwtExpiration: string | undefined;
  corsOrigins: string[] | undefined;
  privyAppId: string | undefined;
  privyAppSecret: string | undefined;
  privyVerificationKey: string | undefined;
}

export interface SQLConfiguration {
  name: string | undefined;
  host: string | undefined;
  port: number | undefined;
  user: string | undefined;
  password: string | undefined;
}

export interface MongoConfiguration {
  uri: string | undefined;
}

export interface DigitalOceanConfiguration {
  cdnEndpoint: string;
  spacesEndpoint: string;
  rootFolder: string;
  key: string;
  secret: string;
  bucket: string;
}

export interface Web3Configuration {
  contractAddress: string | undefined;
  rpcUrl: string | undefined;
}

export interface CpaSocietyConfiguration {
  apiKey: string | undefined;
  apiUser: string | undefined;
  apiUrl: string | undefined;
}

export interface AnthropicConfiguration {
  apiKey: string | undefined;
}
