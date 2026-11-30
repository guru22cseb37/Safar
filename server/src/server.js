import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

async function bootstrap() {
  await connectDatabase();
  const app = createApp();

  app.listen(env.port, () => {
    console.log(`[Safar API] Listening on http://localhost:${env.port}`);
  });
}

bootstrap();
