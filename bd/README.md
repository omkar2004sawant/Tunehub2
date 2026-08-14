# TuneHub Backend

The Node.js + Express + MongoDB + Socket.IO backend for TuneHub.

## Structure

```
backend/
├── config/        # Environment, database, Cloudinary, and Socket.IO config
├── controllers/   # Route handlers (thin — delegate to services)
├── middleware/    # Auth, role guards, error handling, validation
├── models/        # Mongoose schemas
├── routes/        # Express route definitions
├── services/      # Business logic (auth, email, trending, recommendations)
├── sockets/       # Socket.IO event handlers
├── utils/         # Helpers (JWT, logger, response formatter)
└── validators/    # Express-validator schemas
```

## Setup (for later phases)

```bash
cd backend
npm install
cp .env.example .env  # fill in your values
npm run dev
```

## Tech Stack

- **Runtime:** Node.js + Express
- **Database:** MongoDB + Mongoose
- **Real-time:** Socket.IO
- **Auth:** JWT (httpOnly cookies) + email verification
- **File Storage:** Cloudinary (audio files, cover images)
- **Validation:** express-validator
