// What a buyer sees after scanning the QR code on a service book PDF. Printed
// codes last for years, so every /r/<code> address must keep answering. It reads
// the database on each visit because a rider can switch a link off at any time,
// which is why this page cannot be prerendered like the rest of the site.

export type ReportEnv = { SUPABASE_URL: string; SUPABASE_PUBLISHABLE_KEY: string }

type Service = {
  date: string | null
  // Null when the rider's record has neither a description nor a type.
  label: string | null
  type: string | null
  // Records shared before items were added to the snapshot don't have them.
  items?: { label: string }[]
  odometer_km: number | null
  workshop: string
  has_receipt: boolean
}
type ActiveReport = {
  status: 'active'
  generated_at: string
  snapshot: {
    bike: {
      make: string | null
      model: string | null
      year: number | null
      odometer_km: number | null
      coe_expiry: string | null
    }
    counts: { services: number }
    receipts_attached: number
    services: Service[]
  }
}
type RevokedReport = { status: 'revoked'; revoked_at: string }
type Report = ActiveReport | RevokedReport | null

// Codes are case-sensitive base62 (app.gen_report_code), so case must survive.
// The length allows for longer codes later without letting junk reach the database.
const REPORT_PATH = /^\/r\/([A-Za-z0-9]{1,64})\/?$/

const HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  // Revoking has to take effect at once.
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  // The code is the only thing protecting the page, so it must not travel in a Referer.
  'Referrer-Policy': 'no-referrer',
  // public/_headers covers static assets only, so the same set is repeated here.
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Strict-Transport-Security': 'max-age=31536000',
}

export async function handleReportRequest(
  request: Request,
  env: ReportEnv,
  fetchFn: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { ...HEADERS, Allow: 'GET, HEAD' } })
  }
  const code = REPORT_PATH.exec(new URL(request.url).pathname)?.[1]
  const { status, body } = code ? await answerFor(code, env, fetchFn) : { status: 404, body: notFound() }
  return new Response(request.method === 'HEAD' ? null : page(body), { status, headers: HEADERS })
}

async function answerFor(code: string, env: ReportEnv, fetchFn: typeof fetch) {
  try {
    const report = await fetchReport(code, env, fetchFn)
    if (report === null) return { status: 404, body: notFound() }
    return { status: 200, body: report.status === 'revoked' ? revoked(report) : active(report) }
  } catch (error) {
    console.error('report lookup failed', error)
    return { status: 503, body: unavailable() }
  }
}

async function fetchReport(code: string, env: ReportEnv, fetchFn: typeof fetch): Promise<Report> {
  const response = await fetchFn(`${env.SUPABASE_URL}/rest/v1/rpc/get_ownership_report`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_short_code: code }),
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error(`get_ownership_report answered ${response.status}`)
  const report = (await response.json()) as Report
  if (report !== null && report.status !== 'active' && report.status !== 'revoked') {
    throw new Error('get_ownership_report returned an unknown status')
  }
  return report
}

function active({ generated_at, snapshot: s }: ActiveReport): string {
  const name = [s.bike.make?.trim(), s.bike.model?.trim()].filter(Boolean).join(' ') || 'Bike'
  const coe = coeDate(s.bike.coe_expiry)
  const facts = [
    kilometres(s.bike.odometer_km),
    coe && `COE till ${coe}`,
    count(s.counts.services, 'service'),
    `${count(s.receipts_attached, 'receipt')} attached`,
  ]
  return `<div class="notice"><strong>Real MyRideSG record.</strong> Unchanged since ${date(generated_at)}. Entered by the owner. Not stamped or checked by a workshop.</div>
    <h1>${escapeHtml(name)}${s.bike.year == null ? '' : ` · ${s.bike.year}`}</h1>
    <p>${facts.filter(Boolean).join(' · ')}</p>
    ${s.services.length === 0 ? '<p>No services recorded</p>' : serviceTable(s.services)}
    <p class="small">Owner-logged records, not an independently attested history. Verify COE and inspection status on OneMotoring, and consider a neutral workshop inspection before purchase.</p>`
}

function serviceTable(services: Service[]): string {
  return `<table>
      <thead><tr><th scope="col">Date</th><th scope="col">Service</th><th scope="col" class="km">Mileage</th></tr></thead>
      <tbody>${services.map(serviceRow).join('')}</tbody>
    </table>`
}

function serviceRow(service: Service): string {
  const details = [service.workshop && escapeHtml(service.workshop), service.has_receipt && 'Receipt attached']
  return `<tr>
        <td class="date">${service.date ? date(service.date) : ''}</td>
        <td>${escapeHtml(jobs(service))}${details.filter(Boolean).map((detail) => `<div class="small">${detail}</div>`).join('')}</td>
        <td class="km">${kilometres(service.odometer_km) ?? ''}</td>
      </tr>`
}

// Labour is a charge, not a job. The app leaves it out of the service book the same way.
function jobs({ items = [], label }: Service): string {
  const labels = items.map((item) => item.label).filter((item) => !/\blabou?r\b/i.test(item))
  if (labels.length > 0) return labels.join(', ')
  const name = label?.trim() || 'service'
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function revoked({ revoked_at }: RevokedReport): string {
  return `<div class="notice warn">This service book was switched off by the owner on ${date(revoked_at)}.</div>`
}

function notFound(): string {
  return `<p><strong>No service book found for this code.</strong></p>
    <p>Check the address matches the paper exactly, including capital letters, then ask the seller.</p>`
}

function unavailable(): string {
  return `<p><strong>We couldn't check this service book right now.</strong></p>
    <p>Please try again later. This does not mean the document is fake.</p>`
}

function page(body: string): string {
  return `<!doctype html>
<html lang="en-SG">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Service book | MyRideSG</title>
<style>
  body { margin: 0; background: #ffffff; color: #202126; font: 16px/1.6 system-ui, -apple-system, 'Segoe UI', sans-serif; }
  main { max-width: 520px; margin: 0 auto; padding: 24px 16px; }
  .brand { margin: 0 0 16px; font-weight: 700; }
  .notice { margin-bottom: 16px; padding: 12px; border-radius: 10px; background: #f0f1f3; }
  .warn { background: #f4e9e7; color: #9b0f06; }
  h1 { margin: 0 0 8px; font-size: 24px; line-height: 1.25; }
  .small { color: #6f7178; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 10px 12px 10px 0; border-bottom: 1px solid #e3e4e8; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
  th { color: #6f7178; font-size: 13px; font-weight: 400; }
  .date, .km { white-space: nowrap; }
  .km { padding-right: 0; text-align: right; }
</style>
</head>
<body>
<main>
  <p class="brand">MyRideSG</p>
  ${body}
</main>
</body>
</html>`
}

function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? '' : 's'}`
}

function kilometres(km: number | null): string | null {
  return km ? `${km.toLocaleString('en-SG')} km` : null
}

// coe_expiry is free text: a full date, perhaps with a time, a month such as 2031-03, or anything else.
function coeDate(coe: string | null): string | null {
  if (!coe || !/^\d{4}-\d{2}(-\d{2}([T ].*)?)?$/.test(coe) || Number.isNaN(Date.parse(coe))) return null
  return coe.length === 7
    ? new Date(coe).toLocaleDateString('en-SG', { month: 'short', year: 'numeric', timeZone: 'Asia/Singapore' })
    : date(coe)
}

function date(iso: string): string {
  return new Date(iso).toLocaleDateString('en-SG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Singapore',
  })
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}
