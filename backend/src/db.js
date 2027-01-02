// One shared pool of MySQL connections for the whole server.
import 'dotenv/config';
import mysql from 'mysql2/promise';

export const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  charset: 'utf8mb4',
  timezone: 'Z', // dates travel as UTC; the browser shows them in local time
  decimalNumbers: true, // DECIMAL columns arrive as numbers, not strings
};

export const DB_NAME = process.env.DB_NAME || 'swiftpos';

// Strict mode makes MySQL reject bad values instead of silently changing them.
export const SESSION_SQL = "SET SESSION sql_mode = 'STRICT_TRANS_TABLES,ONLY_FULL_GROUP_BY,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO', time_zone = '+00:00'";

// Unused connections close after a minute, so a free host can put the idle API and database to sleep.
export const pool = mysql.createPool({ ...dbConfig, database: DB_NAME, connectionLimit: 10, maxIdle: 5, idleTimeout: 60000 });

// Runs once for each new connection, before any other query on it.
pool.pool.on('connection', (connection) => connection.query(SESSION_SQL));

/** Online, the database may still be waking up, so connecting is tried for a while. Locally it fails at once. */
export async function whenReady(connect) {
  for (let triesLeft = process.env.NODE_ENV === 'production' ? 10 : 1; ; triesLeft -= 1) {
    try {
      return await connect();
    } catch (err) {
      if (triesLeft <= 1) throw err;
      console.log(`Waiting for the database (${err.code || err.message})...`);
      await new Promise((resolve) => { setTimeout(resolve, 3000); });
    }
  }
}

/** Runs work(db) so that all its changes are saved, or none if anything fails. */
export async function transaction(work) {
  const db = await pool.getConnection();
  try {
    await db.beginTransaction();
    const result = await work(db);
    await db.commit();
    return result;
  } catch (err) {
    await db.rollback();
    throw err;
  } finally {
    db.release();
  }
}
