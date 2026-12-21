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
  dbUseSequenceTable: boolean;
  jwtSecret: string;
  jwtExpiresIn: string;
  googleClientId: string;
  resendApiKey: string;
  mailFrom: string;
  r2AccountId: string;
  r2Endpoint: string;
  r2AccessKeyId: string;
  r2SecretAccessKey: string;
  r2BucketName: string;
  r2PublicUrl: string;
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

  const r2AccountId = String(values.R2_ACCOUNT_ID ?? '').trim();
  const rawEndpoint = String(values.R2_ENDPOINT ?? '').trim().replace(/\/+$/, '');
  const r2Endpoint =
    rawEndpoint ||
    (r2AccountId ? `https://${r2AccountId}.r2.cloudflarestorage.com` : '');

  const dbHost = String(values.DB_HOST ?? 'localhost');
  const rawSeqFlag =
    values.DB_USE_SEQUENCE_TABLE !== undefined
      ? String(values.DB_USE_SEQUENCE_TABLE).trim().toLowerCase()
      : '';
  // Por defecto se activa automáticamente cuando el host es TiDB Cloud Serverless
  // (para evitar los saltos de +4000 cuando el nodo serverless entra en reposo),
  // y se puede apagar en 1 segundo poniendo DB_USE_SEQUENCE_TABLE=false al migrar a MySQL dedicado.
  const dbUseSequenceTable =
    rawSeqFlag === 'true' ||
    (rawSeqFlag !== 'false' && /tidbcloud\.com/i.test(dbHost));

  return {
    nodeEnv: String(values.NODE_ENV ?? 'development'),
    port,
    allowedOrigins,
    dbHost,
    dbPort,
    dbUsername: String(values.DB_USERNAME ?? 'root'),
    dbPassword: String(values.DB_PASSWORD ?? ''),
    dbDatabase: String(values.DB_DATABASE ?? 'salcot'),
    dbPoolSize: Number.isFinite(dbPoolSize) && dbPoolSize > 0 ? dbPoolSize : 5,
    dbSsl: String(values.DB_SSL ?? 'false').toLowerCase() === 'true',
    dbUseSequenceTable,
    jwtSecret,
    jwtExpiresIn: String(values.JWT_EXPIRES_IN ?? '90d'),
    googleClientId: String(values.GOOGLE_CLIENT_ID ?? '').trim(),
    resendApiKey: String(values.RESEND_API_KEY ?? '').trim(),
    mailFrom: String(values.MAIL_FROM ?? 'Salcot <no-reply@salcot.app>').trim(),
    r2AccountId,
    r2Endpoint,
    r2AccessKeyId: String(values.R2_ACCESS_KEY_ID ?? '').trim(),
    r2SecretAccessKey: String(values.R2_SECRET_ACCESS_KEY ?? '').trim(),
    r2BucketName: String(values.R2_BUCKET_NAME ?? '').trim(),
    r2PublicUrl: String(values.R2_PUBLIC_URL ?? '').trim().replace(/\/+$/, ''),
  };
}
