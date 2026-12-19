<div align="center">
  <img src="./docs/hero-banner.svg" alt="TaskPlanet Social — Full-Stack MERN Application" width="100%" />

  <p>
    <a href="#-features">Features</a> •
    <a href="#-tech-stack">Tech Stack</a> •
    <a href="#-architecture">Architecture</a> •
    <a href="#-quick-start">Quick Start</a> •
    <a href="#-api--deployment">API &amp; Deploy</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/MERN-Full_Stack-087cf0?style=for-the-badge" alt="MERN Stack" />
    <img src="https://img.shields.io/badge/Auth-HTTP--Only_JWT-f59e0b?style=for-the-badge" alt="HTTP-Only JWT" />
    <img src="https://img.shields.io/badge/MongoDB-2_Collections-10b981?style=for-the-badge" alt="MongoDB 2 Collections" />
    <img src="https://img.shields.io/badge/Tests-15%2F15_Passing-16a34a?style=for-the-badge" alt="15/15 Passing" />
  </p>
</div>

---

## ✨ Features

<table>
  <tr>
    <td width="50%">
      <img src="./docs/icon-auth.svg" width="38" align="left" alt="Auth" />
      <strong>Secure Cookie Auth</strong><br/>
      <sub>Signup/login via Email or Username with <code>bcryptjs</code> hashing &amp; <code>httpOnly</code> JWT cookies.</sub>
    </td>
    <td width="50%">
      <img src="./docs/icon-feed.svg" width="38" align="left" alt="Feed" />
      <strong>Interactive Social Feed</strong><br/>
      <sub>Optimistic likes, embedded comments, debounced search, pagination &amp; 5 filter tabs.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/icon-media.svg" width="38" align="left" alt="Media" />
      <strong>Cloudinary Media Uploads</strong><br/>
      <sub>MIME &amp; magic-byte validated post images &amp; avatars streamed directly to Cloudinary.</sub>
    </td>
    <td width="50%">
      <img src="./docs/icon-rewards.svg" width="38" align="left" alt="Rewards" />
      <strong>Mobile Shell &amp; Rewards</strong><br/>
      <sub>440px mobile-first frame, dark/light theme, user profiles &amp; daily reward points tracking.</sub>
    </td>
  </tr>
</table>

---

## 🧱 Tech Stack

<div align="center">
  <img src="./docs/tech-stack.svg" alt="React 18, Vite 6, Node.js & Express, MongoDB, Cloudinary, JWT" width="100%" />
</div>

---

## 🔄 Architecture

<div align="center">
  <img src="./docs/architecture.svg" alt="React Client to Express API to MongoDB & Cloudinary Flow" width="100%" />
</div>

---

## 🚀 Quick Start

```bash
# 1. Backend setup & seed sample data
cd backend
npm install
cp .env.example .env   # Add MONGODB_URI, JWT_SECRET & Cloudinary keys
npm run seed           # Optional: seeds 5 demo users & 6 posts with likes/comments
npm run dev            # Runs on http://localhost:5000

# 2. Frontend setup (new terminal)
cd frontend
npm install
npm run dev            # Runs on http://localhost:5173 (proxies /api -> :5000)
```

```bash
# Backend integration tests (15 tests)
cd backend
npm test

# Frontend production bundle check
cd frontend
npm run build
```

---

## 📚 API & Deployment

<details>
<summary><strong>REST API Endpoints</strong> (<code>/api/auth</code>, <code>/api/users</code>, <code>/api/posts</code>)</summary>

| Group | Endpoint | Description |
| --- | --- | --- |
| **Health** | `GET /api/health` | API & MongoDB connection status |
| **Auth** | `POST /api/auth/register` · `login` · `logout` | Signup, email/username login, clear cookie |
| **Auth** | `GET /api/auth/session` · `GET /api/auth/me` | Passive session check (`200`) & protected profile (`401`) |
| **Users** | `GET /api/users/search?q=` · `GET /api/users/:id` | Search users & fetch profile stats |
| **Users** | `PUT /api/users/profile` · `GET /api/users/:id/posts` | Update name/avatar & fetch user/liked posts |
| **Posts** | `GET /api/posts` · `POST /api/posts` · `DELETE /api/posts/:id` | Paginated feed (`all`, `mostLiked`, `mostCommented`, `promotions`), create & delete |
| **Engage** | `POST /api/posts/:id/like` · `GET /api/posts/:id/likes` | Atomic like/unlike toggle & liked-by list |
| **Comments** | `GET /api/posts/:id/comments` · `POST /api/posts/:id/comments` | Fetch & add embedded comments (`1–500` chars) |

</details>

<details>
<summary><strong>Environment Variables & Production Deployment (Render + Vercel)</strong></summary>

- **Backend ([`backend/.env.example`](./backend/.env.example))**: `PORT`, `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
- **Frontend ([`frontend/.env.example`](./frontend/.env.example))**: `VITE_API_URL` (optional in dev; required for Vercel → Render).
- **Render**: Blueprint [`render.yaml`](./render.yaml) (`rootDir: backend`, `npm start`, health check `/api/health`).
- **Vercel**: Root `frontend`, Vite preset, SPA rewrites in [`frontend/vercel.json`](./frontend/vercel.json); match `CLIENT_URL` on Render to your Vercel origin for cross-site cookies.

</details>

<details>
<summary><strong>Project Structure (2 MongoDB Collections: <code>users</code> &amp; <code>posts</code>)</strong></summary>

```text
TASKPLANET/
├── backend/    # Express REST API, Mongoose models (users, posts), Cloudinary, tests & seed
├── frontend/   # React 18 + Vite mobile-shell UI, Context auth/rewards, Axios services
├── docs/       # Animated 3D SVG assets for README
└── render.yaml # Render web service blueprint
```

</details>
