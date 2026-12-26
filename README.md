# TaskPlanet Social — Mini Social Post Application

A full-stack social post web application inspired by the **TaskPlanet** Social page, built with React.js, Node.js, Express, MongoDB, and pure custom CSS.

## Live Demo
- **Frontend (Vercel):** https://taskplanet-social-app-gilt.vercel.app/
- **Backend API (Render):** https://taskplanet-social-app-api.onrender.com ([Health Check](https://taskplanet-social-app-api.onrender.com/api/health))
  *(Note: Hosted on Render's free tier, so the first request after inactivity may take ~30–50 seconds to wake up.)*

## Tech Stack
- **Frontend:** React.js (Vite) + Pure Custom CSS (no TailwindCSS, no external UI component library)
- **Backend:** Node.js + Express
- **Database:** MongoDB (strictly **2 collections**: `users` and `posts`)

## Implemented Features
- **Authentication:**
  - Email, username, full name, and password signup & login (`bcryptjs` password hashing + JWT bearer auth).
  - Session persistence via `GET /api/auth/me`.
  - Email domain typo detection on signup (frontend suggestion banner + backend validation).
- **Create Post:**
  - Create posts with **text**, **image** (auto-compressed file upload or external `http(s)://` image URL), or **both**.
  - At least one of text or image is required; neither field is individually mandatory.
- **Public Feed & Pagination:**
  - Publicly viewable feed with sorting filters (`For You`, `Most Liked`, `Most Commented`, `My Posts`) and author filtering.
  - Indexed backend pagination (`page`, `limit`, `totalPosts`, `totalPages`, `hasMore`) with a **Load More Posts** control.
- **Likes & Comments (Instant UI Updates):**
  - Optimistic like/unlike toggle with atomic MongoDB updates (`$pull` / `$addToSet` + `$inc`).
  - Inline expandable comment threads with atomic comment persistence (`$push` + `$inc`).
  - Saves and displays the **usernames** of everyone who liked (`likes` array + expandable `@username` chips) or commented on a post.
- **Post Actions & UI:**
  - Delete own posts (`DELETE /api/posts/:id`), copy/share post snippet, image lightbox preview, broken-image fallback, Light/Dark theme toggle persisted in `localStorage`, and responsive mobile bottom navigation + floating `+` post button.

## Database Schema (2 Collections Only)
1. `users` (`backend/src/models/User.js`): `name`, `username` (unique), `email` (unique), hashed `password`, `timestamps`.
2. `posts` (`backend/src/models/Post.js`): `author` (`userId`, `name`, `username`), `text`, `imageUrl`, `likes` (`[String]` usernames), `likesCount`, `comments` (`[{ userId, name, username, text, createdAt }]`), `commentsCount`, `timestamps`.

## Project Structure
```text
├── backend/
│   ├── src/
│   │   ├── config/db.js              # MongoDB connection
│   │   ├── middleware/auth.js        # JWT verification middleware
│   │   ├── models/User.js            # `users` collection schema
│   │   ├── models/Post.js            # `posts` collection schema
│   │   ├── routes/authRoutes.js      # Signup, Login, Current User
│   │   ├── routes/postRoutes.js      # Feed, Create, Like, Comment, Delete
│   │   ├── utils/emailTypoCheck.js   # Common email domain typo detector
│   │   └── server.js                 # Express app, CORS, health check, error handler
│   ├── .env.example
│   ├── package-lock.json
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/client.js             # Fetch API client with Bearer token header
    │   ├── components/
    │   │   ├── AuthModal.jsx / .css
    │   │   ├── BottomNav.jsx / .css
    │   │   ├── CreatePostModal.jsx / .css
    │   │   ├── FilterTabs.jsx / .css
    │   │   ├── Navbar.jsx / .css
    │   │   └── PostCard.jsx / .css
    │   ├── context/AuthContext.jsx   # Auth state & login/signup/logout actions
    │   ├── utils/
    │   │   ├── emailTypoCheck.js     # Client-side email typo suggestion helper
    │   │   ├── imageCompress.js      # Canvas image resizer & JPEG compressor
    │   │   └── timeAgo.js            # Relative time, initials & avatar gradients
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── package-lock.json
    ├── package.json
    ├── vercel.json
    └── vite.config.js
```

## API Endpoints
- `GET /api/health` — Server health check
- `POST /api/auth/signup` — Register a new user
- `POST /api/auth/login` — Authenticate with email & password
- `GET /api/auth/me` — Get current authenticated user (Bearer token)
- `GET /api/posts` — Paginated public feed (`page`, `limit`, `sort`, `username`)
- `POST /api/posts` — Create a post (text, image, or both; auth required)
- `POST /api/posts/:id/like` — Toggle like for the signed-in username (auth required)
- `POST /api/posts/:id/comment` — Add a comment with the signed-in username (auth required)
- `DELETE /api/posts/:id` — Delete a post owned by the signed-in user (auth required)

## Local Setup

### 1. Backend
```bash
cd backend
cp .env.example .env   # Add your MONGODB_URI and JWT_SECRET
npm install
npm run dev            # Runs on http://localhost:5001
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env   # Defaults to APP_API_URL=http://localhost:5001/api
npm install
npm run dev            # Runs on http://localhost:5173
```
