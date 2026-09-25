# StudyPro

A full-stack student productivity platform. StudyPro started as a static, localStorage-only dashboard and is now backed by a real Node.js + Express + MongoDB API with JWT authentication, so your data persists per-user and follows you across devices.

Live frontend: https://diya-od.github.io/StudyPro/

## Features

- 🔐 Authentication (register, login, JWT-protected sessions)
- 📅 Timetable
- 📊 Attendance (with auto percentage + bunk/needed calculator)
- 📝 To-Do List / Assignments
- 📚 Notes (with file attachments)
- 📝 Exams (live countdowns)
- 🧮 CGPA (server-side SGPA/CGPA compute)
- 📆 Calendar
- 💻 Coding Hub (LeetCode/GitHub, DSA tracker, projects, contests)
- 📊 Student Dashboard (aggregates all of the above)

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript (Fetch API) — unchanged StudyPro UI
- **Backend:** Node.js, Express.js (ES modules)
- **Database:** MongoDB (MongoDB Atlas in production)
- **Auth:** JWT + bcryptjs
- **Security:** helmet, CORS allow-list, express-rate-limit, centralized error handling, env-based secrets

## How the frontend connects to the backend

The existing UI reads and writes through a shared localStorage helper (`SD` in `localstorage.js`). Two small scripts bridge that to the API without changing any module:

- **`api.js`** — a reusable Fetch client (`window.API`) that resolves the API base URL, attaches the JWT, and normalizes responses.
- **`cloud-sync.js`** — on login it pulls the user's data blob from `GET /api/store` into localStorage, and it mirrors every subsequent write back via a debounced `PUT /api/store`. If the backend is unreachable, everything still works offline via localStorage and re-syncs on the next successful write.

`auth.js`, `login.html`, and `signup.html` are backend-first: they register/login against the API and store the JWT under `sd_token`, falling back to the original local accounts only when the server can't be reached.

The granular REST resources (`/api/timetable`, `/api/tasks`, etc.) are fully implemented and user-scoped as well, for direct API use and testing.

---

## Project Structure

```
StudyPro/
├── (frontend — existing StudyPro HTML/CSS/JS at repo root)
│   ├── index.html, dashboard.html, timetable.html, attendance.html, ...
│   ├── api.js            ← backend API client
│   ├── cloud-sync.js     ← transparent localStorage <-> API sync
│   ├── auth.js           ← backend-first auth (+ local fallback)
│   └── localstorage.js   ← existing SD storage helper
│
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env              ← real secrets (git-ignored)
│   ├── .env.example
│   ├── config/
│   │   └── db.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Timetable.js
│   │   ├── Attendance.js
│   │   ├── Task.js
│   │   ├── Exam.js
│   │   ├── Note.js
│   │   ├── CalendarEvent.js
│   │   ├── CGPA.js
│   │   ├── Coding.js
│   │   └── Store.js       ← whole-blob per-user store (sync backbone)
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── timetableRoutes.js
│   │   ├── attendanceRoutes.js
│   │   ├── taskRoutes.js
│   │   ├── examRoutes.js
│   │   ├── noteRoutes.js
│   │   ├── calendarRoutes.js
│   │   ├── cgpaRoutes.js
│   │   ├── codingRoutes.js
│   │   └── storeRoutes.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── crudFactory.js
│   │   ├── timetableController.js
│   │   ├── attendanceController.js
│   │   ├── taskController.js
│   │   ├── examController.js
│   │   ├── noteController.js
│   │   ├── calendarController.js
│   │   ├── cgpaController.js
│   │   ├── codingController.js
│   │   └── storeController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   └── utils/
│       ├── asyncHandler.js
│       └── generateToken.js
│
├── .gitignore
└── README.md
```

---

## Local Setup

### 1. Clone the repository
```bash
git clone https://github.com/diya-od/StudyPro.git
cd StudyPro
```

### 2. Install backend dependencies
```bash
cd backend
npm install
```

### 3. Create the `.env` file
```bash
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
```

### 4. Add your MongoDB URI
Edit `backend/.env`:
```
MONGODB_URI=mongodb://127.0.0.1:27017/studypro
```
(or your MongoDB Atlas connection string — see below).

### 5. Add a JWT secret
Generate one and paste it into `backend/.env`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
```
JWT_SECRET=<the-generated-value>
```

### 6. Start the backend
```bash
npm start
# API runs at http://localhost:5000
# Health check: http://localhost:5000/api/health
```

### 7. Open the frontend
Serve the repo root (any static server works). For example:
```bash
# from the repo root
npx serve .        # or: python -m http.server 3000
```
Then open `http://localhost:3000/login.html`.

### 8. Configure the API URL
`api.js` auto-detects `http://localhost:5000/api` when running on localhost. To point at a deployed backend, set **one** of:

- A global before scripts load (e.g. in a page or a small inline script):
  ```html
  <script>window.STUDYPRO_API_URL = "https://your-backend.onrender.com/api";</script>
  ```
- Or a meta tag in the page `<head>`:
  ```html
  <meta name="studypro-api" content="https://your-backend.onrender.com/api">
  ```
- Or edit the production default at the top of `api.js`.

---

## MongoDB Atlas Setup

1. Create a free cluster at https://www.mongodb.com/atlas.
2. **Database Access** → add a database user (username + password).
3. **Network Access** → allow your IP, or `0.0.0.0/0` for a hosted backend.
4. **Connect → Drivers** → copy the connection string, e.g.:
   ```
   mongodb+srv://<user>:<password>@<cluster>.mongodb.net/studypro?retryWrites=true&w=majority
   ```
5. Put it in `backend/.env` as `MONGODB_URI` (and in your host's env vars for production).

---

## Deployment

### Frontend — GitHub Pages
The repo root is already a static site. Enable GitHub Pages (Settings → Pages → deploy from branch). Before deploying, point the frontend at your live backend using `window.STUDYPRO_API_URL` or the `studypro-api` meta tag (see step 8 above).

### Backend — Node host (Render / Railway / Fly.io / etc.)
1. Create a new **Web Service** from the repo, root directory `backend/`.
2. Build command: `npm install` — Start command: `npm start`.
3. Set environment variables:
   - `MONGODB_URI` — your Atlas string
   - `JWT_SECRET` — a long random secret
   - `JWT_EXPIRES_IN` — e.g. `30d`
   - `CLIENT_URL` — your GitHub Pages origin, e.g. `https://diya-od.github.io`
   - `NODE_ENV=production`
   - `PORT` — most hosts set this automatically
4. Make sure `CLIENT_URL` includes the exact GitHub Pages origin so CORS allows the frontend.

### Database — MongoDB Atlas
Use the Atlas cluster from the section above and allow your backend host's outbound IPs (or `0.0.0.0/0`).

---

## API Endpoints

Standard response shape:
```json
{ "success": true, "data": {} }
{ "success": false, "message": "Unauthorized" }
```
Status codes: `200` OK · `201` Created · `400` Bad Request · `401` Unauthorized · `403` Forbidden · `404` Not Found · `500` Server Error.

All `/api` routes below except auth register/login/logout require `Authorization: Bearer <token>`.

### Auth
| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | `name, email, password, username?, enrollmentNumber?, university?, course?, semester?, hint?` | Returns `{ token, user }` |
| POST | `/api/auth/login` | `email` or `identifier`, `password` | Returns `{ token, user }` |
| POST | `/api/auth/logout` | — | Client discards the token |
| GET | `/api/auth/me` | — | Current user profile |
| PUT | `/api/auth/me` | any profile field, `password?` | Update profile |

### Timetable
| GET | `/api/timetable` | list |
| POST | `/api/timetable` | create |
| PUT | `/api/timetable/:id` | update |
| DELETE | `/api/timetable/:id` | delete |

Fields: `day, slot, subject, code, room, teacher, color, startTime, endTime, time, merged`.

### Attendance
`GET/POST /api/attendance`, `PUT/DELETE /api/attendance/:id`.
Fields: `subject, code, attendedClasses, totalClasses, target`. `percentage` is auto-calculated as `(attendedClasses / totalClasses) × 100`.

### Tasks (To-Do / Assignments)
`GET/POST /api/tasks`, `PUT/DELETE /api/tasks/:id`.
Fields: `title, description, priority, dueDate, category, subject, completed, completedAt`.

### Exams
`GET/POST /api/exams`, `PUT/DELETE /api/exams/:id`.
Fields: `name, subject, examType, date, time, room, syllabus, completed`.

### Notes
`GET/POST /api/notes`, `PUT/DELETE /api/notes/:id`.
Fields: `title, content, subject, tags[], type, code, lang, color, favorite, files[]`.

### Calendar
`GET/POST /api/calendar`, `PUT/DELETE /api/calendar/:id`.
Fields: `title, description, date, startTime, endTime, end, type, color`.

### CGPA
| GET | `/api/cgpa` | Returns `{ semesters, target, cgpa }` |
| PUT | `/api/cgpa` | Body `{ semesters, target }`; SGPA & CGPA recomputed server-side |

### Coding Hub
| GET | `/api/coding` | Returns the Coding Hub document |
| PUT | `/api/coding` | Upsert `{ leetcode, dsa, contests, projects, companies, resumeChecks, profiles }` |

### Goals & Habits
`GET/POST /api/goals`, `PUT/DELETE /api/goals/:id`.
Fields: `title, description, emoji, target, progress, frequency (daily|weekly|habit|once), completed, checks, streak`.

### Dashboard (aggregated)
| GET | `/api/dashboard` | One user-scoped snapshot: `{ attendance, todayTimetable, upcomingExams, pendingTasks, recentNotes, calendarEvents, cgpa, codingStats }`. Real data only — empty when the user has none. |

### Store (sync backbone)
| GET | `/api/store` | The user's whole synced data blob |
| PUT | `/api/store` | Body `{ data: {...} }` — replace blob |
| PATCH | `/api/store/:key` | Body `{ value }` — update one bucket |

### Health
`GET /api/health` → `{ success, status: "healthy", database: "connected" }` (returns 503 with `status: "degraded"` when the database is down).

## Server-side validation

Input is validated on the server (frontend checks are only an extra layer):
- **Register:** name ≥ 2 chars, valid email, password ≥ 6 chars.
- **Task:** title required; priority ∈ {Low, Medium, High}.
- **Attendance:** subject required; `attendedClasses ≤ totalClasses`.
- **Exam:** subject + valid date.
- **Note / Calendar / Goal:** title required; calendar/exam need a valid date.

Invalid input returns `400` with `{ success: false, message }`.

---

## Security Notes

- Passwords are hashed with bcryptjs and never returned by the API.
- All data routes are JWT-protected and scoped to `req.user._id`, so one user can never read or modify another user's data.
- Auth endpoints are rate-limited (30 requests / 15 min per IP).
- Helmet sets secure headers; CORS is restricted to `CLIENT_URL`.
- Secrets live only in `.env` (git-ignored). `.env.example` documents the shape.

---

## Testing Checklist

**Authentication**
- [ ] Register a new account
- [ ] Registering a duplicate email is rejected (400)
- [ ] Login with correct credentials returns a token
- [ ] Login with a wrong password is rejected (401)
- [ ] `GET /api/auth/me` returns the logged-in user
- [ ] A protected route without a token returns 401
- [ ] Logout clears the token and redirects to login

**Timetable / Attendance / Tasks / Exams / Notes / Calendar**
- [ ] Create, read, update, delete each work from the UI
- [ ] Attendance percentage updates automatically

**CGPA**
- [ ] Adding semesters/subjects persists and CGPA/SGPA compute correctly

**Data isolation**
- [ ] User A cannot see, edit, or delete User B's data (verified: cross-user PUT/DELETE returns 404; each user's store is separate)

**Persistence**
- [ ] Data entered on one device is present after logging in from another

---

## Existing features not connected to the backend (and why)

- **AI Tutor chat** (`server.js` at the repo root, `/api/tutor/chat`) is a separate local demo server and remains as-is; it's not user data, so it wasn't migrated.
- **Third-party live stats** in the Coding Hub (LeetCode / GitHub public APIs) are fetched directly from those services at runtime. The connected usernames and cached results **are** synced (under `sd_coding_hub_profiles`), but the live fetches still hit the third-party APIs by design.
- **Client-only preferences** (theme) sync as part of the store but are also intentionally kept in localStorage so the UI paints instantly before any network call.
