import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { json, urlencoded } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { Environment } from './config/environment';
import { AllExceptionsFilter } from './filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService<Environment, true>);

  app.setGlobalPrefix('api');
  app.use(helmet());
  // Los logos de 5 MB ocupan cerca de 7 MB al codificarse en base64.
  app.use('/api/negocio', json({ limit: '8mb' }));
  app.use(json({ limit: '2mb' }));
  app.use(urlencoded({ extended: true, limit: '2mb' }));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: config.get('allowedOrigins', { infer: true }),
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.enableShutdownHooks();
  const port = config.get('port', { infer: true });
  await app.listen(port, '127.0.0.1');
  console.log(`Profab API escuchando en http://127.0.0.1:${port}/api`);
}

bootstrap().catch((error: unknown) => {
  console.error(
    'No se pudo iniciar Profab (ProformaSimple). Revisa .env y la conexión MySQL.',
    error,
  );
  process.exitCode = 1;
});
