# Task Manager (MERN)

A full-stack task manager where each user registers, logs in, and manages only their own tasks. It is a MERN rewrite of my earlier Spring Boot REST API project.

**Live demo:** https://taskmanager-mern-drab.vercel.app
**Backend API:** https://taskmanager-mern-api.onrender.com

The backend runs on a free plan and sleeps when idle, so the first request after a break can take up to a minute. To try the app, click "Create one" on the login page and register your own account.

## Features

- Register and login with JWT authentication (passwords hashed with bcrypt)
- Create, edit, delete, and complete tasks, each with a priority and a due date
- Overdue tasks are highlighted in red
- Filter (All / Active / Done), search by title, sort, and pagination (6 tasks per page)
- Dark mode (saved in the browser), toast messages, loading spinners, mobile-friendly layout
- Users can only see and change their own tasks (other users' tasks return 404)
- Validation and clear error messages on both frontend and backend

## Tech Stack

- **MongoDB** with Mongoose
- **Express.js** and **Node.js** (REST API)
- **React** (Vite, React Router, Axios, plain CSS)
- **Testing:** Jest, Supertest, mongodb-memory-server
- **Deployment:** MongoDB Atlas (database), Render (API), Vercel (frontend)

## Architecture

```mermaid
flowchart LR
    A[React app] -->|Axios + JWT| B[Express API]
    B --> C[Auth middleware]
    C --> D[Controllers]
    D --> E[(MongoDB)]
```

```
taskmanager-mern/
├── client/   React frontend (pages, components, context, api)
├── server/   Express backend (routes, controllers, models, middleware, tests)
└── docs/screenshots/
```

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/auth/register | No | Create an account |
| POST | /api/auth/login | No | Log in, returns a JWT |
| GET | /api/auth/me | Yes | Current user |
| GET | /api/tasks | Yes | List my tasks (search, filter, sort, pagination) |
| POST | /api/tasks | Yes | Create a task |
| GET | /api/tasks/:id | Yes | Get one of my tasks |
| PUT | /api/tasks/:id | Yes | Update a task |
| DELETE | /api/tasks/:id | Yes | Delete a task |

## Setup and Installation

**Requirements:** Node.js 22+, and MongoDB (local, Docker, or MongoDB Atlas).

1. Clone the repository and open the folder.
2. Start MongoDB, for example with Docker:
   ```
   docker run -d --name taskmanager-mongo -p 27017:27017 mongo:7
   ```
3. Create the environment files by copying the examples:
   ```
   copy server\.env.example server\.env
   copy client\.env.example client\.env
   ```
4. Open `server/.env` and set your own long random `JWT_SECRET`. Never commit `.env` files.

## Running the Application

Backend (terminal 1):
```
cd server
npm install
npm run seed
npm run dev
```

Frontend (terminal 2):
```
cd client
npm install
npm run dev
```

Open http://localhost:5173. The seed script creates a demo user: `demo` / `Password123` with 8 sample tasks (local only).

## Running Tests

```
cd server
npm test
```

13 automated tests cover registration, login, token checks, task CRUD, search/filter/pagination, and user isolation.

## Deployment

- **Database:** MongoDB Atlas free cluster.
- **Backend:** Render Web Service (root directory `server`, build `npm install`, start `npm start`). Environment variables `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` and `NODE_ENV` are set in the Render dashboard, never in the repository.
- **Frontend:** Vercel (root directory `client`). The variable `VITE_API_URL` points to the Render API.
- The API only accepts browser requests from the frontend address set in `CLIENT_URL` (CORS).

## Screenshots

| Login | Dashboard |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Overdue task | Add/Edit modal |
|---|---|
| ![Overdue](docs/screenshots/overdue.png) | ![Modal](docs/screenshots/modal.png) |

![Dark mode](docs/screenshots/dark-mode.png)

## AI Development Experience (Code0)

I used the Code0 VS Code extension for these tasks. I checked every result myself.

### 1. Understanding the auth middleware
- **What I asked:** Explain `authMiddleware.js` line by line and say what happens with no token, a wrong token, and a valid token.
- **How it helped:** It explained the full flow of checking the token and attaching the user to the request.
- **What I verified:** I compared its answer with the real code and found that its two descriptions disagreed about the invalid-token message. The code returns `Not authorized. Invalid token.` with status 401.
- **Outcome:** I understand how protected routes work.
- Screenshots: `docs/screenshots/Task1-a-code0-explain.png`, `Task1-e-catch-block.png`

### 2. Writing a new test
- **What I asked:** Add a test where a fake token returns 401, in the style of the existing test.
- **How it helped:** It wrote the test and placed it next to the similar one.
- **What I verified:** I ran `npm test` and the count went from 10 to 11, all passing.
- **Outcome:** Better coverage of invalid-token handling.
- Screenshots: `docs/screenshots/task2-c-new-test.png`, `task2-d-test-pass.png`

### 3. Reviewing for bugs and fixing them
- **What I asked:** Review the controllers for bugs and edge cases, then fix two confirmed issues and add tests.
- **How it helped:** It listed several findings with severity and also listed what was not a bug.
- **What I verified:** I confirmed two issues in the real code myself (no maximum password length, and `search.trim()` running on non-string input). I read the full `git diff` (3 files changed) and ran the tests (13 passing).
- **Outcome:** Passwords are limited to 72 bytes (bcrypt ignores the rest), and repeated search parameters no longer cause a 500 error.
- Screenshots: `docs/screenshots/task3-a-findings.png`, `task3-c-TheFixPrompt_With_13_Passed_tests.png`

## Known Limitations

- The live backend is on a free plan: it sleeps when idle, so the first request can be slow.
- Very large `page` values in the task list are not capped.
- Login responds faster for unknown usernames than for existing ones (a possible timing difference).
- Whitespace-only passwords of 6+ characters are accepted.
- Login usernames have no maximum length (registration limits them to 30).
- `totalPages` is reported as 1 when there are no tasks.
- No password reset or email verification.
- No refresh tokens: login expires after 1 hour.