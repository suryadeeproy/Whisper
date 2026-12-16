# 🫧 Whisper — Anonymous Feedback, Beautifully Simple

Whisper lets anyone spin up a private **feedback room** in seconds, share it as a link or QR
code, and watch categorized, anonymous responses roll in live — with built-in spam/profanity
filtering and real-time analytics. No sign-up. No database to install. It just works.

> Originally started as an intentionally-incomplete hackathon starter project
> (React + Express + MongoDB) for **OverClocked**, by **DevSoc AEC**. This version has been
> rebuilt into a complete, production-quality product.

---

## ✨ Features

- **Instant rooms** — create a titled feedback room and get a shareable 6-character code, link, and QR code.
- **Zero-config storage** — a tiny JSON-file database ships with the server. No MongoDB, no external services, no setup. (Swap in a real database later if you need to scale — see [Architecture](#-architecture).)
- **Categorized feedback** — General 💬, Positive 👍, Negative 👎, Suggestion 💡.
- **Live feed** — the board polls for new responses automatically, with a pulsing "Live" indicator.
- **Upvotes** — readers can upvote the feedback that resonates most; sort by *Newest* or *Top*.
- **Live analytics** — a category breakdown chart plus response/upvote/sentiment counters, updated in real time.
- **Built-in moderation** — gibberish, spam (repeated characters, empty/low-effort text), and basic profanity are rejected server-side before they ever hit the board.
- **Rate limiting** — per-IP limits on room creation and feedback submission protect against abuse.
- **Admin controls** — the room creator gets a private admin key (shown once) to delete individual feedback or close the room.
- **Fully anonymous** — no accounts, no tracking of who wrote what. Only lightweight, per-browser `localStorage` is used to remember your own upvotes and your own admin key.
- **Premium UI** — glassmorphism cards, gradient hero, dark/light theme (persisted, respects system preference), smooth Framer Motion animations, toast notifications — fully responsive.

---

## 🧱 Tech Stack

| Layer      | Tech |
|------------|------|
| Frontend   | React 18, Vite, React Router, Framer Motion, Recharts, `react-hot-toast`, `qrcode.react`, `lucide-react` |
| Backend    | Node.js, Express 4, `express-rate-limit`, Helmet, Morgan, Nanoid |
| Storage    | Zero-config JSON file (`server/data/db.json`) — swappable for MongoDB/Postgres later |
| Dev tools  | ESLint, Nodemon, Concurrently |

---

## 🚀 Getting Started

### 1. Install dependencies
From the project root, install both the server and client in one step:

```bash
npm run install:all
```

*(or manually: `cd server && npm install`, then `cd client && npm install`)*

### 2. Run it
From the project root:

```bash
npm run dev
```

This starts the API on **http://localhost:5000** and the app on **http://localhost:5173** at the
same time. Open the client URL in your browser — that's it, no database setup required.

Prefer to run them separately?

```bash
# Terminal 1
cd server && npm run dev

# Terminal 2
cd client && npm run dev
```

### 3. Build for production

```bash
npm run build      # builds the client into client/dist
npm start           # starts the API server (serve client/dist with any static host, e.g. Vercel/Netlify)
```

### Environment variables (optional)

Copy the example files if you want to customize ports or the API URL:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

| File | Variable | Default | Purpose |
|------|----------|---------|---------|
| `server/.env` | `PORT` | `5000` | API port |
| `server/.env` | `CLIENT_URL` | `http://localhost:5173` | Preferred CORS origin |
| `client/.env` | `VITE_API_URL` | `http://localhost:5000` | Where the client sends API requests |

---

## 🗂️ Project Structure

```
anonymous-feedback-app/
├── server/
│   ├── src/
│   │   ├── index.js        # Express app, all routes
│   │   ├── db.js           # Zero-config JSON-file storage layer
│   │   └── moderation.js   # Spam / profanity / sentiment heuristics
│   ├── data/db.json        # Auto-created on first run
│   └── package.json
├── client/
│   ├── src/
│   │   ├── pages/          # Home, Room, NotFound
│   │   ├── components/     # Navbar, FeedbackCard, StatsPanel, ShareModal, etc.
│   │   ├── context/        # Theme (dark/light) context
│   │   └── utils/          # API client, localStorage helpers
│   └── package.json
└── package.json             # root scripts (concurrently runs both apps)
```

---

## 🔌 API Reference

Base URL: `http://localhost:5000`

| Method | Endpoint | Description |
|--------|----------|--------------|
| `GET`  | `/api/health` | Health check |
| `POST` | `/api/rooms` | Create a room → `{ title, description }` returns `{ code, adminKey, ... }` |
| `GET`  | `/api/rooms/:code` | Get room details + feedback count |
| `DELETE` | `/api/rooms/:code` | Close a room (header `x-admin-key` required) |
| `GET`  | `/api/rooms/:code/feedbacks?sort=new\|top` | List feedback |
| `POST` | `/api/rooms/:code/feedbacks` | Submit feedback → `{ message, category }` |
| `POST` | `/api/rooms/:code/feedbacks/:id/upvote` | Upvote a piece of feedback |
| `DELETE` | `/api/rooms/:code/feedbacks/:id` | Delete feedback (header `x-admin-key` required) |
| `GET`  | `/api/rooms/:code/stats` | Category + sentiment breakdown for the analytics panel |

Valid `category` values: `general`, `positive`, `negative`, `suggestion`.

---

## 🏗️ Architecture Notes

- **Storage** is a deliberately simple JSON file (`server/data/db.json`), debounced and written
  asynchronously — this keeps the whole project runnable with a single `npm install`, which
  matters a lot for judges/reviewers spinning up a demo quickly. For real production scale,
  swap `server/src/db.js` for a real database (the rest of the app only talks to `db.raw.rooms`
  / `db.raw.feedbacks`, so the change is localized).
- **Moderation & AI analysis** (`server/src/moderation.js`) is a dependency-free language engine:
  it rejects empty/gibberish/spammy text, blocks profanity, slurs, threats and personal attacks
  (including obfuscated spellings like `f*ck`, `sh1t`, `f u c k`, plus Hinglish and a few other
  languages), and classifies every message as positive / neutral / negative. The sentiment model
  understands a large lexicon, phrases and idioms, negation ("not good"), intensifiers, contrast
  ("great content but terrible audio"), sarcasm, emoji, star ratings and multi-sentence feedback.
  It runs in a few milliseconds per message with no external API or ML model.
- **Anonymity model**: the server never stores IP-to-message links beyond in-memory rate
  limiting (which resets on restart and isn't persisted). The only data saved per feedback is
  the message, category, timestamp, and upvote count.

---

## 🧭 Roadmap Ideas

- WebSocket-based push updates instead of polling
- CSV/PDF export of a room's feedback
- Custom room themes / branding
- Swap JSON storage for Postgres/MongoDB with an adapter interface
- Multi-language moderation & sentiment scoring

---

## 🤝 Contributing

This project is friendly to contributions — see the "Roadmap Ideas" above for a starting point,
or open an issue with your own idea.

1. Fork the repository
2. Create a branch: `git checkout -b feature/your-feature-name`
3. Commit your changes: `git commit -m "Add: your feature description"`
4. Push and open a Pull Request

---

## 📄 License

MIT — see [LICENSE](./LICENSE).

---

Built for **OverClocked**, by **DevSoc AEC**. Happy hacking! 💻✨

## Live sentiment analytics improvements

The live room dashboard now separates **feedback category** (General, Positive, Negative, Suggestion) from **sentiment** (Positive, Neutral, Negative). Each feedback card displays both labels. The analytics panel shows sentiment counts and percentages, an overall sentiment balance score, and a separate feedback-category chart.

Sentiment is still estimated locally by the existing rule-based `server/src/moderation.js` engine. It does not call an external AI model and should be treated as an estimate, especially for sarcasm, slang, multilingual messages, and very short feedback. Existing feedback records without a stored sentiment are classified when returned by the API and included in statistics.

To run after updating:

1. Start the backend from the `server` folder with `npm run dev`.
2. Start the frontend from the `client` folder with `npm run dev`.
3. Refresh the room page and submit new test feedback.
