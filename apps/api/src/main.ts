import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.disable('x-powered-by');
  if (process.env.TRUST_PROXY === 'true' || process.env.NODE_ENV === 'production') {
    expressApp.set('trust proxy', 1);
  }

  app.use((request: import('express').Request, response: import('express').Response, next: import('express').NextFunction) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (process.env.NODE_ENV === 'production') {
      response.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    const start = Date.now();
    response.once('finish', () => {
      if (response.statusCode >= 500 || Date.now() - start > 3000) {
        console.error(JSON.stringify({ event: 'store.request', method: request.method,
          path: request.route?.path || 'unknown', status: response.statusCode, durationMs: Date.now() - start }));
      }
    });
    next();
  });

  app.setGlobalPrefix('api/v1');

  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? ['http://localhost:3000'],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  if (process.env.NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Charghad Hejab API')
      .setDescription('E-commerce REST API for Web Storefront, Mobile App & Future Parsik Accounting Integration')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = Number(process.env.API_PORT) || 4000;
  const host = process.env.API_HOST;
  if (host) await app.listen(port, host);
  else await app.listen(port);
  console.log(`Charghad API running on http://localhost:${port}/api/v1`);
  console.log(`Swagger Docs available at http://localhost:${port}/api/docs`);
}

bootstrap();
