import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Message from '../components/Message.jsx';
import { formatDate, formatHour } from '../format.js';
import { useApi } from '../useApi.js';

const STATUS = { upcoming: 'Upcoming', past: 'Past', cancelled: 'Cancelled' };

export default function MyBookingsPage() {
  const { data, error, reload } = useApi('/bookings/mine');
  const [notice, setNotice] = useState(null);

  async function cancel(booking) {
    const when = `${formatDate(booking.date)}, ${formatHour(booking.hour)}`;
    if (!window.confirm(`Cancel ${booking.resource.name} on ${when}?`)) return;
    try {
      await api(`/bookings/${booking._id}`, { method: 'DELETE' });
      setNotice({ type: 'success', text: 'Booking cancelled. The slot is free again.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
    await reload();
  }

  return (
    <>
      <h1>My bookings</h1>
      <Message type={notice?.type}>{notice?.text}</Message>
      <Message type="error">{error}</Message>
      {!data && !error && <p className="muted">Loading…</p>}
      {data?.bookings.length === 0 && (
        <p>
          You have no bookings yet. <Link to="/">Find something to book</Link>
        </p>
      )}
      <ul className="rows">
        {data?.bookings.map((booking) => (
          <li key={booking._id} className={booking.status}>
            <div>
              <strong>{booking.resource.name}</strong>
              <span>
                {formatDate(booking.date)}, {formatHour(booking.hour)}
              </span>
              {booking.purpose && <span className="muted">{booking.purpose}</span>}
            </div>
            <span className="muted">{STATUS[booking.status]}</span>
            {booking.status === 'upcoming' && (
              <button className="quiet" onClick={() => cancel(booking)}>
                Cancel
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
