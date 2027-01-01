# Campus Helpdesk

**A Full-Stack Campus Support and Ticket Management System**

Campus Helpdesk is a web-based application that allows students to raise support requests and enables support teams to manage, track, and resolve tickets through a structured workflow.

Built using **React, Python FastAPI, and Frappe Helpdesk**.

## 1. Project Overview

The application provides two interfaces:

- **Student Portal:** Submit support tickets and track their progress using a ticket ID and requester email.
- **Support Team Dashboard:** View tickets, filter them by status and category, update their status, and record resolution notes.

Frappe Helpdesk acts as the system of record. The Python backend handles validation, business logic, and communication with Frappe.

### Key Features

- Create and track support tickets.
- View and filter tickets by status and category.
- Manage ticket status through a defined workflow.
- Require a resolution note before resolving a ticket.
- Retrieve ticket history from Frappe.
- Validate requests through a Python API.

---

## 2. System Architecture

The application follows a three-tier architecture separating the presentation, application, and data layers.

### Architecture Overview

```text
┌──────────────────────────────────────────┐
│           PRESENTATION LAYER             │
│                                          │
│           React + Vite Frontend          │
│                                          │
│   ┌────────────────┐  ┌───────────────┐  │
│   │ Student Portal │  │ Support Team  │  │
│   │                │  │ Dashboard     │  │
│   └────────────────┘  └───────────────┘  │
└──────────────────────┬───────────────────┘
                       │
                  HTTP Requests
                       │
                       ▼
┌──────────────────────────────────────────┐
│            APPLICATION LAYER             │
│                                          │
│             Python FastAPI               │
│                                          │
│   • Request Validation                   │
│   • Ticket Operations                    │
│   • Workflow Validation                  │
│   • Business Logic                       │
│   • Frappe API Integration               │
└──────────────────────┬───────────────────┘
                       │
                  Frappe REST API
                       │
                       ▼
┌──────────────────────────────────────────┐
│                DATA LAYER                │
│                                          │
│              Frappe Helpdesk             │
│                                          │
│   • Ticket Records                       │
│   • Ticket Status                        │
│   • Ticket History                       │
│                                          │
│              MariaDB Database            │
└──────────────────────────────────────────┘
```

### Layer Responsibilities

| Layer | Technology | Responsibility |
|---|---|---|
| Presentation | React + Vite | User interface and user interactions |
| Application | Python + FastAPI | Validation, business logic, and API integration |
| Data | Frappe Helpdesk + MariaDB | Ticket management and persistent storage |

### Request Flow

1. A student or support team member performs an action in the React application.
2. React sends the request to the FastAPI backend.
3. FastAPI validates the request and applies business rules.
4. The backend communicates with Frappe through its REST API.
5. Frappe processes the operation and returns the result.
6. FastAPI sends the required response to React.

**All ticket operations from React go through the Python backend. The frontend does not communicate directly with Frappe.**

---

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| Vite | Frontend tooling |
| JavaScript | Frontend logic |
| CSS | User interface styling |
| Python | Backend development |
| FastAPI | REST API |
| Pydantic | Request validation |
| HTTPX | Frappe API communication |
| Frappe Helpdesk | Ticket management |
| MariaDB | Database |
| Redis | Supporting Frappe services |

### Development Environment Versions

| Component | Version |
|---|---|
| Frappe Framework | 15.132.1 |
| Frappe Helpdesk | 15.3.1 |
| Python | 3.12.3 |
| Node.js | 20.19.0 |
| MariaDB | 10.11.14 |
| Redis | 7.0.15 |
| Bench | 5.32.0 |

---

## 4. Project Structure

```text
campus-helpdesk/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
├── README.md
└── AI_USAGE.md
```

---

## 5. Application Workflow

### Student Portal

Students can create a support ticket by providing:

- Title
- Description
- Category
- Requester email

The backend validates the submitted information and creates the ticket in Frappe with the initial status `Open`.

Students can track tickets using their ticket ID and requester email. The backend checks that the supplied email matches the ticket requester before returning ticket details.

### Support Team Dashboard

The support team can:

- View ticket statistics.
- Browse available tickets.
- Filter tickets by status and category.
- Inspect individual ticket details.
- Update ticket status.
- Add resolution notes.
- View available ticket history.

### Ticket Status Workflow

The supported status transitions are:

```text
Open → In Progress → Resolved
```

The backend validates status transitions and rejects unsupported transitions.

A non-blank resolution note is required before a ticket can be marked as `Resolved`.

---

## 6. Backend API Endpoints

The FastAPI backend provides the following endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Backend root |
| GET | `/health` | Backend health check |
| GET | `/frappe-health` | Frappe connectivity check |
| GET | `/tickets` | Retrieve tickets with optional filters |
| POST | `/tickets` | Create a ticket |
| POST | `/tickets/track` | Track a ticket |
| GET | `/tickets/{ticket_id}` | Retrieve ticket details |
| PATCH | `/tickets/{ticket_id}/status` | Update ticket status |
| GET | `/tickets/{ticket_id}/history` | Retrieve ticket history |

Interactive API documentation:

`http://localhost:8001/docs`

---

## 7. Frappe Integration and Data Consistency

Frappe Helpdesk is the central system of record for ticket information.

The backend connects to Frappe using its REST API and environment-based credentials.

- Ticket creation and updates are processed through Frappe.
- Ticket status is retrieved from Frappe.
- Available status-change history is retrieved using Frappe Version records.
- The backend validates status transitions before sending updates.
- Resolution notes are required before resolving tickets.

**Consistency limitation:** The current implementation does not provide a separate transactional rollback or compensation mechanism for partial failures between a ticket status update and subsequent history retrieval. Atomic status-and-history consistency is therefore not guaranteed in every failure scenario.

---

## 8. Installation and Setup

### Prerequisites

- Python 3.12
- Node.js and npm
- Running Frappe Helpdesk installation
- Frappe API key and secret
- Required ticket statuses configured in Frappe

### Step 1: Clone the Repository

```bash
git clone https://github.com/Kaliyugalaxmi/campus-helpdesk.git
cd campus-helpdesk
```

### Step 2: Set Up the Backend

```bash
cd backend

python3 -m venv .venv

source .venv/bin/activate

python -m pip install -r requirements.txt
```

### Step 3: Configure Environment Variables

Create the local environment file:

```bash
cp .env.example .env
```

Update `backend/.env`:

```env
FRAPPE_URL=http://helpdesk.local:8000
FRAPPE_API_KEY=your_frappe_api_key
FRAPPE_API_SECRET=your_frappe_api_secret
```

Replace the example values with your actual Frappe configuration.

**Never commit the actual `.env` file or API credentials to GitHub.**

### Step 4: Start the Backend

From the `backend` directory:

```bash
uvicorn main:app --reload --port 8001
```

Backend:

`http://localhost:8001`

API documentation:

`http://localhost:8001/docs`

### Step 5: Set Up the Frontend

Open another terminal:

```bash
cd campus-helpdesk/frontend

npm install

npm run dev
```

Frontend:

`http://localhost:5173`

### Step 6: Start Frappe Helpdesk

Open another terminal:

```bash
cd ~/frappe-bench

bench start
```

Local Frappe site:

`http://helpdesk.local:8000`

Ensure Frappe Helpdesk is running and the required ticket statuses and API permissions are configured before using the application.

---

## 9. Sample Data

Demonstration tickets can be created directly through the Student Portal.

Example scenarios:

| Ticket | Category | Description |
|---|---|---|
| Campus Wi-Fi Issue | Bug | Unable to connect to campus Wi-Fi |
| Library Portal Issue | Question | Library portal is not loading |
| Software Installation Request | Feature | Request for software installation |
| Account Access Issue | Bug | Unable to access a campus application |

After creating tickets, use the Support Team Dashboard to test filtering, status updates, and ticket history.

**Note:** The current repository does not include an automated seed script. Sample tickets are created manually through the application.

---

## 10. Manual Verification

The following scenarios were manually tested in the local development environment.

### Ticket Creation and Tracking

- [x] Create a ticket through the Student Portal.
- [x] Verify that the ticket is created with `Open` status.
- [x] Track a ticket using the correct requester email.
- [x] Verify that an incorrect requester email is rejected.

### Ticket Management

- [x] View tickets in the Support Team Dashboard.
- [x] Filter tickets by status.
- [x] Filter tickets by category.
- [x] Verify combined status and category filtering.

### Status Validation

- [x] Move a ticket from `Open` to `In Progress`.
- [x] Resolve a ticket with a valid resolution note.
- [x] Verify that a blank resolution note is rejected.
- [x] Verify that an invalid `Open` to `Resolved` transition is rejected.

### History Verification

- [x] View available ticket status history.
- [x] Verify that status changes are displayed.
- [x] Refresh the application.
- [x] Verify that ticket status and available history remain visible.

**Testing note:** These checks were performed manually. They are not automated test-suite results.

---

## 11. Security and Known Limitations

This project is an academic demonstration prototype.

### Security

- Frappe API credentials are stored in backend environment variables.
- The actual `.env` file is excluded from version control.
- Ticket tracking verifies the requester email.
- No direct Frappe API calls are made from the frontend.

### Limitations

- No user authentication or role-based access control.
- Student and Support Team portal selection is an interface choice, not authentication.
- Ticket listing is limited to 20 records and does not implement full pagination.
- No automated sample-data seed script.
- No independent transactional rollback mechanism for partial status/history write failures.
- Designed for local demonstration rather than production deployment.

---

## 12. AI Usage

AI tools were used as development assistance during the project.

The `AI_USAGE.md` file documents two examples:

1. **Programming Task:** Assistance with ticket status validation and resolution workflow.
2. **Non-Programming Task:** Assistance with project documentation and setup instructions.

Each example includes the representative prompt, suggestions accepted or modified, verification approach, and relevant project files.

AI-generated suggestions were reviewed and adapted to the actual project requirements.

---

## 13. Conclusion

Campus Helpdesk demonstrates a full-stack approach to campus support ticket management using React, FastAPI, and Frappe Helpdesk.

The project focuses on structured ticket creation, backend validation, controlled status transitions, ticket tracking, and integration with an external helpdesk system.

It demonstrates the separation of frontend, backend, and data responsibilities while using Frappe Helpdesk as the central source of ticket information.

**Project:** Campus Helpdesk  
**Stack:** React · Python FastAPI · Frappe Helpdesk  
**Repository:** https://github.com/Kaliyugalaxmi/campus-helpdesk
