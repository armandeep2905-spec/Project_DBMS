import { useState, useEffect } from 'react';

const API = 'http://localhost:3000';

export default function AdminDashboard({ token }) {
  const [activeTab, setActiveTab] = useState('stats');

  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  return (
    <div className="panel fade-in">
      <h2>Admin Dashboard</h2>
      <div className="admin-tabs">
        {['stats', 'bookings', 'rooms'].map((tab) => (
          <button
            key={tab}
            id={`admin-tab-${tab}`}
            className={`admin-tab-btn ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'stats' ? '📊 Analytics' : tab === 'bookings' ? '📋 Bookings' : '🏢 Manage Rooms'}
          </button>
        ))}
      </div>

      {activeTab === 'stats'    && <StatsTab    headers={headers} />}
      {activeTab === 'bookings' && <BookingsTab headers={headers} />}
      {activeTab === 'rooms'    && <RoomsTab    headers={headers} />}
    </div>
  );
}

/* ── Analytics Tab ── */
function StatsTab({ headers }) {
  const [rooms, setRooms]   = useState([]);
  const [slots, setSlots]   = useState([]);
  const [days, setDays]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`${API}/admin/stats/rooms`, { headers }).then((r) => r.json()),
      fetch(`${API}/admin/stats/slots`, { headers }).then((r) => r.json()),
      fetch(`${API}/admin/stats/days`,  { headers }).then((r) => r.json()),
    ]).then(([r, s, d]) => {
      setRooms(r); setSlots(s); setDays(d);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading analytics…</div>;

  return (
    <div className="stats-grid fade-in">
      <div className="stat-card">
        <h3>Most Popular Rooms</h3>
        {rooms.slice(0, 10).map((r, i) => (
          <div key={i} className="stat-item">
            <span>{r.name}</span>
            <span className="stat-count">{r.total_bookings}</span>
          </div>
        ))}
      </div>
      <div className="stat-card">
        <h3>Peak Time Slots</h3>
        {slots.slice(0, 5).map((s, i) => (
          <div key={i} className="stat-item">
            <span>{s.start_time} – {s.end_time}</span>
            <span className="stat-count">{s.usage_count}</span>
          </div>
        ))}
      </div>
      <div className="stat-card">
        <h3>Bookings Per Day</h3>
        {days.slice(0, 10).map((d, i) => (
          <div key={i} className="stat-item">
            <span>{new Date(d.booking_date).toLocaleDateString('en-GB', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
            <span className="stat-count">{d.total}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Bookings Tab ── */
function BookingsTab({ headers }) {
  const [date, setDate]         = useState(new Date().toISOString().split('T')[0]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading]   = useState(false);
  const [searched, setSearched] = useState(false);

  async function handleSearch() {
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`${API}/bookings/date/${date}`, { headers });
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch { setBookings([]); }
    finally { setLoading(false); }
  }

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', marginBottom: '16px' }}>
        <div className="form-group" style={{ minWidth: '200px' }}>
          <label htmlFor="admin-booking-date">Date</label>
          <input id="admin-booking-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <button id="admin-trawl-btn" className="btn btn-primary" onClick={handleSearch}>
          Trawl Date
        </button>
      </div>

      {loading && <div className="loading">Loading…</div>}

      {!loading && searched && bookings.length === 0 && (
        <div className="empty-state"><h3>No bookings on this date</h3></div>
      )}

      {!loading && bookings.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th><th>User</th><th>Room</th><th>Time Slots</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>{b.id}</td>
                  <td>{b.user_name}</td>
                  <td>{b.room_name}</td>
                  <td>
                    <div className="slots-container" style={{ margin: 0 }}>
                      {b.slots.map((s, i) => (
                        <span key={i} className="slot-badge">{s.start_time}–{s.end_time}</span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <span className={`status-badge ${b.status === 'CONFIRMED' ? 'status-confirmed' : 'status-cancelled'}`}>
                      {b.status}
                    </span>
                  </td>
                  <td>
                    {b.status === 'CONFIRMED' && (
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={async () => {
                          const res = await fetch(`${API}/admin/bookings/${b.id}/cancel`, {
                            method: 'PATCH',
                            headers,
                          });
                          if (res.ok) handleSearch();
                          else alert('Failed to cancel booking');
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ── Rooms Tab ── */
function RoomsTab({ headers }) {
  const [subTab, setSubTab]     = useState('add');
  const [roomTypes, setRoomTypes] = useState([]);
  const [rooms, setRooms]       = useState([]);
  const [name, setName]         = useState('');
  const [typeId, setTypeId]     = useState('');
  const [capacity, setCapacity] = useState(30);
  const [msg, setMsg]           = useState('');
  const [err, setErr]           = useState('');

  useEffect(() => {
    fetch(`${API}/room_types`).then((r) => r.json()).then((d) => {
      setRoomTypes(d);
      if (d.length > 0) setTypeId(d[0].id);
    });
    fetchRooms();
  }, []);

  async function fetchRooms() {
    const res = await fetch(`${API}/admin/rooms`, { headers });
    const data = await res.json();
    setRooms(Array.isArray(data) ? data : []);
  }

  async function handleAddRoom(e) {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      const res = await fetch(`${API}/rooms`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ name, room_type_id: typeId, capacity: Number(capacity) }),
      });
      const data = await res.json();
      if (res.ok) {
        setMsg(`Room "${name}" created successfully.`);
        setName('');
        fetchRooms();
      } else {
        setErr(data.error || 'Failed to create room');
      }
    } catch { setErr('Network error'); }
  }

  async function handleDelete(roomId, roomName) {
    if (!window.confirm(`Deactivate room "${roomName}"? (Soft delete — existing bookings preserved)`)) return;
    try {
      const res = await fetch(`${API}/rooms/${roomId}`, { method: 'DELETE', headers });
      if (res.ok) {
        setMsg(`Room "${roomName}" deactivated.`);
        fetchRooms();
      } else {
        const data = await res.json();
        setErr(data.error || 'Failed to delete room');
      }
    } catch { setErr('Network error'); }
  }

  async function handleReactivate(roomId, roomName) {
    try {
      const res = await fetch(`${API}/rooms/${roomId}/reactivate`, { method: 'PATCH', headers });
      if (res.ok) {
        setMsg(`Room "${roomName}" reactivated.`);
        fetchRooms();
      } else {
        const data = await res.json();
        setErr(data.error || 'Failed to reactivate room');
      }
    } catch { setErr('Network error'); }
  }

  return (
    <div className="fade-in">
      <div className="sub-tabs">
        <button id="subtab-add" className={`sub-tab-btn ${subTab === 'add' ? 'active' : ''}`} onClick={() => { setSubTab('add'); setMsg(''); setErr(''); }}>
          ➕ Add Room
        </button>
        <button id="subtab-delete" className={`sub-tab-btn ${subTab === 'delete' ? 'active' : ''}`} onClick={() => { setSubTab('delete'); setMsg(''); setErr(''); }}>
          🏢 Manage Rooms
        </button>
      </div>

      {msg && <p className="success-msg" style={{ marginBottom: '12px' }}>{msg}</p>}
      {err && <p className="error-msg"   style={{ marginBottom: '12px' }}>{err}</p>}

      {subTab === 'add' && (
        <form onSubmit={handleAddRoom} className="form-vertical">
          <div className="form-group">
            <label htmlFor="add-room-name">Room Name</label>
            <input id="add-room-name" type="text" placeholder="e.g. LP-201" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="add-room-type">Room Type</label>
            <select id="add-room-type" value={typeId} onChange={(e) => setTypeId(e.target.value)}>
              {roomTypes.map((rt) => <option key={rt.id} value={rt.id}>{rt.type_name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="add-room-capacity">Capacity</label>
            <input id="add-room-capacity" type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} required />
          </div>
          <button id="add-room-submit" type="submit" className="btn btn-primary">Create Room</button>
        </form>
      )}

      {subTab === 'delete' && (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr><th>Name</th><th>Type</th><th>Capacity</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {rooms.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td>{r.type_name}</td>
                  <td>{r.capacity}</td>
                  <td>
                    <span className={`status-badge ${r.is_active ? 'status-confirmed' : 'status-cancelled'}`} style={{ fontSize: '0.65rem' }}>
                      {r.is_active ? 'ACTIVE' : 'INACTIVE'}
                    </span>
                  </td>
                  <td>
                    {r.is_active ? (
                      <button
                        id={`delete-room-${r.id}`}
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(r.id, r.name)}
                      >
                        Deactivate
                      </button>
                    ) : (
                      <button
                        id={`reactivate-room-${r.id}`}
                        className="btn btn-success btn-sm"
                        onClick={() => handleReactivate(r.id, r.name)}
                      >
                        Reactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
