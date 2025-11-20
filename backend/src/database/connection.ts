import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema.js';

let connection: ReturnType<typeof postgres> | null = null;
let db: ReturnType<typeof drizzle> | null = null;

export function getConnection() {
  if (!connection) {
    const databaseUrl = process.env.DATABASE_URL || 'postgresql://ecomflow:ecomflow@localhost:5432/ecomflow';
    connection = postgres(databaseUrl);
  }
  return connection;
}

export function getDatabase() {
  if (!db) {
    const conn = getConnection();
    db = drizzle(conn, { schema });
  }
  return db;
}

export async function closeConnection() {
  if (connection) {
    await connection.end();
    connection = null;
    db = null;
  }
}
