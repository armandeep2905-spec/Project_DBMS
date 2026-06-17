import { useState, useEffect } from 'react';
import './App.css';
import LoginPage from './LoginPage.jsx';
import SearchForm from './SearchForm.jsx';
import AvailabilityGrid from './AvailabilityGrid.jsx';
import MyBookings from './MyBookings.jsx';
import AdminDashboard from './AdminDashboard.jsx';

const API = 'http://localhost:3000';

export default function App() {
  const [user, setUser]               = useState(null);
  const [token, setToken]             = useState(null);
  const [activeTab, setActiveTab]     = useState('book');
  const [searchResults, setSearchResults] = useState([]);
  const [searchParams, setSearchParams]   = useState(null);
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [bookingMsg, setBookingMsg]       = useState('');
  const [bookingError, setBookingError]   = useState('');
  const [booking, setBooking]             = useState(false);

  // Restore session on mount (check if token is still valid)
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser  = localStorage.getItem('user');
    if (savedToken && savedUser) {
      try {
        // Decode JWT payload to check expiry
        const payload = JSON.parse(atob(savedToken.split('.')[1]));
        if (payload.exp && payload.exp * 1000 < Date.now()) {
          // Token expired — clear stale session
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          return;
        }
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  }, []);

  function handleLogin(userData, authToken) {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('token', authToken);
    localStorage.setItem('user', JSON.stringify(userData));
  }

  function handleLogout() {
    setUser(null);
    setToken(null);
    setSearchResults([]);
    setSearchParams(null);
    setSelectedSlots([]);
    setBookingMsg('');
    setBookingError('');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  async function handleSearch(formData) {
    setBookingMsg('');
    setBookingError('');
    setSelectedSlots([]);
    setSearchParams(formData);
    const { type_id, min_capacity, date } = formData;
    const params = new URLSearchParams({ type_id, min_capacity, date });
    const res = await fetch(`${API}/rooms/availability?${params}`);
    const data = await res.json();
    setSearchResults(data);
  }

  async function handleConfirmBooking() {
    if (selectedSlots.length === 0) return;
    setBooking(true);
    setBookingMsg('');
    setBookingError('');
    const roomId = selectedSlots[0].room_id;
    const slotIds = selectedSlots.map((s) => s.slot_id);
    const date = searchParams.date;
    try {
      const res = await fetch(`${API}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ room_id: roomId, date, slot_ids: slotIds }),
      });
      const data = await res.json();
      if (res.ok) {
        setBookingMsg('✓ Booking confirmed successfully!');
        setSelectedSlots([]);
        await handleSearch(searchParams); // re-fetch to update grid
      } else {
        setBookingError(data.error || 'Booking failed');
      }
    } catch (err) {
      setBookingError('Network error. Please try again.');
    } finally {
      setBooking(false);
    }
  }

  // Get room name from selected slots
  const selectedRoomName = (() => {
    if (selectedSlots.length === 0 || searchResults.length === 0) return '';
    const roomId = selectedSlots[0].room_id;
    const room = searchResults.find((r) => r.room_id === roomId || Number(r.room_id) === Number(roomId));
    return room ? room.room_name : '';
  })();

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="app-wrapper fade-in">
      {/* Header */}
      <header className="app-header">
        <h1>🏛 Campus Facility Booking</h1>
        <div className="header-right">
          <span className="welcome-text">
            Welcome, <strong>{user.name}</strong>
            <span className="role-badge">{user.role}</span>
          </span>
          <button id="logout-btn" className="btn btn-logout btn-sm" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className="tab-nav">
        <button
          id="tab-book"
          className={`tab-btn ${activeTab === 'book' ? 'active' : ''}`}
          onClick={() => setActiveTab('book')}
        >
          Book Room
        </button>
        <button
          id="tab-mybookings"
          className={`tab-btn ${activeTab === 'my_bookings' ? 'active' : ''}`}
          onClick={() => setActiveTab('my_bookings')}
        >
          My Bookings
        </button>
        {user.role === 'ADMIN' && (
          <button
            id="tab-admin"
            className={`tab-btn ${activeTab === 'admin' ? 'active' : ''}`}
            onClick={() => setActiveTab('admin')}
          >
            Admin Dashboard
          </button>
        )}
      </nav>

      {/* Main Content */}
      <main>
        {/* Book Room Tab */}
        {activeTab === 'book' && (
          <div className="slide-in">
            <div className="panel">
              <h2>Search Available Rooms</h2>
              <SearchForm onSearch={handleSearch} />
            </div>

            {searchResults.length > 0 && (
              <div className="panel">
                <h2>Availability Grid</h2>
                <AvailabilityGrid
                  data={searchResults}
                  selectedSlots={selectedSlots}
                  onSelectionChange={setSelectedSlots}
                />

                {/* Booking Summary */}
                {selectedSlots.length > 0 && (
                  <div className="booking-summary mt-16 slide-in">
                    <p>
                      <strong>{selectedSlots.length}</strong> slot{selectedSlots.length > 1 ? 's' : ''} selected
                      {' '}in <strong>{selectedRoomName}</strong>
                      {' '}on <strong>{searchParams?.date}</strong>
                    </p>
                    <button
                      id="confirm-booking-btn"
                      className="btn btn-success"
                      onClick={handleConfirmBooking}
                      disabled={booking}
                    >
                      {booking ? 'Booking…' : '✓ Confirm Booking'}
                    </button>
                  </div>
                )}

                {bookingMsg   && <p className="success-msg mt-8 slide-in">{bookingMsg}</p>}
                {bookingError && <p className="error-msg mt-8 slide-in">{bookingError}</p>}
              </div>
            )}

            {searchResults.length === 0 && searchParams && (
              <div className="empty-state">
                <h3>No rooms found</h3>
                <p>Try adjusting your search filters.</p>
              </div>
            )}
          </div>
        )}

        {/* My Bookings Tab */}
        {activeTab === 'my_bookings' && (
          <div className="slide-in">
            <MyBookings token={token} />
          </div>
        )}

        {/* Admin Dashboard Tab */}
        {activeTab === 'admin' && user.role === 'ADMIN' && (
          <div className="slide-in">
            <AdminDashboard token={token} />
          </div>
        )}
      </main>
    </div>
  );
}
