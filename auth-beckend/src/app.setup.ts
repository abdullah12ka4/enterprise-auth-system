import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { join } from 'node:path';

export function configureApp(app: NestExpressApplication): void {
  //Read Environment variable
  const config = app.get(ConfigService);

  // Trust only the stated number of proxies, so clients cannot fake their IP.
  app.set('trust proxy', Number(config.get('TRUST_PROXY_HOPS') ?? 0));

  app.use((helmet as any)());

  app.use(cookieParser());

  // Serve any legacy local avatar paths during local development.
  // New uploads are stored as compact WebP/JPEG data URLs in PostgreSQL so both local and Vercel work identically.
  if (!process.env.VERCEL) {
    app.useStaticAssets(join(process.cwd(), 'uploads'), {
      prefix: '/uploads/',
      setHeaders: (res) =>
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'),
    });
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: new URL(config.getOrThrow<string>('FRONTEND_URL')).origin,
    credentials: true, // lets the browser send the refresh cookie
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
}
