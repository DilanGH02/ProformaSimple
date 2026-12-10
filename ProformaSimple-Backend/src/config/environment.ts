export interface Environment {
  nodeEnv: string;
  port: number;
  allowedOrigins: string[];
  dbHost: string;
  dbPort: number;
  dbUsername: string;
  dbPassword: string;
  dbDatabase: string;
  dbPoolSize: number;
  dbSsl: boolean;
  jwtSecret: string;
  jwtExpiresIn: string;
}

export function validateEnvironment(
  values: Record<string, unknown>,
): Environment {
  const port = Number(values.PORT ?? 3010);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT debe ser un entero entre 1 y 65535.');
  }

  const dbPort = Number(values.DB_PORT ?? 3306);
  if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
    throw new Error('DB_PORT debe ser un entero entre 1 y 65535.');
  }

  const dbPoolSize = Number(values.DB_POOL_SIZE ?? 5);
  const jwtSecret = String(
    values.JWT_SECRET ?? 'profab-dev-secret-cambia-esto-en-produccion-32chars',
  ).trim();
  if (jwtSecret.length < 16) {
    throw new Error('JWT_SECRET debe tener al menos 16 caracteres.');
  }

  const allowedOrigins = String(
    values.ALLOWED_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173',
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv: String(values.NODE_ENV ?? 'development'),
    port,
    allowedOrigins,
    dbHost: String(values.DB_HOST ?? 'localhost'),
    dbPort,
    dbUsername: String(values.DB_USERNAME ?? 'root'),
    dbPassword: String(values.DB_PASSWORD ?? ''),
    dbDatabase: String(values.DB_DATABASE ?? 'proformasimple'),
    dbPoolSize: Number.isFinite(dbPoolSize) && dbPoolSize > 0 ? dbPoolSize : 5,
    dbSsl: String(values.DB_SSL ?? 'false').toLowerCase() === 'true',
    jwtSecret,
    jwtExpiresIn: String(values.JWT_EXPIRES_IN ?? '7d'),
  };
}
