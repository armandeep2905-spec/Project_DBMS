const bcrypt = require('bcryptjs');
const db = require('./db');

const SALT_ROUNDS = 10;

async function seed() {
  console.log('Starting seed...');

  // --- Roles ---
  await db.query(`INSERT INTO roles (role_name) VALUES ('ADMIN'), ('FACULTY') ON CONFLICT DO NOTHING`);
  console.log('Roles seeded.');

  // --- Room Types ---
  await db.query(`
    INSERT INTO room_types (type_name)
    VALUES ('Lecture Hall'), ('Lab'), ('Classroom'), ('Meeting Room')
    ON CONFLICT DO NOTHING
  `);
  console.log('Room types seeded.');

  // --- Time Slots ---
  const slots = [
    ['08:00', '08:50'], ['08:50', '09:40'], ['09:40', '10:30'], ['10:30', '11:20'],
    ['11:20', '12:10'], ['12:10', '13:00'], ['13:00', '13:50'], ['13:50', '14:40'],
    ['14:40', '15:30'], ['15:30', '16:20'], ['16:20', '17:10'], ['17:10', '18:00'],
  ];
  for (const [start, end] of slots) {
    await db.query(
      `INSERT INTO time_slots (start_time, end_time) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [start, end]
    );
  }
  console.log('Time slots seeded.');

  // --- Users ---
  const passwordHash = await bcrypt.hash('password', SALT_ROUNDS);

  // Get role IDs
  const rolesRes = await db.query(`SELECT id, role_name FROM roles`);
  const roleMap = {};
  for (const r of rolesRes.rows) roleMap[r.role_name] = r.id;

  // User 1 — ADMIN
  await db.query(
    `INSERT INTO users (name, email, password_hash, role_id)
     VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
    ['User 1', 'user1@thapar.edu', passwordHash, roleMap['ADMIN']]
  );

  // Users 2-100 — FACULTY
  for (let i = 2; i <= 100; i++) {
    await db.query(
      `INSERT INTO users (name, email, password_hash, role_id)
       VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
      [`User ${i}`, `user${i}@thapar.edu`, passwordHash, roleMap['FACULTY']]
    );
  }
  console.log('Users seeded (100 users).');

  // --- Rooms ---
  const roomTypesRes = await db.query(`SELECT id, type_name FROM room_types`);
  const rtMap = {};
  for (const rt of roomTypesRes.rows) rtMap[rt.type_name] = rt.id;

  // Labs: LP-101 to LP-110 (capacity 150 or 250 alternating)
  for (let i = 1; i <= 10; i++) {
    const cap = i % 2 === 0 ? 250 : 150;
    await db.query(
      `INSERT INTO rooms (name, room_type_id, capacity) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [`LP-10${i}`, rtMap['Lab'], cap]
    );
  }

  // Lecture Halls: LT-101 to LT-403 (12 rooms across 4 floors)
  for (let floor = 1; floor <= 4; floor++) {
    for (let room = 1; room <= 3; room++) {
      const name = `LT-${floor}0${room}`;
      const cap = floor === 1 ? 500 : 180;
      await db.query(
        `INSERT INTO rooms (name, room_type_id, capacity) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [name, rtMap['Lecture Hall'], cap]
      );
    }
  }

  // Classrooms: A-1 to A-20, B-1 to B-20, C-1 to C-20, D-1 to D-18
  const classroomBlocks = [
    { prefix: 'A', count: 20 },
    { prefix: 'B', count: 20 },
    { prefix: 'C', count: 20 },
    { prefix: 'D', count: 18 },
  ];
  for (const { prefix, count } of classroomBlocks) {
    for (let i = 1; i <= count; i++) {
      const cap = 30 + Math.floor(Math.random() * 71); // 30–100
      await db.query(
        `INSERT INTO rooms (name, room_type_id, capacity) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [`${prefix}-${i}`, rtMap['Classroom'], cap]
      );
    }
  }
  console.log('Rooms seeded.');

  // --- Bookings ---
  const usersRes = await db.query(`SELECT id FROM users`);
  const userIds = usersRes.rows.map((r) => r.id);

  const roomsRes = await db.query(`SELECT id FROM rooms WHERE is_active = TRUE`);
  const roomIds = roomsRes.rows.map((r) => r.id);

  const timeSlotsRes = await db.query(`SELECT id FROM time_slots ORDER BY id`);
  const slotIds = timeSlotsRes.rows.map((r) => r.id);

  let successCount = 0;
  for (let i = 0; i < 200; i++) {
    const userId = userIds[Math.floor(Math.random() * userIds.length)];
    const roomId = roomIds[Math.floor(Math.random() * roomIds.length)];

    // Random date within next 7 days
    const dateOffset = Math.floor(Math.random() * 7);
    const d = new Date();
    d.setDate(d.getDate() + dateOffset);
    const date = d.toISOString().split('T')[0];

    // 1–3 contiguous slots
    const numSlots = Math.floor(Math.random() * 3) + 1;
    const startIdx = Math.floor(Math.random() * (slotIds.length - numSlots));
    const chosenSlots = slotIds.slice(startIdx, startIdx + numSlots);

    try {
      await db.query('CALL sp_create_booking($1, $2, $3, $4)', [userId, roomId, date, chosenSlots]);
      successCount++;
    } catch (_) {
      // Silently ignore double-booking conflicts
    }
  }
  console.log(`Bookings seeded: ${successCount} of 200 succeeded.`);

  console.log('Seed complete!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
