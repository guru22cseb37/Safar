import { env } from './config/env.js';
import { ensureDatabaseConnected } from './config/db.js';
import { createApp } from './app.js';

const app = createApp();

if (!env.isVercel && env.nodeEnv !== 'test') {
  ensureDatabaseConnected().finally(() => {
    app.listen(env.port, () => {
      console.log(`[Safar API] Listening on http://localhost:${env.port}`);
    });
  });
}

export default app;
