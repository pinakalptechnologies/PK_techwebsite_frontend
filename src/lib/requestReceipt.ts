export const REQUEST_RECEIPT_STORAGE_KEY = "pinakalp_request_receipt"
export const REQUEST_RECEIPT_EVENT = "pinakalp:request-receipt"

export type RequestReceipt = {
  firstName: string
  clientId: string
  preferredContact: string
  servicesCount: number
  submittedAt: string
}

export function extractFirstName(fullName: string): string {
  const trimmed = fullName.trim()
  if (!trimmed) return ""
  const token = trimmed.split(/\s+/)[0] ?? ""
  return token.slice(0, 60)
}

function isValidReceipt(value: unknown): value is RequestReceipt {
  if (!value || typeof value !== "object") return false
  const record = value as Record<string, unknown>
  return (
    typeof record.firstName === "string" &&
    typeof record.clientId === "string" &&
    typeof record.preferredContact === "string" &&
    typeof record.servicesCount === "number" &&
    Number.isFinite(record.servicesCount) &&
    typeof record.submittedAt === "string"
  )
}

function dispatchReceiptEvent() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(REQUEST_RECEIPT_EVENT))
}

export function readReceipt(): RequestReceipt | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.sessionStorage.getItem(REQUEST_RECEIPT_STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isValidReceipt(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveReceipt(receipt: RequestReceipt): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.setItem(REQUEST_RECEIPT_STORAGE_KEY, JSON.stringify(receipt))
  } catch {
    // Ignore storage quota/privacy-mode failures; in-memory UI confirmation still renders.
  }
  dispatchReceiptEvent()
}

export function clearReceipt(): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(REQUEST_RECEIPT_STORAGE_KEY)
  } catch {
    // Ignore storage failures.
  }
  dispatchReceiptEvent()
}

export function subscribeReceipt(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {}
  const onEvent = () => callback()
  window.addEventListener(REQUEST_RECEIPT_EVENT, onEvent)
  return () => window.removeEventListener(REQUEST_RECEIPT_EVENT, onEvent)
}
