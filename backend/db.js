const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

module.exports = {
  query: (text, params) => {
    console.log('EXECUTING QUERY:', text);
    return pool.query(text, params);
  },
  pool,
};