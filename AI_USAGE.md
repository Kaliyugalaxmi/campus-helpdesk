# AI Usage Disclosure

AI tools were used during the development of this Campus Helpdesk project to understand requirements, solve implementation issues, improve the user interface, and prepare project documentation.

## 1. Programming Task – Ticket Status Validation

**Representative Prompt:**

"I have built a campus helpdesk using React, FastAPI and Frappe Helpdesk. I want to implement ticket status updates where a ticket should move from Open to In Progress and then Resolved. Can you help me add these validations in my Python API and make sure a resolution note is required before resolving a ticket?"

**What I used and changed:**

- Used AI suggestions to understand how ticket status transitions should be handled in the FastAPI backend.
- Adapted the validation logic to support the required workflow: Open → In Progress → Resolved.
- Added validation to prevent invalid status transitions.
- Ensured that a non-empty resolution note is required before resolving a ticket.
- Reviewed and adjusted the generated suggestions to match the existing Frappe Helpdesk API integration.

**How I verified the result:**

- Created tickets through the React application.
- Updated ticket statuses through the support dashboard.
- Tested an invalid Open → Resolved transition using Swagger. The API returned HTTP 400.
- Tried resolving a ticket without entering a resolution note. The application rejected the request.
- Checked ticket history after successful status updates and refreshed the application to confirm that the changes persisted.

**Relevant files:** `backend/main.py`, `frontend/src/App.jsx`

## 2. Non-Programming Task – Project Documentation

**Representative Prompt:**

"I need to prepare a README for my Campus Helpdesk project. Help me explain how the application works, how to set up and run the frontend and backend, and what steps someone can follow to test the main features. Keep the instructions simple and based on my actual project."

**What I used and changed:**

- Used AI assistance to organize the README and explain the application architecture.
- Prepared sections covering project features, technology stack, setup instructions, API endpoints, and manual verification.
- Changed the suggested setup instructions to match the actual project folder structure and local environment.
- Reviewed the documentation against the assignment requirements instead of using generic instructions.

**How I verified the result:**

- Compared the README instructions with the actual project files.
- Checked the API endpoint list against the FastAPI application.
- Started the frontend and backend locally.
- Manually followed the documented workflow to verify ticket creation, tracking, filtering, status updates, and history.

**Relevant files:** `README.md`, `backend/.env.example`

## Developer Responsibilities

AI tools were used as development assistance, but the implementation and verification decisions were reviewed during development.

The developer was responsible for:

- Configuring the Frappe Helpdesk connection and environment variables.
- Reviewing and adapting AI-generated code.
- Running the frontend and backend locally.
- Testing API endpoints and application workflows.
- Checking ticket status changes and history persistence.
- Reviewing the final project structure and documentation.

AI-generated suggestions were not accepted blindly. They were reviewed, modified where necessary, and manually tested against the project requirements.