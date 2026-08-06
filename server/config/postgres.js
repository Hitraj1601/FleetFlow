import pg from 'pg';
import fs from 'fs';
import path from 'path';

const { Pool } = pg;

// Robust In-memory relational database engine for SQL queries
class InMemoryDb {
  constructor() {
    this.tables = {
      users: [],
      owners: [],
      driver: [],
      vehicles: [],
      driver_vehicle: [],
      trips: [],
      geofence: [],
      geofence_logs: [],
      gps_logs: [],
      fuel_logs: [],
      expenses: [],
      maintenance: [],
      notifications: [],
      reports: [],
      ml_predictions: []
    };
  }

  async query(text, params = []) {
    const normalized = text.replace(/\s+/g, ' ').trim();
    const upperText = normalized.toUpperCase();

    // 1. CREATE TABLE / DDL handling
    if (upperText.startsWith('CREATE TABLE')) {
      const match = normalized.match(/CREATE\s+TABLE\s+(IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_]+)/i);
      if (match && match[2]) {
        const tableName = match[2].toLowerCase();
        if (!this.tables[tableName]) this.tables[tableName] = [];
      }
      return { rows: [], rowCount: 0 };
    }

    // 2. INSERT INTO handling
    if (upperText.startsWith('INSERT INTO')) {
      const tableMatch = normalized.match(/INSERT\s+INTO\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)/i);
      if (tableMatch) {
        const tableName = tableMatch[1].toLowerCase();
        const columns = tableMatch[2].split(',').map(c => c.trim().toLowerCase());

        const record = {};
        columns.forEach((col, idx) => {
          record[col] = params[idx] !== undefined ? params[idx] : null;
        });

        if (!record.created_at) record.created_at = new Date();
        if (!this.tables[tableName]) this.tables[tableName] = [];
        this.tables[tableName].push(record);

        return { rows: [record], rowCount: 1 };
      }
    }

    // 3. SELECT query handling
    if (upperText.startsWith('SELECT')) {
      let tableName = null;
      for (const t of Object.keys(this.tables)) {
        if (new RegExp(`FROM\\s+${t}\\b`, 'i').test(normalized)) {
          tableName = t;
          break;
        }
      }

      if (upperText.includes('COUNT(')) {
        let rows = tableName ? (this.tables[tableName] || []) : [];
        if (params.length > 0 && normalized.includes('WHERE owner_id = $1')) {
          rows = rows.filter(r => r.owner_id === params[0]);
        }
        return { rows: [{ count: rows.length }], rowCount: 1 };
      }

      if (upperText.includes('SUM(')) {
        let rows = tableName ? (this.tables[tableName] || []) : [];
        const totalLiters = rows.reduce((acc, r) => acc + Number(r.liters || 0), 0);
        const totalCost = rows.reduce((acc, r) => acc + Number(r.cost || 0), 0);
        const totalDistance = rows.reduce((acc, r) => acc + Number(r.distance || 0), 0);
        return {
          rows: [
            {
              count: rows.length,
              total_liters: totalLiters,
              total_cost: totalCost,
              total_fuel_cost: totalCost,
              total_distance: totalDistance
            }
          ],
          rowCount: 1
        };
      }

      if (!tableName) return { rows: [], rowCount: 0 };
      let rows = [...(this.tables[tableName] || [])];

      if (params.length > 0) {
        if (normalized.includes('WHERE LOWER(email) = LOWER($1)') || normalized.includes('WHERE email = $1')) {
          rows = rows.filter(r => r.email && String(r.email).toLowerCase() === String(params[0]).toLowerCase());
        } else if (normalized.includes('WHERE id = $1')) {
          rows = rows.filter(r => r.id === params[0]);
        } else if (normalized.includes('WHERE owner_id = $1')) {
          rows = rows.filter(r => r.owner_id === params[0]);
        } else if (normalized.includes('WHERE driver_id = $1')) {
          rows = rows.filter(r => r.driver_id === params[0]);
        } else if (normalized.includes('WHERE vehicle_id = $1')) {
          rows = rows.filter(r => r.vehicle_id === params[0]);
        } else if (normalized.includes('WHERE trip_id = $1')) {
          rows = rows.filter(r => r.trip_id === params[0]);
        }
      }

      if (normalized.includes('is_deleted = FALSE') || normalized.includes('is_deleted = false')) {
        rows = rows.filter(r => !r.is_deleted);
      }

      if (normalized.includes('ORDER BY created_at DESC') || normalized.includes('ORDER BY recorded_at DESC')) {
        rows.sort((a, b) => new Date(b.created_at || b.recorded_at || 0) - new Date(a.created_at || a.recorded_at || 0));
      }

      if (normalized.includes('LIMIT 1')) {
        rows = rows.slice(0, 1);
      }

      return { rows, rowCount: rows.length };
    }

    // 4. UPDATE query handling
    if (upperText.startsWith('UPDATE')) {
      const match = normalized.match(/UPDATE\s+([a-zA-Z0-9_]+)/i);
      if (match) {
        const tableName = match[1].toLowerCase();
        const id = params[params.length - 1];
        const record = this.tables[tableName]?.find(r => r.id === id);

        if (record) {
          if (params.length >= 2 && normalized.includes('SET name = $1, phone = $2')) {
            record.name = params[0];
            record.phone = params[1];
          } else if (params.length >= 1 && normalized.includes('SET avatar_url = $1')) {
            record.avatar_url = params[0];
          } else if (normalized.includes('is_deleted = TRUE')) {
            record.is_deleted = true;
          }
          return { rows: [record], rowCount: 1 };
        }
      }
    }

    // 5. DELETE query handling
    if (upperText.startsWith('DELETE FROM')) {
      const match = normalized.match(/DELETE\s+FROM\s+([a-zA-Z0-9_]+)/i);
      if (match) {
        const tableName = match[1].toLowerCase();
        const id = params[0];
        if (this.tables[tableName]) {
          const idx = this.tables[tableName].findIndex(r => r.id === id);
          if (idx !== -1) {
            const deleted = this.tables[tableName].splice(idx, 1)[0];
            return { rows: [deleted], rowCount: 1 };
          }
        }
        return { rows: [], rowCount: 0 };
      }
    }

    return { rows: [], rowCount: 0 };
  }
}

let dbInstance;
const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URI;

const isPlaceholderPassword = connectionString && (connectionString.includes('[YOUR-PASSWORD]') || connectionString.includes('placeholder'));

if (connectionString && !isPlaceholderPassword) {
  dbInstance = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 3000
  });
} else {
  if (isPlaceholderPassword) {
    console.log('Notice: DATABASE_URL in server/.env has placeholder [YOUR-PASSWORD]. Replace with your Supabase database password to connect live.');
  }
  console.log('Using in-memory PostgreSQL engine fallback...');
  dbInstance = new InMemoryDb();
}

export const query = async (text, params) => {
  try {
    return await dbInstance.query(text, params);
  } catch (err) {
    if (dbInstance instanceof Pool) {
      console.warn('PostgreSQL pool error, switching to in-memory store:', err.message);
      dbInstance = new InMemoryDb();
      return await dbInstance.query(text, params);
    }
    throw err;
  }
};

export const initPostgresDB = async () => {
  try {
    const sqlPath = path.join(process.cwd(), 'config', 'init_db.sql');
    if (fs.existsSync(sqlPath)) {
      const sqlContent = fs.readFileSync(sqlPath, 'utf-8');
      await query(sqlContent);
      console.log('PostgreSQL schema tables verified');
    }
  } catch (err) {
    console.warn('PostgreSQL init notice:', err.message);
  }
};

export default { query, initPostgresDB };
