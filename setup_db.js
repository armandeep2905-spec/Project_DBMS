const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: './backend/.env' });

async function setup() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    console.error('Error: DATABASE_URL is not set in backend/.env');
    process.exit(1);
  }

  console.log('Connecting to database to run init.sql...');
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    const sql = fs.readFileSync(path.join(__dirname, 'database', 'init.sql'), 'utf8');
    await client.query(sql);
    console.log('Schema initialized successfully.');
  } catch (err) {
    console.error('Error initializing schema:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setup();
