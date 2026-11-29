# StudyShare — Student Notes Sharing Platform

StudyShare is a full-stack academic web application where college students can upload, search, filter, preview, bookmark, and download PDF lecture notes organized by department, semester, and subject, with role-based admin moderation.

## Tech Stack

- **Frontend:** React.js (Vite), React Router v6, Tailwind CSS, Axios, Lucide React
- **Backend:** Node.js, Express.js, Multer, Helmet, CORS
- **Database:** MongoDB with Mongoose ODM (`Users`, `Notes`, `Bookmarks` collections)
- **Authentication:** Email & password with `bcryptjs` hashing and JWT bearer sessions
- **File Storage:** Cloudinary (`CLOUDINARY_*` env vars) with automatic local disk fallback (`backend/uploads/`)

## Folder Structure

```text
INTERN PROJECT/
├── .env.example
├── package.json
├── backend/
│   ├── config/          # MongoDB & Cloudinary setup
│   ├── controllers/     # Auth, Notes, Bookmarks, Admin business logic
│   ├── middleware/      # JWT auth, role guard, PDF-only Multer validation
│   ├── models/          # Mongoose schemas: User, Note, Bookmark
│   ├── routes/          # Express REST API routes
│   ├── utils/           # Sample PDF generator & academic constants
│   ├── uploads/         # Local PDF storage (fallback when Cloudinary is unset)
│   ├── app.js           # Express app
│   ├── server.js        # Server entry point
│   └── seed.js          # Seeds demo users, sample PDFs, and bookmarks
└── frontend/
    ├── src/
    │   ├── components/  # Navbar, Sidebar, Footer, NoteCard, Modals, Skeletons
    │   ├── context/     # AuthContext, ToastContext
    │   ├── pages/       # Home, Login, Register, Dashboard, Explore, Upload, Preview, MyUploads, Bookmarks, Profile, Admin
    │   └── services/    # Axios API client & PDF download helper
    ├── tailwind.config.js
    └── vite.config.js
```

## Prerequisites

1. **Node.js (v18+ LTS)** and **npm**
2. **MongoDB** (MongoDB Atlas URI or local MongoDB Community Server). *Note:* In development mode, if no local MongoDB instance is running at `MONGO_URI`, the backend automatically falls back to an in-memory MongoDB instance (`mongodb-memory-server`) and auto-seeds the demo accounts and sample PDFs so you can test immediately.
3. *(Optional)* **Cloudinary Account** for cloud PDF hosting (if omitted, PDFs are safely stored in `backend/uploads/`)

## Setup & Installation

### 1. Configure Environment Variables

Copy `backend/.env.example` to `backend/.env` (already pre-configured for local development):

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/studyshare
JWT_SECRET=replace_with_a_strong_random_jwt_secret_key_at_least_32_chars
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
MAX_PDF_SIZE_MB=15
```

> **Cloudinary Setup (Optional):** Create a free Cloudinary account and fill `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/.env`. Never place secret keys inside `frontend/`.

### 2. Install Dependencies

From the project root (on Windows PowerShell with restricted script policy, use `npm.cmd`):

```bash
npm run install:all
```

Or install manually:

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Seed Sample Notes & Demo Accounts

Make sure MongoDB is running, then run:

```bash
npm run seed
```

This generates 6 valid academic PDF files and seeds:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@studyshare.edu` | `Admin@123` |
| **Student** | `aarav@studyshare.edu` | `Student@123` |
| **Student** | `priya@studyshare.edu` | `Student@123` |

### 4. Run the Application Locally

Start the backend API server (port `5000`):

```bash
npm run dev:backend
```

In a second terminal, start the React frontend (port `5173`):

```bash
npm run dev:frontend
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Key REST API Endpoints

- `POST /api/auth/register` — Register a student account
- `POST /api/auth/login` — Authenticate and receive JWT token
- `GET /api/auth/me` — Fetch logged-in user session
- `PATCH /api/auth/profile` — Update student profile & password
- `GET /api/notes/meta` — Popular subjects, recent notes, repository totals
- `GET /api/notes` — Search, filter (`department`, `semester`, `subject`), and sort (`newest`, `popular`)
- `GET /api/notes/my` — Logged-in student's uploads and download stats
- `POST /api/notes` — Upload a PDF note (validated by MIME, `.pdf` extension, and `%PDF-` magic bytes)
- `GET /api/notes/:id` — Note details
- `GET /api/notes/:id/file?mode=preview|download` — Stream inline preview or download (increments download count)
- `PATCH /api/notes/:id` — Edit note details (owner or admin)
- `DELETE /api/notes/:id` — Delete note (owner or admin)
- `GET /api/bookmarks` — List bookmarked notes
- `POST /api/bookmarks/:noteId` — Toggle bookmark
- `DELETE /api/bookmarks/:noteId` — Remove bookmark
- `GET /api/admin/stats` — Platform analytics (admin only)
- `GET /api/admin/users` — List & search users (admin only)
- `PATCH /api/admin/users/:id` — Suspend/activate or update user role (admin only)
- `DELETE /api/admin/users/:id` — Delete student account (admin only)
- `GET /api/admin/notes` — List all notes for moderation (admin only)
- `DELETE /api/admin/notes/:id` — Remove inappropriate note (admin only)
