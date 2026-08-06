import 'dotenv/config';
import connectSupabase from './config/db.js';
import { initPostgresDB } from './config/postgres.js';
import app from './app.js';

connectSupabase();
initPostgresDB();

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`FleetFlow API running on port ${PORT}`);
});
