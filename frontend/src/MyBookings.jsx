import { useState, useEffect } from 'react';

const API = 'http://localhost:3000';

export default function MyBookings({ token }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');

  useEffect(() => { fetchBookings(); }, [token]);

  async function fetchBookings() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/my-bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setBookings(data);
      else setError(data.error || 'Failed to load bookings');
    } catch { setError('Network error'); }
    finally { setLoading(false); }
  }

  async function handleCancel(bookingId) {
    try {
      const res = await fetch(`${API}/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) fetchBookings();
      else alert(data.error || 'Could not cancel booking');
    } catch { alert('Network error'); }
  }

  if (loading) return <div className="loading">Loading your bookings…</div>;
  if (error)   return <div className="error-msg">{error}</div>;

  if (bookings.length === 0) {
    return (
      <div className="empty-state">
        <h3>No bookings yet</h3>
        <p>Search for rooms and book your first slot!</p>
      </div>
    );
  }

  return (
    <div>
      <div className="panel" style={{ marginBottom: 0 }}>
        <h2>My Bookings <span className="text-muted" style={{ fontWeight: 400, fontSize: '0.85rem' }}>({bookings.length} total)</span></h2>
      </div>
      <div className="bookings-grid mt-16 fade-in">
        {bookings.map((b) => (
          <div key={b.booking_id} className="booking-card">
            <div className="booking-card-header">
              <h3>{b.room_name}</h3>
              <span className={`status-badge ${b.status === 'CONFIRMED' ? 'status-confirmed' : 'status-cancelled'}`}>
                {b.status}
              </span>
            </div>
            <p className="booking-date">
              📅 {new Date(b.booking_date).toLocaleDateString('en-GB', {
                weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
              })}
            </p>
            <div className="slots-container">
              {b.slots.map((s, i) => (
                <span key={i} className="slot-badge">{s.start_time} – {s.end_time}</span>
              ))}
            </div>
            {b.status === 'CONFIRMED' && (
              <button
                id={`cancel-booking-${b.booking_id}`}
                className="btn btn-danger btn-sm"
                onClick={() => handleCancel(b.booking_id)}
              >
                Cancel Booking
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
