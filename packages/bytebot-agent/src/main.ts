import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { webcrypto } from 'crypto';
import { json, urlencoded } from 'express';

// Polyfill for crypto global (required by @nestjs/schedule)
if (!globalThis.crypto) {
  globalThis.crypto = webcrypto as any;
}

async function bootstrap() {
  console.log('Starting bytebot-agent application...');

  const app = await NestFactory.create(AppModule);

  // Configure body parser with increased payload size limit (50MB)
  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ limit: '50mb', extended: true }));

  // CORS is closed by default: the bundled UI proxies every request server-side,
  // so it never needs CORS. Set BYTEBOT_CORS_ORIGIN (comma separated) only when
  // the API is called directly from a browser.
  const corsOrigins = process.env.BYTEBOT_CORS_ORIGIN?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (corsOrigins?.length) {
    app.enableCors({
      origin: corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    });
  }

  await app.listen(process.env.PORT ?? 9991);
}

bootstrap().catch((error) => {
  // Previously this only logged: the process stayed up looking healthy while
  // doing nothing (no database, bad schema, missing config all looked "fine").
  console.error('Error starting application:', error);
  process.exit(1);
});
