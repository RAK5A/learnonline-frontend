# LearnOnline: Frontend

The website for LearnOnline, an online course and quiz platform. It is a **React** app built with **Vite** and styled with **Tailwind CSS**. It gets all its data from the Django REST API in a separate repository, [learnonline-backend](https://github.com/RAK5A/learnonline-backend), so the backend must be running too.

## Tech stack

| Part | Used |
|---|---|
| Framework | React 19 with Vite 8 |
| Styling | Tailwind CSS v4 (through the `@tailwindcss/vite` plugin, so there is no `tailwind.config.js`), plus `@tailwindcss/typography` for lesson text |
| Pages | `react-router-dom` 7 |
| Talking to the API | `axios`, with automatic login-token refresh |
| Lessons | `react-markdown` with `remark-gfm` (tables, checklists) and `rehype-highlight` (colored code blocks) |

---

## Setup

You need **Node.js 20 or newer** (which includes `npm`). Run these commands from inside the `frontend` folder.

### 1. Start the backend first

Follow the backend README until `python manage.py runserver` is running at `http://127.0.0.1:8000`.

### 2. Install the packages

```powershell
npm install
```

### 3. Create the `.env` file

```powershell
Copy-Item .env.example .env
```

macOS/Linux: `cp .env.example .env`

It holds one setting, the address of the API:

```
VITE_API_URL=http://127.0.0.1:8000/api
```

Everything in this file ends up in the browser, so never put secrets here.

### 4. Start the website

```powershell
npm run dev
```

Open **http://localhost:5173**. Use `localhost`, not `127.0.0.1`: the backend only accepts requests from the address in its `CORS_ALLOWED_ORIGINS` setting.

### Demo accounts

These exist after running `python manage.py seed_demo` in the backend:

| Username | Password | Role |
|---|---|---|
| `demo_instructor` | `demo12345` | Instructor |
| `demo_student` | `demo12345` | Student |
| *(the backend superuser)* | *(its password)* | Admin |

---

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server at `http://localhost:5173`. Changes appear as soon as you save. |
| `npm run build` | Build the finished site into `dist/` |
| `npm run preview` | Serve the built `dist/` folder, to check the build |
| `npm run lint` | Check the code for mistakes with ESLint |

---

## Pages

The navbar changes with the user's role. Pages the user isn't allowed to open send them to the login page (when logged out) or the home page (wrong role).

**Everyone**

| Address | Page |
|---|---|
| `/` | Home: welcome section, featured courses, newest courses |
| `/courses` | Catalog with search and category filter |
| `/courses/:id` | Course page: description, curriculum, instructor, Enroll button |
| `/login`, `/register` | Log in, or sign up as a student. Clicking Enroll while logged out comes back to the same course after login. |
| `/logout` | Logs out and goes to the home page (the "Log out" button opens this) |

**Students**

| Address | Page |
|---|---|
| `/my-learning` | Dashboard: enrolled courses with progress bars, and quiz results |
| `/learn/:courseId` | Course player: one unit per page, lessons in Markdown with a Copy button on code, "Mark complete", and the sidebar |
| `/learn/:courseId/quiz/:lessonId` | A lesson's quiz, scored by the server |

**Instructors** (the Admin can open these for every course)

| Address | Page |
|---|---|
| `/instructor` | My courses, and create a course |
| `/instructor/courses/:id` | Course editor: details, cover picture, review status (Submit for review, Withdraw, Unpublish, the Admin's note), units and lessons |
| `/instructor/courses/:id/lessons/:lessonId` | Lesson editor with Markdown preview and picture uploads |
| `/instructor/courses/:id/lessons/:lessonId/quiz` | Quiz builder |
| `/instructor/courses/:id/students` | Students list with progress and quiz scores |

**Admin**

| Address | Page |
|---|---|
| `/admin-panel` | Tabs: Overview (stats), Waiting for review, Users, Courses, Categories, Activity log |
| `/admin-panel/users/:id` | One user: change role, deactivate, enrollments and progress, remove from a course |

Any other address shows a "Page not found" page.

---

## Project structure

```
frontend/
├── index.html
├── vite.config.js           Vite with the React and Tailwind plugins
├── .env.example             template for .env
└── src/
    ├── main.jsx             starts the app (router and login state)
    ├── App.jsx              every page address, and who may open it
    ├── index.css            Tailwind and the typography plugin
    ├── auth/                login state (AuthProvider) and ProtectedRoute
    ├── lib/
    │   ├── api.js           axios setup: adds the token, refreshes it, mediaUrl(), error messages
    │   ├── useFetch.js      small hook for loading data
    │   ├── format.js        dates, percentages, plurals, scores
    │   └── ui.js            shared Tailwind class names (buttons, inputs, cards)
    ├── components/          Navbar, CourseCard, CourseCover, Markdown, Icons, ConfirmDialog, UnsavedWarning, ...
    └── pages/
        ├── Home, Catalog, CourseDetail, AuthPages, Logout, NotFound
        ├── MyLearning, CoursePlayer, QuizPage
        ├── instructor/      dashboard, course editor, lesson editor, quiz builder, students
        └── admin/           admin panel and its tabs
```

## How login works

1. The login page sends the username and password to `POST /api/auth/login/` and saves both tokens in the browser's `localStorage`.
2. It then calls `GET /api/me/` to learn the role, and opens that role's home page.
3. `api.js` adds the access token to every request (except the `/auth/` addresses). When the token expires, it fetches a new one with the refresh token and repeats the request, so the user stays logged in.
4. If the backend doesn't answer, the login is kept and the page tries again every few seconds.
5. Logging out deletes the tokens.

The page guards in `App.jsx` only decide what to show. The real permission checks happen in the backend.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Network Error", or every page stays empty | The backend isn't running. Start `python manage.py runserver`. |
| CORS error in the browser console | Open `http://localhost:5173` (not `127.0.0.1`). |
| Changed `.env` but nothing happened | Stop `npm run dev` (Ctrl+C) and start it again; Vite only reads `.env` when it starts. |
| Pictures don't show | The backend needs `DJANGO_DEBUG=True` to serve uploaded pictures. |
| Logged in but sent back to the home page | That page is for a different role. |
