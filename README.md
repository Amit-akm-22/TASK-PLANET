# TaskPlanet Social — Mini Social Media Application

A full-stack MERN social media platform inspired by the TaskPlanet mobile application. Designed with a centered mobile-app shell (`440px` max width on desktop and full-width responsive layout on mobile), JWT authentication via HTTP-only cookies, MongoDB persistence using strictly two collections (`users` and `posts`), Cloudinary image hosting, optimistic likes, embedded comments, user profiles, and dark/light theme support.

---

## Live Links (Placeholders)

- **GitHub Repository:** `<your-github-repo-url>`
- **Live Frontend URL (Vercel):** `<your-live-frontend-url>`
- **Live Backend API URL (Render):** `<your-live-backend-url>`

---

## Features

- **Authentication & Session Management**
  - Signup with Full Name, Username, Email, Password, and Confirm Password validation.
  - Login using either Email or Username + Password.
  - Passwords hashed with `bcryptjs`; JWT signed and stored in secure `httpOnly` cookies.
  - Protected frontend routes and protected backend REST endpoints.
- **Mobile-First TaskPlanet UI**
  - Centered `440px` mobile-app frame on desktop and tablet screens, full-width on mobile viewports.
  - Compact Top Navigation Bar with `Social` title, points indicator, wallet balance badge, dark/light mode toggle, and circular profile completion avatar.
  - Debounced Search Bar (`Search promotions, users, posts...`) returning matching users and posts.
  - Fixed 6-tab Blue Bottom Navigation (`Home`, `Tasks`, `Promote`, `Social`, `Leader Board`, `Chat`).
- **Daily Social Rewards (UI State)**
  - Tracks daily `Publish Your 1st Post` (`+100 Pts`) and `Like & Comment on Posts` (`+5 Pts` per post, up to `0 / 15`) in local state per user/day, preventing duplicate points from repeated like/unlike actions.
- **Create Post & Media Uploads**
  - Supports text-only posts, image-only posts, and combined text + image posts.
  - `All Posts` and `Promotions` categories, quick emoji picker, character counter (`2,000` max), live image preview, and image removal.
  - Validates image MIME types (`JPG`, `PNG`, `WEBP`, `GIF`), magic bytes, and size (`<= 5 MB`) before uploading directly to Cloudinary.
- **Social Feed, Likes & Comments**
  - Feed tabs: `All Post`, `For You`, `Most Liked`, `Most Commented`, and `Promotions`, plus pagination (`Load More Posts`), loading skeletons, and empty/error states.
  - Optimistic like/unlike toggle with automatic rollback on API failure, atomic MongoDB updates preventing duplicate likes, `"Liked by ..."` summary, and a Liked-By modal.
  - Bottom-sheet Comments modal displaying post preview, populated commenter avatars/usernames, timestamps, validation (`1–500` chars), and duplicate-submit protection.
  - Post owner three-dot menu allowing deletion (with Cloudinary asset cleanup).
- **User Profile**
  - View own profile (`/profile`) or other users' profiles (`/profile/:id`).
  - Displays avatar ring, full name, `@username`, email (owner only), account creation date, total posts, likes earned, comments count, and user posts / liked posts tabs.
  - Edit Profile modal to update Full Name and upload or remove Avatar via Cloudinary.

---

## Technology Stack

**Frontend**
- React.js 18 + Vite
- React Router DOM
- Axios (`withCredentials: true`)
- Plain CSS3 (No Tailwind CSS)
- Lucide React Icons

**Backend**
- Node.js + Express.js
- MongoDB + Mongoose (`users` & `posts` collections only)
- JSON Web Tokens (`jsonwebtoken`) + `cookie-parser`
- `bcryptjs`
- `multer` + `cloudinary`
- `helmet`, `cors`, `express-rate-limit`

---

## Screenshots

Reference UI screenshots used during design are located in the project root:
- Social Feed & Daily Rewards (`Screenshot 2026-12-19 191021.png`, `Screenshot 2026-12-19 192129.png`)
- Post Card & Interactions (`Screenshot 2026-12-19 192114.png`)
- Profile Pages (`Screenshot 2026-12-19 192332.png`, `Screenshot 2026-12-19 192407.png`)

*(Replace or add live deployed app screenshots here before final submission.)*

---

## Folder Structure

```text
TASKPLANET/
├── backend/
│   ├── config/
│   │   ├── cloudinary.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── commentController.js
│   │   ├── postController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── uploadMiddleware.js
│   ├── models/
│   │   ├── Post.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── postRoutes.js
│   │   └── userRoutes.js
│   ├── tests/
│   │   └── api.test.js
│   ├── utils/
│   │   └── generateToken.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Avatar.jsx
│   │   │   ├── BottomNavigation.jsx
│   │   │   ├── CommentModal.jsx
│   │   │   ├── CreatePost.jsx
│   │   │   ├── EditProfileModal.jsx
│   │   │   ├── LikesModal.jsx
│   │   │   ├── LoadingSkeleton.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── PostCard.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── RewardsSection.jsx
│   │   │   └── SearchBar.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ThemeContext.jsx
│   │   ├── hooks/
│   │   │   └── useDebounce.js
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Placeholder.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Signup.jsx
│   │   │   └── Social.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── authService.js
│   │   │   ├── postService.js
│   │   │   └── userService.js
│   │   ├── styles/
│   │   │   ├── auth.css
│   │   │   ├── components.css
│   │   │   ├── global.css
│   │   │   └── social.css
│   │   ├── utils/
│   │   │   └── formatters.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── .gitignore
├── README.md
└── render.yaml
```

---

## Database Schema (Strictly 2 Collections)

1. **`users`** (`backend/models/User.js`)
   - `name` (String, required)
   - `username` (String, required, unique, lowercase)
   - `email` (String, required, unique, lowercase)
   - `password` (String, required, bcrypt-hashed, `select: false`)
   - `avatar` (String, optional Cloudinary URL)
   - `avatarPublicId` (String, optional, `select: false`)
   - `createdAt`, `updatedAt` (Mongoose timestamps)

2. **`posts`** (`backend/models/Post.js`)
   - `user` (ObjectId ref `User`, required)
   - `text` (String, optional, max 2,000 chars)
   - `image` (String, optional Cloudinary URL)
   - `imagePublicId` (String, optional Cloudinary public ID)
   - `category` (`'all'` | `'promotion'`)
   - `likes` (Array of ObjectId refs to `User`)
   - `comments` (Embedded array: `{ user: ObjectId ref 'User', text: String, createdAt: Date }`)
   - `createdAt`, `updatedAt` (Mongoose timestamps)

---

## Installation & Local Setup

### Prerequisites
- Node.js v18+ and npm
- MongoDB Atlas cluster (or local MongoDB server)
- Cloudinary account (for persistent post & avatar image uploads)

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB URI, JWT secret, and Cloudinary credentials, then start the server:

```bash
npm run dev
```

The backend runs on `http://localhost:5000` by default.

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Start the Vite dev server:

```bash
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

### 3. Running Tests & Production Build

```bash
# Backend integration tests (runs against local mongod + supertest)
cd backend
npm test

# Frontend production bundle check
cd frontend
npm run build
```

---

## Environment Variables

### Backend (`backend/.env.example`)
| Variable | Description |
| --- | --- |
| `PORT` | Server port (default `5000`) |
| `NODE_ENV` | `development` or `production` |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Strong random secret used to sign JWT tokens |
| `JWT_EXPIRES_IN` | Token expiration window (default `7d`) |
| `CLIENT_URL` | Allowed CORS frontend origin(s), comma-separated |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

### Frontend (`frontend/.env.example`)
| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Backend API base URL (e.g., `http://localhost:5000/api` or `https://your-api.onrender.com/api`) |

---

## MongoDB Atlas Configuration

1. Create a free cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write permissions.
3. Under **Network Access**, allow your Render outbound IPs (or `0.0.0.0/0` for Render free tier).
4. Copy the connection string (`mongodb+srv://<user>:<password>@<cluster>.mongodb.net/taskplanet_social?retryWrites=true&w=majority`) into `MONGODB_URI`.

---

## Cloudinary Configuration

1. Create a free account on [Cloudinary](https://cloudinary.com/).
2. From the **Dashboard**, copy **Cloud Name**, **API Key**, and **API Secret**.
3. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/.env` (and Render environment settings).

---

## REST API Documentation

### Health Check
- `GET /api/health` — Returns API and database connection status.

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register user (`name`, `username`, `email`, `password`, `confirmPassword`). Sets HTTP-only JWT cookie.
- `POST /api/auth/login` — Authenticate using `identifier` (email or username) and `password`. Sets HTTP-only JWT cookie.
- `GET /api/auth/me` *(Protected)* — Returns the currently logged-in user.
- `POST /api/auth/logout` — Clears authentication cookie.

### Users (`/api/users`) *(All Protected)*
- `GET /api/users/search?q=<query>` — Search users by name or username.
- `GET /api/users/:id` — Fetch user profile and post statistics.
- `PUT /api/users/profile` — Update logged-in user's `name` and/or `avatar` (`multipart/form-data`).
- `GET /api/users/:id/posts?page=1&limit=10&filter=posts|liked` — Fetch paginated posts created or liked by user.

### Posts (`/api/posts`) *(All Protected)*
- `POST /api/posts` — Create a text, image, or text+image post (`multipart/form-data`).
- `GET /api/posts?page=1&limit=10&search=&tab=all|forYou|mostLiked|mostCommented|promotions` — Fetch paginated posts and matching users.
- `GET /api/posts/:id` — Fetch a single populated post.
- `DELETE /api/posts/:id` — Delete own post and remove any attached Cloudinary image.
- `POST /api/posts/:id/like` — Toggle like/unlike atomically without duplicates.
- `GET /api/posts/:id/likes` — Get list of users who liked a post.

### Comments (`/api/posts/:id/comments`) *(All Protected)*
- `POST /api/posts/:id/comments` — Add embedded comment (`text`, 1–500 chars).
- `GET /api/posts/:id/comments` — Fetch populated comments for a post.

---

## Deployment Instructions

### Deploy Backend on Render
1. Push this repository to GitHub.
2. In Render, click **New + -> Blueprint** (uses `render.yaml`) or create a **Web Service** with:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Add environment variables (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://your-app.vercel.app`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).

### Deploy Frontend on Vercel
1. In Vercel, import the GitHub repository and set **Root Directory** to `frontend`.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. Add environment variable `VITE_API_URL=https://your-render-service.onrender.com/api`.
4. `frontend/vercel.json` includes SPA route rewrites so client routes refresh cleanly.
5. Update `CLIENT_URL` on Render to match your exact deployed Vercel domain (`https://...vercel.app`) so cross-origin `httpOnly` cookies work in production.
