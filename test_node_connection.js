import pool from './server/config/db.js';

async function testConnection() {
  try {
    console.log("Testing connection with current configuration...");
    const res = await pool.query('SELECT NOW()');
    console.log("SUCCESS! Database time is:", res.rows[0].now);
  } catch (err) {
    console.error("CONNECTION ERROR:", err);
  } finally {
    await pool.end();
  }
}

testConnection();
