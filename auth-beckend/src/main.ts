import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { NestExpressApplication } from '@nestjs/platform-express';
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  configureApp(app);
 if (!process.env.VERCEL) {
    app.enableShutdownHooks();
  }
  const port = Number(process.env.PORT ?? 3000);

  await app.listen(port);

}
bootstrap().catch((err) => {
  console.error('Failed to bootstrap NestJS application:', err);
  process.exit(1);
});
