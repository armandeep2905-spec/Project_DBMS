export default function AvailabilityGrid({ data, selectedSlots, onSelectionChange }) {
  if (!data || data.length === 0) return null;

  // Build unique slots (columns), sorted by start_time
  const slotMap = {};
  for (const row of data) {
    const key = row.slot_id;
    if (!slotMap[key]) {
      slotMap[key] = { slot_id: row.slot_id, start_time: row.start_time, end_time: row.end_time };
    }
  }
  const slots = Object.values(slotMap).sort((a, b) =>
    a.start_time.localeCompare(b.start_time)
  );

  // Build unique rooms (rows), sorted by room_name
  const roomMap = {};
  for (const row of data) {
    const key = row.room_id;
    if (!roomMap[key]) {
      roomMap[key] = { room_id: row.room_id, room_name: row.room_name, capacity: row.capacity };
    }
  }
  const rooms = Object.values(roomMap).sort((a, b) =>
    a.room_name.localeCompare(b.room_name)
  );

  // Status lookup keyed by "roomId-slotId"
  const statusLookup = {};
  for (const row of data) {
    statusLookup[`${row.room_id}-${row.slot_id}`] = row.status;
  }

  // Selected lookup
  const selectedSet = new Set(selectedSlots.map((s) => `${s.room_id}-${s.slot_id}`));

  function handleCellClick(room_id, slot_id) {
    const status = statusLookup[`${room_id}-${slot_id}`];
    if (status === 'BOOKED') return;

    const alreadySelected = selectedSet.has(`${room_id}-${slot_id}`);

    // Enforce single-room constraint
    if (!alreadySelected && selectedSlots.length > 0) {
      const currentRoom = selectedSlots[0].room_id;
      if (Number(currentRoom) !== Number(room_id)) {
        alert('Please select slots for a single room at a time.');
        return;
      }
    }

    if (alreadySelected) {
      onSelectionChange(selectedSlots.filter((s) => !(s.room_id === room_id && s.slot_id === slot_id)));
    } else {
      onSelectionChange([...selectedSlots, { room_id, slot_id }]);
    }
  }

  return (
    <div className="grid-container">
      <table className="availability-table">
        <thead>
          <tr>
            <th>Room</th>
            {slots.map((s) => (
              <th key={s.slot_id}>
                {s.start_time}
                <br />
                <span style={{ fontWeight: 400, fontSize: '0.68rem', opacity: 0.75 }}>
                  {s.end_time}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rooms.map((room) => (
            <tr key={room.room_id}>
              <td>
                {room.room_name}
                <br />
                <span style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 400 }}>
                  Cap: {room.capacity}
                </span>
              </td>
              {slots.map((slot) => {
                const key    = `${room.room_id}-${slot.slot_id}`;
                const status = statusLookup[key];
                const isSelected = selectedSet.has(key);

                let cellClass = '';
                let content = '';
                if (status === 'BOOKED') {
                  cellClass = 'cell-booked';
                  content = '✕';
                } else if (isSelected) {
                  cellClass = 'cell-available cell-selected';
                  content = '✓';
                } else {
                  cellClass = 'cell-available';
                }

                return (
                  <td
                    key={slot.slot_id}
                    className={cellClass}
                    onClick={() => handleCellClick(room.room_id, slot.slot_id)}
                    title={status === 'BOOKED' ? 'Already booked' : `${room.room_name} · ${slot.start_time}–${slot.end_time}`}
                  >
                    {content}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
