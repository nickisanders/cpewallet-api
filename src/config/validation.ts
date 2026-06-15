import * as Joi from 'joi';

/**
 * Validates environment entries and values
 * Make sure to add here any other .env entry that requires any kind of validation
 */
export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('dev', 'staging', 'prod', 'local')
    .default('local'),
  APP_PORT: Joi.number().default(5173),
  APP_NAME: Joi.string().required(),
  APP_VERSION: Joi.string().required(),
  APP_HOST_NAME: Joi.string().hostname().required(),
  CORS_HEADERS: Joi.string().default(''),
  CORS_METHODS: Joi.string().default('GET POST PUT DELETE OPTIONS'),
  SALT_ROUNDS: Joi.number().default(1),
  JWT_SECRET: Joi.string().required(),
  JWT_EXPIRATION: Joi.string().required(),
  CORS_ORIGINS: Joi.string().required(),

  //  WEB
  WEB_APP_URL: Joi.string().allow(null, ''),

  //  CRON JOBS
  CRON_JOBS_ENABLED: Joi.boolean().default(false),

  //  POSTGRES DATABASE SETTINGS
  POSTGRES_DB_NAME: Joi.string().allow(null, ''),
  POSTGRES_DB_HOST: Joi.string().allow(null, '').hostname(),
  POSTGRES_DB_PORT: Joi.number().allow(null, ''),
  POSTGRES_DB_USER: Joi.string().allow(null, ''),
  POSTGRES_DB_PASSWORD: Joi.string().allow(null, ''),

  //  MONGO DATABASE SETTINGS
  MONGO_DB_URI: Joi.string().allow(null, ''),

  //  PRIVY SETTINGS
  PRIVY_APP_ID: Joi.string().required(),
  PRIVY_APP_SECRET: Joi.string().required(),
  PRIVY_VERIFICATION_KEY: Joi.string().required(),

  // DIGITAL OCEAN
  DIGITAL_OCEAN_SPACES_ENDPOINT: Joi.string().required(),
  DIGITAL_OCEAN_ROOT_FOLDER: Joi.string().required(),
  DIGITAL_OCEAN_SPACES_KEY: Joi.string().required(),
  DIGITAL_OCEAN_SPACES_SECRET: Joi.string().required(),
  DIGITAL_OCEAN_BUCKET: Joi.string().required(),

  // CPA SOCIETY
  CPA_SOCIETY_API_KEY: Joi.string().required(),
  CPA_SOCIETY_API_USER: Joi.string().required(),
  CPA_SOCIETY_API_URL: Joi.string().required(),

  // ANTHROPIC
  ANTHROPIC_API_KEY: Joi.string().required(),
});
