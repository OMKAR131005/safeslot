import { useState } from 'react';
import { Link } from 'react-router-dom';
import Message from '../components/Message.jsx';
import { useApi } from '../useApi.js';

const FILTERS = [
  ['all', 'All'],
  ['room', 'Rooms'],
  ['equipment', 'Equipment'],
];

export default function ResourcesPage() {
  const { data, error } = useApi('/resources');
  const [filter, setFilter] = useState('all');

  const visible = (data?.resources ?? []).filter(
    (item) => item.isActive && (filter === 'all' || item.type === filter),
  );

  return (
    <>
      <h1>What do you need?</h1>
      <div className="filters" role="group" aria-label="Filter by type">
        {FILTERS.map(([value, label]) => (
          <button key={value} className="chip" aria-pressed={filter === value} onClick={() => setFilter(value)}>
            {label}
          </button>
        ))}
      </div>
      <Message type="error">{error}</Message>
      {!data && !error && <p className="muted">Loading…</p>}
      {data && visible.length === 0 && <p className="muted">Nothing to book here yet.</p>}
      <ul className="cards">
        {visible.map((item) => (
          <li key={item._id}>
            <Link to={`/resources/${item._id}`} className="panel card">
              <h2>{item.name}</h2>
              <p>{item.description}</p>
              <p className="muted">
                {item.type === 'room' ? 'Room' : 'Equipment'}, {item.location}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
