import { useState, useEffect } from 'react';

const API = 'http://localhost:3000';

export default function SearchForm({ onSearch }) {
  const [roomTypes, setRoomTypes] = useState([]);
  const [typeId, setTypeId]       = useState('');
  const [minCapacity, setMinCap]  = useState(30);
  const [date, setDate]           = useState(() => new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetch(`${API}/room_types`)
      .then((r) => r.json())
      .then((data) => {
        setRoomTypes(data);
        if (data.length > 0) setTypeId(data[0].id);
      })
      .catch(console.error);
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    onSearch({ type_id: typeId, min_capacity: minCapacity, date });
  }

  return (
    <form onSubmit={handleSubmit} className="search-form">
      <div className="form-group">
        <label htmlFor="search-room-type">Room Type</label>
        <select
          id="search-room-type"
          value={typeId}
          onChange={(e) => setTypeId(e.target.value)}
        >
          {roomTypes.map((rt) => (
            <option key={rt.id} value={rt.id}>
              {rt.type_name}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="search-min-capacity">Min Capacity</label>
        <input
          id="search-min-capacity"
          type="number"
          min={1}
          value={minCapacity}
          onChange={(e) => setMinCap(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label htmlFor="search-date">Date</label>
        <input
          id="search-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      <button id="search-submit-btn" type="submit" className="btn btn-primary">
        Search Rooms
      </button>
    </form>
  );
}
