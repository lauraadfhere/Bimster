/* Sends a high-blood-pressure alert email.
 *
 * Abuse guards: the caller must hold a valid Parse session (checked against
 * /users/me), at most 3 recipients, and 10 sends per user per hour.
 * Provider: Resend (RESEND_API_KEY + ALERT_FROM_EMAIL). Without them the
 * route returns the composed email as a preview instead of sending. */

const PARSE_URL = process.env.NEXT_PUBLIC_PARSE_URL
const PARSE_APP_ID = process.env.NEXT_PUBLIC_PARSE_APP_ID
const PARSE_REST_KEY = process.env.PARSE_REST_KEY
const RESEND_API_KEY = process.env.RESEND_API_KEY
const ALERT_FROM = process.env.ALERT_FROM_EMAIL

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const WINDOW_MS = 60 * 60 * 1000
const MAX_PER_WINDOW = 10
const sent = new Map<string, number[]>()

const fail = (status: number, error: string) => Response.json({ status: "failed", error }, { status })
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)

async function verifySession(token: string | null) {
  if (!PARSE_URL || !PARSE_APP_ID) return null
  if (!token) return null
  const res = await fetch(`${PARSE_URL}/users/me`, {
    headers: {
      "X-Parse-Application-Id": PARSE_APP_ID,
      ...(PARSE_REST_KEY ? { "X-Parse-REST-API-Key": PARSE_REST_KEY } : {}),
      "X-Parse-Session-Token": token,
    },
    cache: "no-store",
  })
  if (!res.ok) return null
  const me = await res.json()
  return { id: String(me.objectId), name: String(me.name || me.username || "") }
}

interface Body {
  to?: unknown
  test?: unknown
  kind?: unknown
  details?: unknown
  message?: unknown
  patient?: unknown
  threshold?: unknown
  reading?: { date?: unknown; time?: unknown; person?: unknown; sys?: unknown; dia?: unknown; pulse?: unknown; cat?: unknown; note?: unknown }
}

export async function POST(request: Request) {
  let body: Body
  try {
    body = await request.json()
  } catch {
    return fail(400, "Invalid JSON")
  }

  const to = Array.isArray(body.to) ? body.to.map(String).map((s) => s.trim()).filter(Boolean) : []
  if (!to.length || to.length > 3 || !to.every((e) => EMAIL_RE.test(e))) return fail(400, "Give 1 to 3 valid recipient addresses.")
  const kind = ["bp", "trigger", "device", "test", "caregiver", "missed", "simulation"].includes(String(body.kind)) ? String(body.kind) : "bp"
  const patient = String(body.patient ?? "").slice(0, 80) || "Your family member"
  const details = (Array.isArray(body.details) ? body.details : []).slice(0, 8).map((d) => String(d).slice(0, 240))
  const message = String(body.message ?? "").slice(0, 240)
  const r = body.reading ?? {}
  const sys = Number(r.sys)
  const dia = Number(r.dia)
  const hasReading = body.reading != null
  if (hasReading && !(sys >= 50 && sys <= 300 && dia >= 30 && dia <= 200 && sys > dia)) return fail(400, "Reading is not a valid blood pressure.")
  if (!hasReading && kind !== "device" && kind !== "missed" && kind !== "simulation") return fail(400, "A reading is required.")
  if ((kind === "device" || kind === "missed" || kind === "simulation") && !message) return fail(400, "A message is required.")
  const pulse = r.pulse == null ? null : Number(r.pulse)
  const person = String(r.person ?? "").slice(0, 80)
  const when = `${String(r.date ?? "").slice(0, 10)} ${String(r.time ?? "").slice(0, 5)}`.trim()
  const cat = String(r.cat ?? "").slice(0, 20)
  const note = String(r.note ?? "").slice(0, 200)
  const threshold = String(body.threshold ?? "").slice(0, 60)
  const test = body.test === true

  const subject =
    (test ? "[Test] " : "") +
    (kind === "simulation"
      ? `Bimster simulation: ${patient} — ${message || "alert digest"}`
      : kind === "caregiver"
      ? `Bimster: very high reading for ${patient} (${sys}/${dia})`
      : kind === "missed"
        ? `Bimster: ${patient} missed a blood-pressure reading`
        : kind === "device"
      ? `Bimster device message: ${message}`
      : kind === "trigger"
        ? `Bimster trigger: ${details.length} rule(s) fired on ${sys}/${dia}`
        : `Bimster alert: high blood pressure ${sys}/${dia}${cat ? ` (${cat})` : ""}`)
  const lines = [
    test
      ? "This is a test of your Bimster alert settings."
      : kind === "simulation"
        ? `A simulation run for ${patient} raised the alerts below. These values are synthetic test data, not a real patient.`
      : kind === "caregiver"
        ? `${patient} recorded a very high blood-pressure reading. Please check in with them.`
        : kind === "missed"
          ? `${patient} has not recorded: ${message}. A gentle reminder may help.`
          : kind === "device"
        ? "Your connected device reported a problem."
        : kind === "trigger"
          ? "A new reading fired one or more of your trigger rules."
          : "A reading above your alert threshold was recorded.",
    "",
    ...(kind === "device" ? [`Device: ${message}`, `When: ${when || "just now"}`] : []),
    ...(hasReading
      ? [
          `Reading: ${sys}/${dia} mm Hg${pulse ? `, pulse ${pulse} bpm` : ""}`,
          `Category: ${cat || "–"}`,
          `When: ${when || "–"}`,
          `Person: ${person || "–"}`,
          note ? `Note: ${note}` : "",
          threshold && kind !== "device" ? `Threshold: ${threshold}` : "",
        ]
      : []),
    ...(details.length ? ["", ...details] : []),
    "",
    "If a reading is above 180/120, rest 5 minutes and measure again. If it stays high, contact a doctor. With chest pain, breathlessness, weakness, confusion or vision changes, call emergency services.",
    "",
    ...(kind === "caregiver" || kind === "missed"
      ? [`You receive this because ${patient} gave permission in Bimster to share these alerts with you. They can withdraw it at any time.`, ""]
      : []),
    "Bimster is not a medical device and does not diagnose.",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "")
  const text = lines.join("\n")

  const user = await verifySession(request.headers.get("x-parse-session-token"))
  if (!user) {
    /* no verified session: never send, but still show what would go out */
    return Response.json({ status: "preview", subject, text, reason: "Sign in to send real emails." })
  }

  const now = Date.now()
  const recent = (sent.get(user.id) ?? []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX_PER_WINDOW) return fail(429, "Alert limit reached — at most 10 emails per hour.")

  if (!RESEND_API_KEY || !ALERT_FROM) return Response.json({ status: "preview", subject, text, reason: "No email provider configured." })

  const html = `<div style="font-family:system-ui,sans-serif;max-width:520px">
<div style="background:#001891;color:#fff;padding:16px 20px;font-weight:800;font-size:18px">Bimster</div>
<div style="padding:20px;border:1px solid #e5e7eb;border-top:0">
${hasReading ? `<p style="font-size:28px;font-weight:800;margin:0 0 4px;color:#b91c1c">${sys}/${dia} <span style="font-size:14px;color:#6b7280">mm Hg</span></p>` : ""}
${lines.map((l) => (l ? `<p style="margin:6px 0;color:#374151">${esc(l)}</p>` : "<br>")).join("")}
</div></div>`

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: ALERT_FROM, to, subject, text, html }),
  })
  if (!res.ok) return fail(502, `Email provider error ${res.status}`)
  sent.set(user.id, [...recent, now])
  return Response.json({ status: "sent", subject })
}
