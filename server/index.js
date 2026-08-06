import 'dotenv/config';
import connectSupabase from './config/db.js';
import { initPostgresDB } from './config/postgres.js';
import { seedDemoUsers } from './utils/seedDemoUsers.js';
import app from './app.js';

connectSupabase();

const PORT = process.env.PORT || 5000;

(async () => {
  await initPostgresDB();
  await seedDemoUsers();

  app.listen(PORT, () => {
    console.log(`FleetFlow API running on port ${PORT}`);
  });
})();
