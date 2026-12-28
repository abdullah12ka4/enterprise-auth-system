import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { NestExpressApplication } from '@nestjs/platform-express';
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  configureApp(app);
  app.enableShutdownHooks();
  const port = Number(process.env.PORT ?? 3000);

  await app.listen(port);

  console.log(`Authentication API running on port http://localhost:${port}`);
}
await bootstrap();
