const fs = require('fs');
const path = require('path');
const db = require('./db');

async function migrate() {
    console.log('Starting migration...');
    try {
        const sqlPath = path.join(__dirname, '../database/init.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');
        
        // Neon/PostgreSQL might have trouble with multiple statements in one query if there are triggers/functions
        // But pg.Pool.query can usually handle it if they are separated by semicolons
        // However, it's safer to split by a custom delimiter if needed or just run the whole thing.
        // Actually, pg handles multiple statements just fine.
        
        await db.query(sql);
        console.log('Migration successful: Schema initialized.');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

migrate();
