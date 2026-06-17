const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const db = require('./db');
const { verifyToken, verifyAdmin } = require('./authMiddleware');

const app = express();
app.use(cors());
app.use(express.json());

// =============================================================
// AUTH
// =============================================================

// POST /auth/login
app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await db.query(
      `SELECT u.id, u.name, u.email, u.password_hash, u.role_id, r.role_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, role_id: user.role_id, role: user.role_name },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role_name },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// =============================================================
// ROOM TYPES
// =============================================================

// GET /room_types
app.get('/room_types', async (req, res) => {
  try {
    const result = await db.query('SELECT id, type_name FROM room_types ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// =============================================================
// USERS
// =============================================================

// GET /users
app.get('/users', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT u.id, u.name, r.role_name FROM users u JOIN roles r ON u.role_id = r.id ORDER BY u.id`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// =============================================================
// ROOMS
// =============================================================

// GET /rooms/availability?type_id=&min_capacity=&date=
app.get('/rooms/availability', async (req, res) => {
  const { type_id, min_capacity, date } = req.query;
  try {
    const result = await db.query(
      `WITH RoomSlots AS (
        SELECT
          r.id AS room_id,
          r.name AS room_name,
          r.capacity,
          ts.id AS slot_id,
          TO_CHAR(ts.start_time, 'HH24:MI') AS start_time,
          TO_CHAR(ts.end_time, 'HH24:MI') AS end_time
        FROM rooms r
        CROSS JOIN time_slots ts
        WHERE ($1::INTEGER IS NULL OR r.room_type_id = $1)
          AND r.capacity >= $2
          AND r.is_active = TRUE
      ),
      BookedSlots AS (
        SELECT bs.slot_id, b.room_id
        FROM bookings b
        JOIN booking_slots bs ON b.id = bs.booking_id
        WHERE b.booking_date = $3
          AND b.status = 'CONFIRMED'
      )
      SELECT
        rs.room_id,
        rs.room_name,
        rs.capacity,
        rs.slot_id,
        rs.start_time,
        rs.end_time,
        CASE WHEN bk.slot_id IS NOT NULL THEN 'BOOKED' ELSE 'AVAILABLE' END AS status
      FROM RoomSlots rs
      LEFT JOIN BookedSlots bk ON rs.room_id = bk.room_id AND rs.slot_id = bk.slot_id
      ORDER BY rs.room_name, rs.start_time`,
      [type_id || null, min_capacity || 0, date]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /rooms — all active rooms
app.get('/rooms', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT r.id, r.name, r.capacity, r.is_active, rt.type_name
       FROM rooms r
       JOIN room_types rt ON r.room_type_id = rt.id
       WHERE r.is_active = TRUE
       ORDER BY r.name`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /rooms/:id/schedule?date=
app.get('/rooms/:id/schedule', async (req, res) => {
  const { id } = req.params;
  const { date } = req.query;
  try {
    const result = await db.query(
      `SELECT
         ts.id AS slot_id,
         TO_CHAR(ts.start_time, 'HH24:MI') AS start_time,
         TO_CHAR(ts.end_time, 'HH24:MI') AS end_time,
         CASE WHEN bk.slot_id IS NOT NULL THEN 'BOOKED' ELSE 'AVAILABLE' END AS status
       FROM time_slots ts
       LEFT JOIN (
         SELECT bs.slot_id
         FROM bookings b
         JOIN booking_slots bs ON b.id = bs.booking_id
         WHERE b.room_id = $1 AND b.booking_date = $2 AND b.status = 'CONFIRMED'
       ) bk ON ts.id = bk.slot_id
       ORDER BY ts.start_time`,
      [id, date]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /rooms — create room (admin)
app.post('/rooms', verifyAdmin, async (req, res) => {
  const { name, room_type_id, capacity } = req.body;
  try {
    const result = await db.query(
      `INSERT INTO rooms (name, room_type_id, capacity) VALUES ($1, $2, $3) RETURNING id`,
      [name, room_type_id, capacity]
    );
    res.status(201).json({ message: 'Room created', id: result.rows[0].id });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Room name already exists' });
    }
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /rooms/:id — soft delete (admin)
app.delete('/rooms/:id', verifyAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('UPDATE rooms SET is_active = FALSE WHERE id = $1', [id]);
    res.json({ message: 'Room deactivated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /rooms/:id/reactivate — reactivate room (admin)
app.patch('/rooms/:id/reactivate', verifyAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('UPDATE rooms SET is_active = TRUE WHERE id = $1', [id]);
    res.json({ message: 'Room reactivated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /admin/rooms — all rooms including inactive (admin)
app.get('/admin/rooms', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT r.id, r.name, r.capacity, r.is_active, rt.type_name
       FROM rooms r
       JOIN room_types rt ON r.room_type_id = rt.id
       ORDER BY r.name`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// =============================================================
// BOOKINGS
// =============================================================

// POST /bookings
app.post('/bookings', verifyToken, async (req, res) => {
  const { room_id, date, slot_ids } = req.body;
  const user_id = req.user.id;
  try {
    await db.query('CALL sp_create_booking($1, $2, $3, $4)', [
      user_id,
      room_id,
      date,
      slot_ids,
    ]);
    res.json({ message: 'Booking successful' });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
});

// GET /my-bookings
app.get('/my-bookings', verifyToken, async (req, res) => {
  const user_id = req.user.id;
  try {
    const result = await db.query(
      `SELECT
         b.id AS booking_id,
         r.name AS room_name,
         b.booking_date,
         b.status,
         json_agg(
           json_build_object(
             'start_time', TO_CHAR(ts.start_time, 'HH24:MI'),
             'end_time', TO_CHAR(ts.end_time, 'HH24:MI')
           ) ORDER BY ts.start_time
         ) AS slots
       FROM bookings b
       JOIN rooms r ON b.room_id = r.id
       JOIN booking_slots bs ON b.id = bs.booking_id
       JOIN time_slots ts ON bs.slot_id = ts.id
       WHERE b.user_id = $1
       GROUP BY b.id, r.name, b.booking_date, b.status
       ORDER BY b.booking_date DESC`,
      [user_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PATCH /bookings/:id/cancel
app.patch('/bookings/:id/cancel', verifyToken, async (req, res) => {
  const bookingId = parseInt(req.params.id);
  const userId = req.user.id;
  console.log(`CANCELLATION REQUEST: booking ${bookingId} for user ${userId}`);
  try {
    await db.query('CALL sp_cancel_booking($1, $2)', [bookingId, userId]);
    res.json({ message: 'Booking cancelled' });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
});

// PATCH /admin/bookings/:id/cancel — admin can cancel any booking
app.patch('/admin/bookings/:id/cancel', verifyAdmin, async (req, res) => {
  const bookingId = parseInt(req.params.id);
  console.log(`ADMIN CANCELLATION REQUEST: booking ${bookingId}`);
  try {
    await db.query('CALL sp_admin_cancel_booking($1)', [bookingId]);
    res.json({ message: 'Booking cancelled by admin' });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
});

// GET /bookings/date/:date (admin)
app.get('/bookings/date/:date', verifyAdmin, async (req, res) => {
  const { date } = req.params;
  try {
    const result = await db.query(
      `SELECT
         b.id,
         u.name AS user_name,
         r.name AS room_name,
         b.status,
         json_agg(
           json_build_object(
             'start_time', TO_CHAR(ts.start_time, 'HH24:MI'),
             'end_time', TO_CHAR(ts.end_time, 'HH24:MI')
           ) ORDER BY ts.start_time
         ) AS slots
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN rooms r ON b.room_id = r.id
       JOIN booking_slots bs ON b.id = bs.booking_id
       JOIN time_slots ts ON bs.slot_id = ts.id
       WHERE b.booking_date = $1
       GROUP BY b.id, u.name, r.name, b.status
       ORDER BY b.id`,
      [date]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /bookings?date=&room_id=&status= (admin, dynamic filter)
app.get('/bookings', verifyAdmin, async (req, res) => {
  const { date, room_id, status } = req.query;
  const params = [];
  let query = `
    SELECT
      b.id,
      u.name AS user_name,
      r.name AS room_name,
      b.booking_date,
      b.status,
      json_agg(
        json_build_object(
          'start_time', TO_CHAR(ts.start_time, 'HH24:MI'),
          'end_time', TO_CHAR(ts.end_time, 'HH24:MI')
        ) ORDER BY ts.start_time
      ) AS slots
    FROM bookings b
    JOIN users u ON b.user_id = u.id
    JOIN rooms r ON b.room_id = r.id
    JOIN booking_slots bs ON b.id = bs.booking_id
    JOIN time_slots ts ON bs.slot_id = ts.id
    WHERE 1=1
  `;

  if (date) {
    params.push(date);
    query += ` AND b.booking_date = $${params.length}`;
  }
  if (room_id) {
    params.push(room_id);
    query += ` AND b.room_id = $${params.length}`;
  }
  if (status) {
    params.push(status);
    query += ` AND b.status = $${params.length}`;
  }

  query += ` GROUP BY b.id, u.name, r.name, b.booking_date, b.status ORDER BY b.booking_date DESC`;

  try {
    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// =============================================================
// ADMIN STATS
// =============================================================

// GET /admin/stats/rooms
app.get('/admin/stats/rooms', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT r.name, COUNT(b.id) AS total_bookings
       FROM rooms r
       LEFT JOIN bookings b ON r.id = b.room_id AND b.status = 'CONFIRMED'
       GROUP BY r.name
       ORDER BY total_bookings DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /admin/stats/slots
app.get('/admin/stats/slots', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
         TO_CHAR(ts.start_time, 'HH24:MI') AS start_time,
         TO_CHAR(ts.end_time, 'HH24:MI') AS end_time,
         COUNT(bs.booking_id) AS usage_count
       FROM time_slots ts
       LEFT JOIN booking_slots bs ON ts.id = bs.slot_id
       LEFT JOIN bookings b ON bs.booking_id = b.id AND b.status = 'CONFIRMED'
       GROUP BY ts.id, ts.start_time, ts.end_time
       ORDER BY usage_count DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /admin/stats/days
app.get('/admin/stats/days', verifyAdmin, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT booking_date, COUNT(*) AS total
       FROM bookings
       WHERE status = 'CONFIRMED'
       GROUP BY booking_date
       ORDER BY total DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// =============================================================
// START SERVER
// =============================================================

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
