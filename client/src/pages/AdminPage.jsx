import { useState } from 'react';
import { api } from '../api.js';
import Message from '../components/Message.jsx';
import { formatHour } from '../format.js';
import { useApi } from '../useApi.js';

const EMPTY = { name: '', type: 'room', location: '', description: '' };

export default function AdminPage() {
  const resources = useApi('/resources');
  const calendar = useApi('/calendar');
  const [pickedDate, setPickedDate] = useState('');
  const date = pickedDate || calendar.data?.today;
  const bookings = useApi(date ? `/bookings?date=${date}` : null);
  const [form, setForm] = useState(EMPTY);
  const [notice, setNotice] = useState(null);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function save(action, successText) {
    try {
      await action();
      setNotice({ type: 'success', text: successText });
      await resources.reload();
      return true;
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
      return false;
    }
  }

  async function add(event) {
    event.preventDefault();
    const saved = await save(
      () => api('/resources', { method: 'POST', body: form }),
      `${form.name} added.`,
    );
    if (saved) setForm(EMPTY);
  }

  const toggle = (item) =>
    save(
      () => api(`/resources/${item._id}`, { method: 'PATCH', body: { isActive: !item.isActive } }),
      `${item.name} is now ${item.isActive ? 'off' : 'on'}.`,
    );

  return (
    <>
      <h1>Admin</h1>
      <Message type={notice?.type}>{notice?.text}</Message>
      <Message type="error">{resources.error || calendar.error || bookings.error}</Message>

      <section>
        <h2>Bookings by day</h2>
        <label className="date">
          Date
          <input type="date" value={date ?? ''} onChange={(event) => setPickedDate(event.target.value)} />
        </label>
        {bookings.data?.bookings.length === 0 && <p className="muted">No bookings on this day.</p>}
        <ul className="rows">
          {bookings.data?.bookings.map((booking) => (
            <li key={booking._id}>
              <div>
                <strong>
                  {formatHour(booking.hour)} {booking.resource.name}
                </strong>
                <span>
                  {booking.user.name} ({booking.user.email})
                </span>
              </div>
              <span className="muted">{booking.purpose}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Resources</h2>
        <ul className="rows">
          {resources.data?.resources.map((item) => (
            <li key={item._id}>
              <div>
                <strong>{item.name}</strong>
                <span className="muted">{item.location}</span>
              </div>
              <span className="muted">{item.isActive ? 'On' : 'Off'}</span>
              <button className="quiet" onClick={() => toggle(item)}>
                {item.isActive ? 'Turn off' : 'Turn on'}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <form className="panel stack" onSubmit={add}>
        <h2>Add a resource</h2>
        <label>
          Name
          <input name="name" value={form.name} onChange={update} required minLength={2} maxLength={80} />
        </label>
        <label>
          Type
          <select name="type" value={form.type} onChange={update}>
            <option value="room">Room</option>
            <option value="equipment">Equipment</option>
          </select>
        </label>
        <label>
          Location
          <input name="location" value={form.location} onChange={update} required minLength={2} maxLength={80} />
        </label>
        <label>
          Description (optional)
          <input name="description" value={form.description} onChange={update} maxLength={300} />
        </label>
        <button>Add resource</button>
      </form>
    </>
  );
}
