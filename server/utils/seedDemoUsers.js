import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import { query } from '../config/postgres.js';

/**
 * Seeds demo users for development / quick-start demo logins.
 * Safe to run on every boot — skips creation if user already exists.
 */
const DEMO_USERS = [
  {
    name: 'Fleet Manager',
    email: 'manager@fleetflow.io',
    password: 'Password123!',
    role: 'OWNER',
    company_name: 'FleetFlow Logistics'
  },
  {
    name: 'Dispatcher',
    email: 'dispatcher@fleetflow.io',
    password: 'Password123!',
    role: 'DRIVER',
    company_name: null
  },
  {
    name: 'Super Admin',
    email: 'admin@fleetflow.io',
    password: 'Password123!',
    role: 'SUPER_ADMIN',
    company_name: 'FleetFlow HQ'
  }
];

export const seedDemoUsers = async () => {
  try {
    for (const demo of DEMO_USERS) {
      // Check if user already exists
      const existing = await query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
        [demo.email]
      );
      if (existing.rows && existing.rows.length > 0) continue;

      const userId = uuidv4();
      const hashedPassword = await bcrypt.hash(demo.password, 10);
      const now = new Date();

      await query(
        `INSERT INTO users (id, name, email, password_hash, role, phone, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [userId, demo.name, demo.email.toLowerCase(), hashedPassword, demo.role, '9999999999', 'ACTIVE', now, now]
      );

      if (demo.role === 'OWNER' || demo.role === 'SUPER_ADMIN') {
        await query(
          `INSERT INTO owners (id, user_id, company_name, address, city, state, country, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [uuidv4(), userId, demo.company_name, 'HQ Address', 'Mumbai', 'Maharashtra', 'India', now]
        );
      }

      console.log(`[Seed] Demo user created: ${demo.email} (${demo.role})`);
    }
    console.log('[Seed] Demo users ready.');
  } catch (err) {
    console.warn('[Seed] Error seeding demo users:', err.message);
  }
};
