# Campus Helpdesk

A campus support ticket management system built using React, FastAPI, and Frappe Helpdesk.

## Features

- Student Portal to submit support requests.
- Track tickets using Ticket ID and requester email.
- Support Team Dashboard.
- View and filter support tickets.
- Update ticket status.
- Require a resolution note before resolving tickets.
- View ticket history stored in Frappe Helpdesk.

## Technology Stack

- Frontend: React, Vite, JavaScript, CSS
- Backend: Python 3.12, FastAPI, HTTPX, Pydantic
- Helpdesk: Frappe Helpdesk REST API

## Prerequisites

- Python 3.12+
- Node.js and npm
- Running Frappe Helpdesk instance
- Frappe API credentials

## Project Structure

```text
campus-helpdesk/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   ├── .env.example
│   └── .env
├── frontend/
│   ├── src/
│   ├── package.json
│   └── index.html
├── .gitignore
├── README.md
└── AI_USAGE.md
```

## Backend Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
```

Add your Frappe API credentials to `backend/.env`.

## Start the Backend

```bash
cd backend
source .venv/bin/activate
uvicorn main:app --reload --port 8001
```

Backend API documentation: http://localhost:8001/docs

## Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: http://localhost:5173

## Ticket Workflow

1. Student submits a support request.
2. Student tracks the request using Ticket ID and email.
3. Support Team reviews incoming tickets.
4. Support Team moves tickets from Open to In Progress.
5. Support Team resolves tickets with a required resolution note.
6. Ticket status and history are stored in Frappe Helpdesk.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Backend health check |
| GET | `/frappe-health` | Frappe connection check |
| GET | `/tickets` | List tickets |
| POST | `/tickets` | Create ticket |
| POST | `/tickets/track` | Track ticket |
| GET | `/tickets/{ticket_id}` | Get ticket details |
| PATCH | `/tickets/{ticket_id}/status` | Update ticket status |
| GET | `/tickets/{ticket_id}/history` | Get ticket history |

## Security Note

This project is a demonstration prototype. The Support Team portal does not implement authentication or role-based access control. API endpoints should be protected before production use.

## Manual Verification

The following workflows were manually checked:

- Ticket creation.
- Ticket tracking with the correct requester email.
- Rejection of an incorrect requester email.
- Validation of a required resolution note.
- Valid status transitions.
- Rejection of an invalid status transition.
- Ticket status and history persistence after refresh.
- Dashboard status and category filters.

## License

Created as an academic project.