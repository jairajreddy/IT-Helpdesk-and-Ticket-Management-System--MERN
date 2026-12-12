# MERN IT Helpdesk and Ticket Management System

An internal IT helpdesk where employees report issues, administrators assign work, and technicians document fixes. Each ticket keeps its comments, attachments, status changes, and resolution together so the employee can review the outcome before closing it.

## Features

| Role | What you can do |
| --- | --- |
| Employee | Register, raise a ticket, choose a category and priority, attach evidence, track progress, comment, reopen a resolved issue, or close it and rate the service. |
| Technician | Review assigned tickets, update progress, request more information, add internal notes, record a resolution, and review past fixes. |
| Administrator | Manage employee accounts, create technician accounts, assign tickets, monitor queues, and review reports. |

Tickets support four priority levels from low to critical. Each submission accepts up to three JPEG, PNG, or PDF attachments of up to 5 MB each. Employees can read public replies and follow the activity timeline. Internal notes stay with the support team.

## Architecture and technologies

```mermaid
flowchart LR
    UI[React web app] -->|Axios HTTP requests| API[Express REST API]
    API -->|Mongoose| DB[(MongoDB)]
    API -->|Multer| Files[Local uploads]
    API -->|Nodemailer| Mail[Optional SMTP server]
```

- [Frontend](Frontend/src/) uses React 19, React Router, Context, Axios, and CSS. Protected routes direct each role to its dashboard.
- [Backend](Backend/) uses Node.js and Express 5. Middleware checks JWTs and role permissions. Controllers handle requests and services manage ticket history and email. User passwords are hashed with bcryptjs.
- [Data models](Backend/models/) store users, tickets, comments, and ticket history in MongoDB. A counter generates sequential ticket numbers. Attachment files live in `Backend/uploads/`.

## Installation

Use Node.js 22 LTS with npm and a running local MongoDB instance or a MongoDB Atlas cluster. Open PowerShell in the project root, where both package folders are visible.

### 1. Install dependencies

```powershell
npm ci --prefix Backend
npm ci --prefix Frontend
```

### 2. Configure the backend

Create the local configuration if it does not already exist, then generate a random signing secret.

```powershell
if (!(Test-Path Backend/.env)) {
    Copy-Item Backend/.env.example Backend/.env
}
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Edit `Backend/.env` using the [backend template](Backend/.env.example). For a new installation, paste the generated value into `JWT_SECRET`. Keep existing secrets private.

| Variable | Local setting |
| --- | --- |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/it_helpdesk` or your Atlas connection string |
| `JWT_SECRET` | The generated secret |
| `JWT_EXPIRES_IN` | `1d` |
| `NODE_ENV` | `development` |
| `PORT` | `5000` |
| `FRONTEND_URL` | `http://localhost:3000` |
| `EMAIL_ENABLED` | `false` for the local demo |

For [MongoDB Atlas](https://www.mongodb.com/atlas), create a database user with read/write access to `it_helpdesk`, allow your development IP, and copy the Node.js driver connection string. Include the database name and URL-encode special characters in the password. The API starts only after MongoDB connects.

For email notifications, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM`, then set `EMAIL_ENABLED=true`.

The frontend defaults to `http://localhost:5000/api`. To change it, copy [Frontend/.env.example](Frontend/.env.example) to `Frontend/.env` and set `REACT_APP_API_URL`. Keep secrets out of frontend variables and exclude local environment files and uploads from Git.

## Run the application

Open two PowerShell terminals in the project root.

**Terminal 1 — API**

```powershell
cd Backend
npm run dev
```

Check [API health](http://localhost:5000/api/health). The JSON response should include `"success": true`.

**Terminal 2 — web app**

```powershell
cd Frontend
npm start
```

Open [http://localhost:3000](http://localhost:3000). Press Ctrl+C in each terminal to stop its server.

## Short demo — resolve a printer issue

Use fictional data and sign out between roles.

1. **Employee** — [Register](http://localhost:3000/register), sign in, and [raise a ticket](http://localhost:3000/employee/tickets/new) titled “Printer on floor 2 shows offline”. Choose **Printer and Scanner**, describe the error, and submit. Find the new ticket in **My Tickets** and note its number.
2. **Administrator** — Sign in with the local demo account described below. Create a technician under **Manage Technicians** and assign the ticket under **Manage Tickets**. The ticket should now show `ASSIGNED`.
3. **Technician** — Sign in with the new account. Open **Assigned Tickets**, start work, and add a public reply. Record “Reconnected the printer and verified a test page” as the resolution and mark the ticket `RESOLVED`.
4. **Employee** — Open the same ticket and review the timeline and resolution. If printing works, close the ticket and submit feedback. If the issue persists, reopen it before closing.

> **Local demo only** — The development administrator uses `admin@gmail.com` with password `admin`. Keep this setup private to your machine. Production mode disables this login. Configure a separate administrator authentication mechanism before deploying.

## AI development experience

I used Code0 as an AI coding assistant while building the MERN IT Helpdesk and Ticket Management System. By following requests through the codebase, I learned how the React frontend communicates with the Express API and how the backend reads and writes data in MongoDB. I also used Code0 to plan changes and review my work before testing it.

### Tasks I used Code0 for

1. **Understanding the project structure** — I explored the `Frontend` and `Backend` folders to understand what each part of the application does.
2. **Tracing login** — I followed a login request from the React form through the API to see how the backend authenticates users and how React routes each user to the right dashboard based on their role.
3. **Understanding ticket handling** — I traced ticket creation, technician assignment, status updates, and resolution history across the frontend and backend.
4. **Planning improvements** — I asked Code0 to outline small improvements, such as ticket search or stronger form validation, so I could review the plan before approving changes.
5. **Reviewing changes** — Before building the frontend, I used Code0 to review my changes for possible errors and gaps in test coverage.
