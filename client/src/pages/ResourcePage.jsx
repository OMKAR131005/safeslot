import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Message from '../components/Message.jsx';
import { formatDate, formatHour } from '../format.js';
import { useApi } from '../useApi.js';

const LABELS = { free: 'Free', mine: 'Your booking', booked: 'Booked', unavailable: 'Unavailable' };

export default function ResourcePage() {
  const { id } = useParams();
  const calendar = useApi('/calendar');
  const [pickedDate, setPickedDate] = useState('');
  const [hour, setHour] = useState(null);
  const [purpose, setPurpose] = useState('');
  const [notice, setNotice] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const date = pickedDate || calendar.data?.today;
  const { data, error, reload } = useApi(date ? `/resources/${id}/availability?date=${date}` : null);

  // Someone else may have booked while this tab was in the background.
  useEffect(() => {
    window.addEventListener('focus', reload);
    return () => window.removeEventListener('focus', reload);
  }, [reload]);

  const canBook = data?.slots.some((slot) => slot.hour === hour && slot.status === 'free');

  async function book(event) {
    event.preventDefault();
    setIsSaving(true);
    setNotice(null);
    try {
      await api('/bookings', { method: 'POST', body: { resourceId: id, date, hour, purpose } });
      setNotice({ type: 'success', text: `Booked ${formatDate(date)}, ${formatHour(hour)}.` });
      setPurpose('');
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
    setHour(null);
    // Reload after failures too: a 409 means our slot list is out of date.
    await reload();
    setIsSaving(false);
  }

  return (
    <>
      <Link to="/">Back to all resources</Link>
      <Message type="error">{calendar.error || error}</Message>
      {data && (
        <>
          <h1>{data.resource.name}</h1>
          <p className="muted">
            {data.resource.location}. {data.resource.description}
          </p>
        </>
      )}
      {calendar.data && (
        <label className="date">
          Date
          <input
            type="date"
            value={date}
            min={calendar.data.today}
            max={calendar.data.lastDate}
            onChange={(event) => {
              setPickedDate(event.target.value);
              setHour(null);
              setNotice(null);
            }}
          />
        </label>
      )}
      {data && (
        <div className="slots" role="group" aria-label="Time slots">
          {data.slots.map((slot) => (
            <button
              key={slot.hour}
              className={`slot ${slot.status}`}
              disabled={slot.status !== 'free' || isSaving}
              aria-pressed={slot.hour === hour}
              onClick={() => {
                setHour(slot.hour);
                setNotice(null);
              }}
            >
              <strong>{formatHour(slot.hour)}</strong>
              <span>{LABELS[slot.status]}</span>
            </button>
          ))}
        </div>
      )}
      <Message type={notice?.type}>{notice?.text}</Message>
      {canBook && (
        <form className="panel stack" onSubmit={book}>
          <h2>
            {formatDate(date)}, {formatHour(hour)}
          </h2>
          <label>
            Purpose (optional)
            <input value={purpose} maxLength={120} onChange={(event) => setPurpose(event.target.value)} />
          </label>
          <button disabled={isSaving}>Book this slot</button>
        </form>
      )}
    </>
  );
}
