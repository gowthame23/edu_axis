# EduAxis

A school management app. One app serves many schools. Students see their courses, marks, attendance and fees. Teachers take attendance and grade work. Admins manage users, classes and fees.

Built with Node.js, Express, MongoDB and React.

## Try it

- App: https://edu-axis-steel.vercel.app
- API docs: https://eduaxis-api.onrender.com/api-docs/

The free server sleeps when nobody uses it, so the first load can be slow.

Sample logins (created by the seed script, school code `SCH001`):

| Role | Email | Password |
| --- | --- | --- |
| Student | student@greenwood.edu | password123 |
| Teacher | teacher@greenwood.edu | password123 |
| Admin | admin@greenwood.edu | password123 |

The super admin screens exist (they manage schools), but the super admin login is not public. Its password is set privately with `SUPERADMIN_PASSWORD`.

| Student | Teacher | Admin |
| :---: | :---: | :---: |
| ![Student home](docs/screenshots/student-dashboard.png) | ![Teacher home](docs/screenshots/teacher-dashboard.png) | ![Admin home](docs/screenshots/admin-dashboard.png) |

## What it does

- Four roles: student, teacher, admin and super admin (who manages schools and plans).
- Each school only ever sees its own data.
- Attendance, grades, assignments, study material, leave requests and messages.
- Fee payments through Razorpay (test mode only, no real money).
- Live updates with Socket.IO.
- Optional Redis cache and Solr search. The app also works without them.

## How it's built

| Part | Tools |
| --- | --- |
| Frontend | React 18, Vite, Tailwind CSS, Redux Toolkit |
| Backend | Node.js, Express, Mongoose, Socket.IO |
| Database | MongoDB (Redis and Solr optional) |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas |
| Tests | Vitest, Playwright |

```mermaid
flowchart LR
    Browser["React app"] --> API["Express API"]
    API --> DB["MongoDB"]
    API -.optional.-> Extra["Redis, Solr"]
```

A few choices worth explaining:

- **The server decides the school, not the browser.** Every request takes the school ID from the logged-in user, never from what the browser sends. So one school can't read another school's data by changing a request.
- **The login token stays out of JavaScript.** It lives in an httpOnly cookie, so a script on the page can't read it. Logging out or changing your password cancels old tokens.
- **Only known websites can call the API.** Requests from unknown sites are blocked before they reach any route. User input is cleaned before it goes into database searches.
- **Bad IDs get a clear error.** A broken ID in a URL now returns "400 Invalid id" instead of crashing with a 500.
- **Fewer database calls.** The class report used to run 3 queries per student. Now it runs a few queries in total.

## Run it on your laptop

You need Node.js 24 and MongoDB (local or Atlas).

```powershell
npm run install:all
copy Backend\.env.example Backend\.env      # set MONGODB_URI and JWT_SECRET
copy frontend\.env.example frontend\.env
npm --prefix Backend run seed               # adds the sample school and logins
npm run dev
```

Open http://localhost:5173. Keep `REDIS_ENABLED=false` and `SOLR_ENABLED=false` if you don't run Redis or Solr.

The seed script uses the password `password123` for everyone. Change it, and set a strong `JWT_SECRET`, before putting this online.

## Tests

```powershell
npm --prefix Backend test
npm --prefix frontend test
```

Last run: 142 backend tests and 9 frontend tests passed. A browser test opened 42 pages for all four roles with no errors.

## Good to know

- **Login works in Safari too.** Vercel forwards `/api`, `/socket.io` and `/uploads` to the Render API (`frontend/vercel.json`), so the login cookie belongs to the site you are on and Safari keeps it. Vercel can't forward WebSockets, so live updates use normal web requests (Socket.IO falls back to them by itself).
- **Payments are test mode only.**
- **The `analytics/` folder uses made-up (synthetic) data:** 5,000 fake students and 20,000 fake enrollments. Its results show that the methods work, not facts about a real school. How to run it: [analytics/README.md](analytics/README.md).

## Timeline

- **Oct 2026:** started, alongside CampusPulse, and deployed on Render.
- **Nov 2026:** CI, tests for school data separation, Solr search. On GitHub with its dates.
- **Late Nov to Dec 2026:** security fixes, Mongoose 9, the analytics project, the violet theme and bug fixes. I did this on my laptop and pushed it to GitHub on 28 Dec, split into commits by topic.
