const db = require('./db');

async function testConnection() {
  try {
    const res = await db.query('SELECT current_database(), current_user');
    console.log('Connected successfully:', res.rows[0]);

    const tables = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    console.log('Tables in database:', tables.rows.map(r => r.table_name));
  } catch (err) {
    console.error('Connection error:', err.message);
  } finally {
    await db.pool.end();
  }
}

testConnection();
