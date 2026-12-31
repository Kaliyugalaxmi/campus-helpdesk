
import { useEffect, useMemo, useState } from 'react'
import './App.css'

const API_URL = 'http://localhost:8001'

function cleanDescription(value) {
  if (!value) return 'No description provided.'
  return value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

function formatDate(value) {
  if (!value) return 'Date unavailable'

  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  })
}

function App() {
  const [view, setView] = useState('welcome')

  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')

  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [createdTicket, setCreatedTicket] = useState(null)

  const [showTracking, setShowTracking] = useState(false)
  const [trackingForm, setTrackingForm] = useState({
    ticket_id: '',
    requester_email: ''
  })
  const [trackingLoading, setTrackingLoading] = useState(false)
  const [trackingError, setTrackingError] = useState('')
  const [trackedTicket, setTrackedTicket] = useState(null)

  const [selectedTicket, setSelectedTicket] = useState(null)
  const [ticketHistory, setTicketHistory] = useState([])
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [resolutionNote, setResolutionNote] = useState('')
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [actionMessage, setActionMessage] = useState('')

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Software Bug',
    requester_email: ''
  })

  async function fetchTickets() {
    try {
      setError('')

      const response = await fetch(`${API_URL}/tickets`)

      if (!response.ok) {
        throw new Error('Unable to fetch tickets.')
      }

      const data = await response.json()
      setTickets(data.tickets || [])
    } catch {
      setError('Could not connect to Campus Helpdesk API.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (view === 'admin') {
      setLoading(true)
      fetchTickets()
    }
  }, [view])

  const stats = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter(t => t.status === 'Open').length,
    progress: tickets.filter(t => t.status === 'In Progress').length,
    resolved: tickets.filter(t => t.status === 'Resolved').length
  }), [tickets])

  const filteredTickets = useMemo(() => {
    return tickets.filter(ticket => {
      const query = search.toLowerCase()

      const matchesSearch =
        (ticket.subject || '').toLowerCase().includes(query) ||
        (ticket.name || '').toLowerCase().includes(query) ||
        (ticket.raised_by || '').toLowerCase().includes(query)

      const matchesStatus =
        statusFilter === 'All' || ticket.status === statusFilter

      const matchesCategory =
        categoryFilter === 'All' ||
        (ticket.ticket_type || '') === categoryFilter

      return matchesSearch && matchesStatus && matchesCategory
    })
  }, [tickets, search, statusFilter, categoryFilter])

  async function openTicket(ticketId) {
    setSelectedTicket(null)
    setTicketHistory([])
    setDetailError('')
    setActionMessage('')
    setResolutionNote('')
    setDetailLoading(true)

    try {
      const [detailResponse, historyResponse] = await Promise.all([
        fetch(`${API_URL}/tickets/${ticketId}`),
        fetch(`${API_URL}/tickets/${ticketId}/history`)
      ])

      if (!detailResponse.ok) {
        throw new Error('Unable to fetch ticket details.')
      }

      if (!historyResponse.ok) {
        throw new Error('Unable to fetch ticket history.')
      }

      const detail = await detailResponse.json()
      const historyData = await historyResponse.json()

      setSelectedTicket(detail)
      setTicketHistory(historyData.history || [])
    } catch (err) {
      setDetailError(err.message)
    } finally {
      setDetailLoading(false)
    }
  }

  async function handleStatusUpdate(newStatus) {
    if (!selectedTicket) return

    if (newStatus === 'Resolved' && !resolutionNote.trim()) {
      setActionMessage('Please enter a resolution note before resolving.')
      return
    }

    setUpdatingStatus(true)
    setActionMessage('')

    try {
      const response = await fetch(
        `${API_URL}/tickets/${selectedTicket.id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            status: newStatus,
            resolution_note: newStatus === 'Resolved'
              ? resolutionNote.trim()
              : null
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Could not update ticket status.'
        )
      }

      await fetchTickets()
      await openTicket(selectedTicket.id)
      setActionMessage('Ticket status updated successfully.')
    } catch (err) {
      setActionMessage(err.message)
    } finally {
      setUpdatingStatus(false)
    }
  }

  async function handleCreateTicket(event) {
    event.preventDefault()
    setSubmitting(true)
    setFormError('')
    setCreatedTicket(null)

    try {
      const response = await fetch(`${API_URL}/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Could not create ticket.'
        )
      }

      setCreatedTicket(data.ticket)

      setForm({
        title: '',
        description: '',
        category: 'Software Bug',
        requester_email: ''
      })

      setShowForm(false)
    } catch (err) {
      setFormError(err.message || 'Could not create ticket.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleTrackTicket(event) {
    event.preventDefault()
    setTrackingLoading(true)
    setTrackingError('')
    setTrackedTicket(null)

    try {
      const response = await fetch(`${API_URL}/tickets/track`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(trackingForm)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : 'Could not find your ticket.'
        )
      }

      setTrackedTicket(data.ticket)
    } catch (err) {
      setTrackingError(err.message || 'Could not track ticket.')
    } finally {
      setTrackingLoading(false)
    }
  }

  function openCreateForm() {
    setFormError('')
    setShowForm(true)
  }

  function openTrackingForm() {
    setTrackingError('')
    setTrackedTicket(null)
    setShowTracking(true)
  }

  function switchRole() {
    setView('welcome')
    setShowForm(false)
    setShowTracking(false)
    setSelectedTicket(null)
    setCreatedTicket(null)
    setTrackedTicket(null)
    setDetailError('')
  }

  // Welcome screen
  if (view === 'welcome') {
    return (
      <div className="app welcome-page">
        <header className="welcome-header">
          <div className="brand">
            <div className="brand-icon">CH</div>
            <div>
              <strong>Campus Helpdesk</strong>
              <span>Campus Support Services</span>
            </div>
          </div>

          <span className="system-status">
            <span className="status-dot"></span>
            Helpdesk Portal
          </span>
        </header>

        <main className="welcome-main">
          <section className="welcome-hero">
            <span className="eyebrow">CAMPUS SUPPORT SERVICES</span>

            <h1>
              How can we
              <br />
              <span>help you today?</span>
            </h1>

            <p>
              Welcome to the Campus Helpdesk. Choose your portal to
              submit requests, track issues or manage campus support tickets.
            </p>
          </section>

          <section className="role-grid">
            <button
              className="role-card"
              onClick={() => setView('student')}
            >
              <div className="role-icon student-icon">♙</div>

              <span className="role-label">FOR STUDENTS & STAFF</span>

              <h2>Student Portal</h2>

              <p>
                Need assistance? Submit a new support request and
                track the progress of your existing tickets.
              </p>

              <span className="role-link">
                Continue as Student <span>→</span>
              </span>
            </button>

            <button
              className="role-card"
              onClick={() => setView('admin')}
            >
              <div className="role-icon admin-icon">▤</div>

              <span className="role-label">FOR SUPPORT PERSONNEL</span>

              <h2>Support Team</h2>

              <p>
                Manage incoming requests, monitor ticket status,
                update resolutions and review activity history.
              </p>

              <span className="role-link">
                Open Support Dashboard <span>→</span>
              </span>
            </button>
          </section>

          <section className="welcome-info">
            <div>
              <strong>One place for campus support</strong>
              <p>Report issues and follow their progress.</p>
            </div>

            <div className="welcome-info-right">
              <span>Ticket Management</span>
              <span>•</span>
              <span>Status Tracking</span>
              <span>•</span>
              <span>Resolution History</span>
            </div>
          </section>
        </main>

        <footer className="welcome-footer">
          <span>Campus Helpdesk</span>
          <span>Support made simpler.</span>
        </footer>
      </div>
    )
  }

  // Student portal
  if (view === 'student') {
    return (
      <div className="app">
        <header className="header portal-header">
          <div>
            <span className="eyebrow">STUDENT & STAFF PORTAL</span>
            <h1>Campus Helpdesk</h1>
            <p>Submit a request and stay updated on its progress.</p>
          </div>

          <button className="secondary-button" onClick={switchRole}>
            ← Change Portal
          </button>
        </header>

        <main className="container">
          <section className="student-section">
            <div>
              <span className="eyebrow">HOW CAN WE HELP?</span>
              <h2>Get the support you need.</h2>
              <p>
                Raise a campus support request or track an existing
                request using your Ticket ID and registered email.
              </p>
            </div>

            <div className="student-actions">
              <button className="primary-button" onClick={openCreateForm}>
                + Submit a Request
              </button>

              <button className="secondary-button" onClick={openTrackingForm}>
                Track My Request
              </button>
            </div>
          </section>

          {createdTicket && (
            <section className="success-panel">
              <button
                className="close-button success-close"
                onClick={() => setCreatedTicket(null)}
                type="button"
                aria-label="Dismiss confirmation"
              >
                ×
              </button>

              <div>
                <span className="eyebrow">REQUEST SUBMITTED</span>
                <h2>Your ticket has been created successfully!</h2>
                <p>
                  Save your Ticket ID. You will need it to check your request.
                </p>
              </div>

              <div className="created-ticket-info">
                <span>YOUR TICKET ID</span>
                <strong>#{createdTicket.id}</strong>
                <span>Status: {createdTicket.status}</span>
              </div>

              <button
                className="secondary-button"
                onClick={() => {
                  setTrackingForm({
                    ticket_id: createdTicket.id || '',
                    requester_email: createdTicket.requester_email || ''
                  })
                  setTrackingError('')
                  setTrackedTicket(null)
                  setShowTracking(true)
                }}
              >
                Track This Request →
              </button>
            </section>
          )}

          <section className="student-help-grid">
            <article className="student-help-card">
              <div className="help-card-icon">✎</div>
              <h3>Raise a Request</h3>
              <p>
                Describe your campus issue and submit it to the support team.
              </p>
              <button onClick={openCreateForm}>
                Create a ticket →
              </button>
            </article>

            <article className="student-help-card">
              <div className="help-card-icon">⌕</div>
              <h3>Track Progress</h3>
              <p>
                Check your ticket status and read the latest resolution details.
              </p>
              <button onClick={openTrackingForm}>
                Track a ticket →
              </button>
            </article>
          </section>

          <section className="student-process">
            <span className="eyebrow">WHAT HAPPENS NEXT?</span>
            <h2>How your request is handled</h2>

            <div className="process-grid">
              <div className="process-step">
                <span>01</span>
                <strong>Submit</strong>
                <p>Tell us about your campus issue.</p>
              </div>

              <div className="process-step">
                <span>02</span>
                <strong>In Progress</strong>
                <p>The support team works on your request.</p>
              </div>

              <div className="process-step">
                <span>03</span>
                <strong>Resolved</strong>
                <p>Review the resolution provided by the team.</p>
              </div>
            </div>
          </section>
        </main>

        <footer className="portal-footer">
          Campus Helpdesk <span>•</span> Student & Staff Portal
        </footer>

        {showTracking && (
          <div
            className="modal-backdrop"
            onClick={() => setShowTracking(false)}
          >
            <div
              className="ticket-modal"
              onClick={e => e.stopPropagation()}
            >
              <div className="modal-heading">
                <div>
                  <span className="eyebrow">STUDENT PORTAL</span>
                  <h2>Track Your Request</h2>
                  <p>Enter your Ticket ID and registered email address.</p>
                </div>

                <button
                  className="close-button"
                  onClick={() => setShowTracking(false)}
                  type="button"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleTrackTicket}>
                <label>Ticket ID</label>
                <input
                  required
                  value={trackingForm.ticket_id}
                  onChange={e => setTrackingForm({
                    ...trackingForm,
                    ticket_id: e.target.value
                  })}
                  placeholder="Example: 0005"
                />

                <label>Requester Email</label>
                <input
                  required
                  type="email"
                  value={trackingForm.requester_email}
                  onChange={e => setTrackingForm({
                    ...trackingForm,
                    requester_email: e.target.value
                  })}
                  placeholder="Enter your registered email"
                />

                {trackingError && <p className="error">{trackingError}</p>}

                <button
                  className="primary-button submit-button"
                  type="submit"
                  disabled={trackingLoading}
                >
                  {trackingLoading ? 'Searching...' : 'Track Request'}
                </button>
              </form>

              {trackedTicket && (
                <div className="tracked-ticket">
                  <span className="eyebrow">REQUEST FOUND</span>
                  <h3>{trackedTicket.title}</h3>

                  <div className="detail-field">
                    <span>Ticket ID</span>
                    <strong>#{trackedTicket.id}</strong>
                  </div>

                  <div className="detail-field">
                    <span>Current Status</span>
                    <strong
                      className={`status ${(trackedTicket.status || '')
                        .toLowerCase().replace(' ', '-')}`}
                    >
                      {trackedTicket.status}
                    </strong>
                  </div>

                  <div className="detail-field">
                    <span>Category</span>
                    <strong>{trackedTicket.category || 'Not available'}</strong>
                  </div>

                  <div className="detail-description">
                    <h3>Issue Description</h3>
                    <p>{cleanDescription(trackedTicket.description)}</p>
                  </div>

                  {trackedTicket.resolution_details && (
                    <div className="detail-description">
                      <h3>Resolution Details</h3>
                      <p>{trackedTicket.resolution_details}</p>
                    </div>
                  )}

                  {trackedTicket.status !== 'Resolved' && (
                    <p className="message">
                      Your request is being processed. Check again later for updates.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {showForm && (
          <div
            className="modal-backdrop"
            onClick={() => setShowForm(false)}
          >
            <div
              className="ticket-modal"
              onClick={e => e.stopPropagation()}
            >
              <div className="modal-heading">
                <div>
                  <span className="eyebrow">STUDENT PORTAL</span>
                  <h2>Create New Ticket</h2>
                  <p>Submit a new campus support request.</p>
                </div>

                <button
                  className="close-button"
                  onClick={() => setShowForm(false)}
                  type="button"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleCreateTicket}>
                <label>Ticket Title</label>
                <input
                  required
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  placeholder="Enter ticket title"
                />

                <label>Description</label>
                <textarea
                  required
                  rows="4"
                  value={form.description}
                  onChange={e => setForm({
                    ...form,
                    description: e.target.value
                  })}
                  placeholder="Describe your issue..."
                />

                <label>Category</label>
                <select
                  value={form.category}
                  onChange={e => setForm({
                    ...form,
                    category: e.target.value
                  })}
                >
                  <option value="Software Bug">Software Bug</option>
                  <option value="Access Issue">Access Issue</option>
                  <option value="General Question">General Question</option>
                </select>

                <label>Requester Email</label>
                <input
                  required
                  type="email"
                  value={form.requester_email}
                  onChange={e => setForm({
                    ...form,
                    requester_email: e.target.value
                  })}
                  placeholder="yourname@example.com"
                />

                {formError && <p className="error">{formError}</p>}

                <button
                  className="primary-button submit-button"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Submit Ticket'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    )
  }

  // Support Team dashboard
  return (
    <div className="app">
      <header className="header">
        <div>
          <span className="eyebrow">CAMPUS OPERATIONS / SUPPORT TEAM</span>
          <h1>Support Dashboard</h1>
          <p>Monitor, manage and resolve campus support requests.</p>
        </div>

        <button className="secondary-button" onClick={switchRole}>
          ← Change Portal
        </button>
      </header>

      <main className="container">
        <section className="admin-welcome">
          <div>
            <span className="eyebrow">SUPPORT OVERVIEW</span>
            <h2>Ticket Management</h2>
            <p>Review incoming requests and manage their resolution.</p>
          </div>

          <button
            className="secondary-button"
            onClick={() => {
              setLoading(true)
              fetchTickets()
            }}
          >
            ↻ Refresh Tickets
          </button>
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total Tickets</span>
            <strong>{stats.total}</strong>
            <span className="stat-description">All support requests</span>
          </div>

          <div className="stat-card">
            <span className="stat-label">Open</span>
            <strong>{stats.open}</strong>
            <span className="stat-description">Awaiting action</span>
          </div>

          <div className="stat-card">
            <span className="stat-label">In Progress</span>
            <strong>{stats.progress}</strong>
            <span className="stat-description">Currently being handled</span>
          </div>

          <div className="stat-card">
            <span className="stat-label">Resolved</span>
            <strong>{stats.resolved}</strong>
            <span className="stat-description">Successfully completed</span>
          </div>
        </section>

        <section className="tickets-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">REQUEST MANAGEMENT</span>
              <h2>Support Tickets</h2>
              <p>View and manage all campus support requests.</p>
            </div>

            <span className="ticket-count">
              {filteredTickets.length} Tickets
            </span>
          </div>

          <div className="filter-bar">
            <input
              type="search"
              placeholder="Search by title, ticket ID or requester..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>

            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="Bug">Bug</option>
              <option value="Incident">Incident</option>
              <option value="Question">Question</option>
            </select>
          </div>

          {loading && <p className="message">Loading tickets...</p>}
          {error && <p className="error">{error}</p>}

          {!loading && !error && filteredTickets.length === 0 && (
            <p className="message">No matching tickets found.</p>
          )}

          <div className="ticket-list">
            {!loading && !error && filteredTickets.map(ticket => (
              <article
                className="ticket-card"
                key={ticket.name}
                onClick={() => openTicket(ticket.name)}
                role="button"
                tabIndex={0}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openTicket(ticket.name)
                  }
                }}
              >
                <div className="ticket-main">
                  <div className="ticket-id">#{ticket.name}</div>
                  <h3>{ticket.subject}</h3>

                  <p className="ticket-description">
                    {cleanDescription(ticket.description)}
                  </p>

                  <p className="requester">
                    Requester: {ticket.raised_by || 'Not available'}
                  </p>
                </div>

                <div className="ticket-meta">
                  <span className="category">
                    {ticket.ticket_type || 'Uncategorized'}
                  </span>

                  <span
                    className={`status ${(ticket.status || '')
                      .toLowerCase().replace(' ', '-')}`}
                  >
                    {ticket.status}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      {detailLoading && (
        <div className="modal-backdrop">
          <div className="ticket-modal">
            <p className="message">Loading ticket details...</p>
          </div>
        </div>
      )}

      {detailError && (
        <div className="modal-backdrop">
          <div className="ticket-modal">
            <p className="error">{detailError}</p>
            <button
              className="primary-button"
              onClick={() => setDetailError('')}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {selectedTicket && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedTicket(null)}
        >
          <div
            className="ticket-modal detail-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow">
                  TICKET #{selectedTicket.id}
                </span>
                <h2>{selectedTicket.title}</h2>
                <p>Ticket details and activity history</p>
              </div>

              <button
                className="close-button"
                onClick={() => setSelectedTicket(null)}
                type="button"
              >
                ×
              </button>
            </div>

            <div className="detail-content">
              <div className="detail-field">
                <span>Current Status</span>
                <strong>{selectedTicket.status}</strong>
              </div>

              <div className="detail-field">
                <span>Category</span>
                <strong>{selectedTicket.category || 'Uncategorized'}</strong>
              </div>

              <div className="detail-field">
                <span>Priority</span>
                <strong>{selectedTicket.priority || 'Not available'}</strong>
              </div>

              <div className="detail-field">
                <span>Requester</span>
                <strong>
                  {selectedTicket.requester_email || 'Not available'}
                </strong>
              </div>

              <div className="detail-description">
                <h3>Description</h3>
                <p>{cleanDescription(selectedTicket.description)}</p>
              </div>

              {selectedTicket.resolution_details && (
                <div className="detail-description">
                  <h3>Resolution Note</h3>
                  <p>{selectedTicket.resolution_details}</p>
                </div>
              )}

              <div className="status-actions">
                <h3>Update Status</h3>

                {selectedTicket.status === 'Open' && (
                  <button
                    className="primary-button"
                    disabled={updatingStatus}
                    onClick={() => handleStatusUpdate('In Progress')}
                  >
                    {updatingStatus ? 'Updating...' : 'Move to In Progress'}
                  </button>
                )}

                {selectedTicket.status === 'In Progress' && (
                  <>
                    <label>Resolution Note</label>
                    <textarea
                      rows="3"
                      value={resolutionNote}
                      onChange={e => setResolutionNote(e.target.value)}
                      placeholder="Describe how this issue was resolved..."
                    />

                    <button
                      className="primary-button submit-button"
                      disabled={updatingStatus}
                      onClick={() => handleStatusUpdate('Resolved')}
                    >
                      {updatingStatus ? 'Updating...' : 'Mark as Resolved'}
                    </button>
                  </>
                )}

                {selectedTicket.status === 'Resolved' && (
                  <p className="message">
                    This ticket has been resolved. No further status changes are allowed.
                  </p>
                )}

                {actionMessage && (
                  <p className="message">{actionMessage}</p>
                )}
              </div>

              <div className="history-section">
                <h3>Ticket History</h3>

                {ticketHistory.length === 0 && (
                  <p className="message">
                    No status or resolution history available yet.
                  </p>
                )}

                {ticketHistory.map((item, index) => (
                  <div
                    className="history-item"
                    key={`${item.timestamp}-${index}`}
                  >
                    <strong>
                      {item.status_change
                        ? `${item.status_change.from} → ${item.status_change.to}`
                        : 'Resolution note updated'}
                    </strong>

                    <p>{formatDate(item.timestamp)}</p>
                    <p>By: {item.user}</p>

                    {item.resolution_note && (
                      <p>Resolution: {item.resolution_note}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
