
import json
import os

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr
from fastapi.middleware.cors import CORSMiddleware


load_dotenv()

FRAPPE_URL = os.getenv("FRAPPE_URL")
FRAPPE_API_KEY = os.getenv("FRAPPE_API_KEY")
FRAPPE_API_SECRET = os.getenv("FRAPPE_API_SECRET")

app = FastAPI(
    title="Campus Helpdesk API",
    description="Backend API for Campus Helpdesk",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request Models

class TicketCreate(BaseModel):
    title: str
    description: str
    category: str
    requester_email: EmailStr


class TicketStatusUpdate(BaseModel):
    status: str
    resolution_note: str | None = None


class TicketTrack(BaseModel):
    ticket_id: str
    requester_email: EmailStr


# Frappe Authentication

def get_frappe_headers():
    if not all([FRAPPE_URL, FRAPPE_API_KEY, FRAPPE_API_SECRET]):
        raise HTTPException(
            status_code=500,
            detail="Frappe credentials are missing in .env"
        )

    return {
        "Authorization": f"token {FRAPPE_API_KEY}:{FRAPPE_API_SECRET}"
    }


# Home

@app.get("/")
def home():
    return {
        "message": "Campus Helpdesk API is running"
    }


# Backend Health

@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


# Frappe Health

@app.get("/frappe-health")
async def frappe_health():
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                f"{FRAPPE_URL}/api/method/ping"
            )

        return {
            "frappe_status": response.status_code,
            "frappe_response": response.json()
        }

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to Frappe server"
        )


# Get All Tickets

@app.get("/tickets")
async def get_tickets(
    status: str | None = None,
    category: str | None = None
):
    headers = get_frappe_headers()

    filters = []

    if status:
        filters.append(["status", "=", status])

    if category:
        filters.append(["ticket_type", "=", category])

    params = {
        "fields": '["name","subject","status","priority","raised_by","description","ticket_type"]',
        "order_by": "creation desc",
        "limit_page_length": 20
    }

    if filters:
        params["filters"] = json.dumps(filters)

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                f"{FRAPPE_URL}/api/resource/HD Ticket",
                headers=headers,
                params=params
            )

        if response.status_code != 200:
            raise HTTPException(
                status_code=502,
                detail="Could not fetch tickets from Frappe"
            )

        return {
            "tickets": response.json().get("data", [])
        }

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to Frappe server"
        )


# Create Ticket

@app.post("/tickets", status_code=201)
async def create_ticket(ticket: TicketCreate):

    title = ticket.title.strip()
    description = ticket.description.strip()
    category = ticket.category.strip()

    if not title:
        raise HTTPException(
            status_code=422,
            detail="Title cannot be empty"
        )

    if not description:
        raise HTTPException(
            status_code=422,
            detail="Description cannot be empty"
        )

    category_mapping = {
        "Software Bug": "Bug",
        "Access Issue": "Incident",
        "General Question": "Question"
    }

    if category not in category_mapping:
        raise HTTPException(
            status_code=422,
            detail="Invalid category"
        )

    frappe_ticket = {
        "subject": title,
        "description": description,
        "ticket_type": category_mapping[category],
        "raised_by": str(ticket.requester_email),
        "status": "Open",
        "priority": "Medium"
    }

    headers = get_frappe_headers()

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                f"{FRAPPE_URL}/api/resource/HD Ticket",
                headers=headers,
                json=frappe_ticket
            )

        if response.status_code not in (200, 201):
            raise HTTPException(
                status_code=502,
                detail="Frappe could not complete the ticket creation request"
            )

        created_ticket = response.json().get("data", {})

        return {
            "message": "Ticket created successfully",
            "ticket": {
                "id": created_ticket.get("name"),
                "title": created_ticket.get("subject"),
                "status": created_ticket.get("status"),
                "category": created_ticket.get("ticket_type"),
                "requester_email": created_ticket.get("raised_by")
            }
        }

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to Frappe server"
        )


# Track Ticket - Student

@app.post("/tickets/track")
async def track_ticket(request: TicketTrack):

    headers = get_frappe_headers()

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                f"{FRAPPE_URL}/api/resource/HD Ticket/{request.ticket_id}",
                headers=headers
            )

        if response.status_code == 404:
            raise HTTPException(
                status_code=404,
                detail="Ticket not found"
            )

        if response.status_code != 200:
            raise HTTPException(
                status_code=502,
                detail="Could not fetch ticket from Frappe"
            )

        ticket = response.json().get("data", {})

        saved_email = (ticket.get("raised_by") or "").strip().lower()
        entered_email = str(request.requester_email).strip().lower()

        if saved_email != entered_email:
            raise HTTPException(
                status_code=403,
                detail="Email does not match the ticket requester"
            )

        return {
            "message": "Ticket found successfully",
            "ticket": {
                "id": ticket.get("name"),
                "title": ticket.get("subject"),
                "description": ticket.get("description"),
                "status": ticket.get("status"),
                "priority": ticket.get("priority"),
                "category": ticket.get("ticket_type"),
                "resolution_details": ticket.get("resolution_details")
            }
        }

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to Frappe server"
        )


# Get Ticket Details

@app.get("/tickets/{ticket_id}")
async def get_ticket_details(ticket_id: str):

    headers = get_frappe_headers()

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                f"{FRAPPE_URL}/api/resource/HD Ticket/{ticket_id}",
                headers=headers
            )

        if response.status_code == 404:
            raise HTTPException(
                status_code=404,
                detail="Ticket not found"
            )

        if response.status_code != 200:
            raise HTTPException(
                status_code=502,
                detail="Could not fetch ticket details from Frappe"
            )

        ticket = response.json().get("data", {})

        return {
            "id": ticket.get("name"),
            "title": ticket.get("subject"),
            "description": ticket.get("description"),
            "status": ticket.get("status"),
            "priority": ticket.get("priority"),
            "category": ticket.get("ticket_type"),
            "requester_email": ticket.get("raised_by"),
            "resolution_details": ticket.get("resolution_details")
        }

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to Frappe server"
        )


# Update Ticket Status

@app.patch("/tickets/{ticket_id}/status")
async def update_ticket_status(
    ticket_id: str,
    update: TicketStatusUpdate
):
    allowed_transitions = {
        "Open": ["In Progress"],
        "In Progress": ["Resolved"],
        "Resolved": []
    }

    if update.status not in ["In Progress", "Resolved"]:
        raise HTTPException(
            status_code=422,
            detail="Invalid target status"
        )

    headers = get_frappe_headers()

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:

            get_response = await client.get(
                f"{FRAPPE_URL}/api/resource/HD Ticket/{ticket_id}",
                headers=headers
            )

            if get_response.status_code == 404:
                raise HTTPException(
                    status_code=404,
                    detail="Ticket not found"
                )

            if get_response.status_code != 200:
                raise HTTPException(
                    status_code=502,
                    detail="Could not fetch ticket from Frappe"
                )

            current_ticket = get_response.json()["data"]
            current_status = current_ticket.get("status")

            if update.status not in allowed_transitions.get(current_status, []):
                raise HTTPException(
                    status_code=400,
                    detail=f"Cannot change status from {current_status} to {update.status}"
                )

            if update.status == "Resolved":
                if not update.resolution_note or not update.resolution_note.strip():
                    raise HTTPException(
                        status_code=422,
                        detail="Resolution note is required to resolve a ticket"
                    )

            update_data = {
                "status": update.status
            }

            if update.status == "Resolved":
                update_data["resolution_details"] = update.resolution_note.strip()

            update_response = await client.put(
                f"{FRAPPE_URL}/api/resource/HD Ticket/{ticket_id}",
                headers=headers,
                json=update_data
            )

            if update_response.status_code != 200:
                raise HTTPException(
                    status_code=502,
                    detail="Frappe could not complete the ticket update request"
                )

            updated_ticket = update_response.json().get("data", {})

            return {
                "message": "Ticket status updated successfully",
                "ticket": {
                    "id": updated_ticket.get("name"),
                    "title": updated_ticket.get("subject"),
                    "status": updated_ticket.get("status"),
                    "resolution_details": updated_ticket.get("resolution_details")
                }
            }

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to Frappe server"
        )


# Get Ticket History

@app.get("/tickets/{ticket_id}/history")
async def get_ticket_history(ticket_id: str):

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                f"{FRAPPE_URL}/api/resource/Version",
                headers=get_frappe_headers(),
                params={
                    "filters": json.dumps([
                        ["ref_doctype", "=", "HD Ticket"],
                        ["docname", "=", ticket_id]
                    ]),
                    "fields": json.dumps([
                        "name", "data", "creation", "owner"
                    ]),
                    "order_by": "creation asc",
                    "limit_page_length": 100
                }
            )

        if response.status_code != 200:
            raise HTTPException(
                status_code=502,
                detail="Unable to fetch ticket history from Frappe"
            )

        versions = response.json().get("data", [])
        history = []

        for version in versions:
            version_data = json.loads(version.get("data") or "{}")

            status_change = None
            resolution_note = None

            for change in version_data.get("changed", []):
                field_name = change[0]

                if field_name == "status":
                    status_change = {
                        "from": change[1],
                        "to": change[2]
                    }

                elif field_name == "resolution_details":
                    resolution_note = change[2]

            if status_change or resolution_note is not None:
                history.append({
                    "timestamp": version["creation"],
                    "user": version["owner"],
                    "status_change": status_change,
                    "resolution_note": resolution_note
                })

        return {
            "ticket_id": ticket_id,
            "history": history
        }

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to Frappe"
        )
