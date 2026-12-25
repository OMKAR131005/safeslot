# SlotSafe

A booking app for shared rooms and equipment that cannot be double-booked.

**Problem:** offices, colleges and labs often share rooms and equipment through a chat group or spreadsheet. Two people can claim the same hour and find out only when they both turn up. SlotSafe gives each resource hourly slots, and the database accepts one active booking per slot.

## Features

- Register, log in and log out
- Browse rooms and equipment, filtered by type
- See free, booked and unavailable hours for any day up to 14 days ahead
- Book a slot, view your bookings, and cancel upcoming ones
- Clear message and refreshed slots if someone else books first
- Admin: add resources, turn them on or off, and see every booking for a day

## Technologies

| Part | Tools |
| --- | --- |
| Frontend | React, React Router, Vite |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Validation and security | Zod, bcryptjs, JWT in an httpOnly cookie, Helmet, express-rate-limit |
| Tests | Node.js test runner, Supertest |

## Setup

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173.

**Database.** Choose one:

- **Your own MongoDB (recommended):** copy `server/.env.example` to `server/.env` and set `MONGODB_URI` to a local or Atlas address.
- **No MongoDB installed:** leave `MONGODB_URI` empty. The app downloads a development MongoDB and keeps its data in `server/.data`. The download is large.

**Demo accounts**, added when the database is empty:

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@slotsafe.test | Admin@123 |
| User | ravi@slotsafe.test | User@1234 |
| User | meera@slotsafe.test | User@1234 |

**Other commands**

```bash
npm test         # run the tests
npm run build    # build the React app
npm start        # serve the API and built app on http://localhost:5050
```

Tests also use the downloaded MongoDB. To use your own, set `TEST_MONGODB_URI` to a throwaway database, because the tests empty it.

## Architecture

```text
React page -> /api route -> login check -> validation -> controller -> Mongoose model -> MongoDB
```

```text
client/src/
  pages/        one file per screen
  components/   shared layout and messages
  context/      logged-in user
  api.js        every request goes through here
  useApi.js     loading data in components
server/src/
  routes/       URLs and the checks each one needs
  middleware/   login, validation, error handling
  controllers/  what each request does
  models/       MongoDB schemas and indexes
  utils/        slot rules, input schemas, error helpers
server/test/    unit and API tests
```

### How double booking is prevented

Checking "is this slot free?" and then saving is unsafe: two requests can both see a free slot before either saves. SlotSafe skips that check. It inserts the booking and relies on a unique index in `server/src/models/Booking.js`:

```js
{ resource: 1, date: 1, hour: 1, cancelledAt: 1 } // unique
```

Active bookings all have `cancelledAt: null`, so a second one for the same slot breaks the index. MongoDB returns error 11000 and the API answers `409 Conflict`. Cancelling sets a timestamp, which frees the slot and keeps the history.

A test sends 20 requests for one slot at the same time and expects one `201` and nineteen `409`s.

### API

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Public |
| GET | `/api/auth/me` | Logged in |
| GET | `/api/calendar` | Public |
| GET | `/api/resources` | Logged in |
| GET | `/api/resources/:id/availability?date=YYYY-MM-DD` | Logged in |
| POST, PATCH | `/api/resources`, `/api/resources/:id` | Admin |
| POST | `/api/bookings` | Logged in |
| GET | `/api/bookings/mine` | Logged in |
| DELETE | `/api/bookings/:id` | Booking owner |
| GET | `/api/bookings?date=YYYY-MM-DD` | Admin |

## Screenshots

| Pick a slot | Someone booked first |
| --- | --- |
| ![Slot picker](docs/screenshots/slots.png) | ![Conflict message](docs/screenshots/conflict.png) |

| Resources | My bookings |
| --- | --- |
| ![Resource list](docs/screenshots/resources.png) | ![My bookings](docs/screenshots/my-bookings.png) |

| Admin | Log in |
| --- | --- |
| ![Admin page](docs/screenshots/admin.png) | ![Login page](docs/screenshots/login.png) |

## AI development experience

> TODO before submitting: replace this section with your real Code0 use, and name any other AI tools you used, including the one that generated the first version of this project.

| Task | What I asked Code0 | What it got right or wrong | How I checked it | Commit |
| --- | --- | --- | --- | --- |
| TODO | | | | |
| TODO | | | | |
| TODO | | | | |

## Known limitations

- Slots are fixed at one hour, from 09:00 to 18:00.
- One timezone is used for everyone (`APP_TIMEZONE`, India by default).
- There is no limit on how many slots one person can book.
- Turning a resource off stops new bookings but does not cancel existing ones.
- There are no password reset or email notifications.
- Logging out clears the cookie, but a copied token stays valid until it expires (one day).
- The React screens have no automated tests in this repository.
