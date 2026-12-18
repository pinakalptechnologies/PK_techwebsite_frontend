import { useEffect, useState, type FormEvent } from "react"

import { SeoHead } from "@/components/site/SeoHead"
import { LEAD_STATUSES } from "@/content/site"

const TOKEN_KEY = "pinakalp.inbox-token"

type RequestRow = {
  id: string
  name: string
  email: string | null
  message: string
  created_at: string
  company_name: string | null
  phone: string | null
  services: string[]
  budget_range: string | null
  preferred_contact: string | null
  timezone: string | null
  lead_status: string
  notes: string | null
}

function when(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value))
}

function whatsApp(phone: string) {
  const digits = phone.replace(/\D/g, "")
  return digits ? `https://wa.me/${digits}` : ""
}

function authHeaders(token: string, json = false): HeadersInit {
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` }
  if (json) headers["Content-Type"] = "application/json"
  return headers
}

export function InboxPage() {
  const [token, setToken] = useState("")
  const [draft, setDraft] = useState("")
  const [ready, setReady] = useState(false)
  const [requests, setRequests] = useState<RequestRow[]>([])
  const [error, setError] = useState("")

  function lockOut(message: string) {
    sessionStorage.removeItem(TOKEN_KEY)
    setToken("")
    setRequests([])
    setError(message)
  }

  useEffect(() => {
    try {
      setToken(sessionStorage.getItem(TOKEN_KEY) ?? "")
    } catch {
      setToken("")
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready || !token) return
    let cancelled = false
    fetch("/api/requests", { headers: authHeaders(token) })
      .then(async (response) => {
        if (cancelled) return
        if (response.status === 401) {
          lockOut("That token was rejected")
          return
        }
        if (!response.ok) throw new Error("Could not load requests")
        setRequests(await response.json())
        setError("")
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [ready, token])

  function unlock(event: FormEvent) {
    event.preventDefault()
    const next = draft.trim()
    if (!next) return
    sessionStorage.setItem(TOKEN_KEY, next)
    setDraft("")
    setToken(next)
  }

  async function patch(id: string, body: { lead_status?: string; notes?: string }) {
    const response = await fetch(`/api/requests/${id}`, {
      method: "PATCH",
      headers: authHeaders(token, true),
      body: JSON.stringify(body),
    })
    if (response.status === 401) {
      lockOut("That token was rejected")
      return
    }
    if (!response.ok) {
      setError("Could not update that request")
      return
    }
    const saved = (await response.json()) as RequestRow
    setRequests((current) => current.map((row) => (row.id === id ? saved : row)))
  }

  async function exportCsv() {
    const response = await fetch("/api/requests/export.csv", { headers: authHeaders(token) })
    if (response.status === 401) {
      lockOut("That token was rejected")
      return
    }
    if (!response.ok) {
      setError("Could not export requests")
      return
    }
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "pinakalp-requests.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <SeoHead
        title="Requests Inbox | Pinakalp"
        description="Internal lead inbox."
        path="/inbox"
        noindex
      />
      <main className="sheet inbox">
      <header className="sheet-head inbox-head">
        <div>
          <p>Pinakalp</p>
          <h1>Requests</h1>
        </div>
        {token ? (
          <button type="button" className="export-link" onClick={exportCsv}>
            Export to Excel
          </button>
        ) : null}
      </header>
      {ready && !token ? (
        <form onSubmit={unlock}>
          <label htmlFor="inbox-token">Inbox token</label>
          <input
            id="inbox-token"
            type="password"
            value={draft}
            autoComplete="current-password"
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit">Unlock</button>
        </form>
      ) : null}
      {error ? <p className="sheet-error">{error}</p> : null}
      <div className="inbox-scroll">
        <table>
          <thead>
            <tr>
              {[
                "Date / time",
                "Status",
                "Name",
                "Company",
                "WhatsApp / phone",
                "Email",
                "Services",
                "Budget",
                "Preferred contact",
                "Timezone",
                "Message",
                "Notes",
              ].map((heading) => (
                <th key={heading}>{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr>
                <td colSpan={12}>No requests yet.</td>
              </tr>
            ) : (
              requests.map((row) => (
                <tr key={row.id}>
                  <td>{when(row.created_at)}</td>
                  <td>
                    <select
                      value={row.lead_status}
                      aria-label={`Status for ${row.name}`}
                      onChange={(event) => patch(row.id, { lead_status: event.target.value })}
                    >
                      {LEAD_STATUSES.map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </td>
                  <td>{row.name}</td>
                  <td>{row.company_name || "—"}</td>
                  <td>
                    {row.phone ? (
                      <a href={whatsApp(row.phone)} target="_blank" rel="noreferrer">
                        {row.phone}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>{row.email || "—"}</td>
                  <td>
                    <span className="tag-line">{row.services.join(", ") || "—"}</span>
                  </td>
                  <td>{row.budget_range || "—"}</td>
                  <td>{row.preferred_contact || "—"}</td>
                  <td>{row.timezone || "—"}</td>
                  <td>{row.message}</td>
                  <td>
                    <textarea
                      rows={2}
                      defaultValue={row.notes ?? ""}
                      aria-label={`Notes for ${row.name}`}
                      onBlur={(event) => {
                        const notes = event.target.value
                        if (notes !== (row.notes ?? "")) patch(row.id, { notes })
                      }}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
    </>
  )
}
