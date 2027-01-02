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
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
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
  const mileage = kilometres(s.bike.odometer_km)
  const facts = [
    fact('Mileage', mileage && `${mileage} km`),
    fact('COE till', coeDate(s.bike.coe_expiry)),
    fact('Services', s.counts.services),
    fact('Receipts', s.receipts_attached),
  ]
  return `<p class="sub">Real MyRideSG record, unchanged since ${date(generated_at)}</p>
  <div class="book">
    <div class="top">
      <h2>${escapeHtml(name)}</h2>
      ${s.bike.year == null ? '' : `<p class="year">${s.bike.year}</p>`}
      <dl>${facts.join('')}</dl>
    </div>
    <div class="fold"><i></i><i></i></div>
    <div class="record">
      ${s.services.length === 0 ? '<p class="empty">No services recorded</p>' : serviceTable(s.services)}
      <p class="end">Entered by the owner. Not stamped or checked by a workshop.</p>
    </div>
  </div>
  <p class="advice">Before you buy, check the COE and inspection on OneMotoring, and have a workshop look at the bike.</p>`
}

function fact(label: string, value: string | number | null): string {
  return value === null ? '' : `<div><dt>${label}</dt><dd>${value}</dd></div>`
}

function serviceTable(services: Service[]): string {
  return `<table>
        <thead><tr><th scope="col">Service record</th><th scope="col" class="km">km</th><th scope="col" class="receipt">Receipt</th></tr></thead>
        <tbody>${services.map(serviceRow).join('')}</tbody>
      </table>`
}

const TICK = '<svg role="img" aria-label="Receipt attached" class="tick" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>'
const DASH = '<svg role="img" aria-label="No receipt" class="dash" viewBox="0 0 8 2"><path d="M0 1h8"/></svg>'

function serviceRow(service: Service): string {
  const details = [service.date && date(service.date), service.workshop && escapeHtml(service.workshop)].filter(Boolean)
  return `<tr><td><b>${escapeHtml(jobs(service))}</b>${details.length > 0 ? `<small>${details.join(' · ')}</small>` : ''}</td>
          <td class="km">${kilometres(service.odometer_km) ?? ''}</td><td class="receipt">${service.has_receipt ? TICK : DASH}</td></tr>`
}

// Labour is a charge, not a job. The app leaves it out of the service book the same way.
function jobs({ items = [], label }: Service): string {
  const labels = items.map((item) => item.label).filter((item) => !/\blabou?r\b/i.test(item))
  if (labels.length > 0) return labels.join(', ')
  const name = label?.trim() || 'service'
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function revoked({ revoked_at }: RevokedReport): string {
  return message(`The owner switched off this service book on ${date(revoked_at)}.`, 'If you still need it, ask the seller for a new link.')
}

function notFound(): string {
  return message(
    'No service book found for this code.',
    'Check the address matches the paper exactly, including capital letters, then ask the seller.',
  )
}

function unavailable(): string {
  return message(
    "We couldn't check this service book right now.",
    'Please try again later. This does not mean the document is fake.',
  )
}

function message(headline: string, next: string): string {
  return `<div class="book"><div class="message"><p><b>${headline}</b></p><p>${next}</p></div></div>`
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
  /* The app's Service book (apps/mobile/features/reports/book/ServiceBook.tsx in the
     monorepo), with its colours and lettering. The paper stays light in dark mode. */
  @font-face { font-family: Barlow; src: url(/fonts/barlow-600.woff2) format('woff2'); font-weight: 600; font-display: swap; }
  @font-face { font-family: 'Barlow Condensed'; src: url(/fonts/barlow-condensed-600.woff2) format('woff2'); font-weight: 600; font-display: swap; }
  @font-face { font-family: Manrope; src: url(/fonts/manrope.woff2) format('woff2'); font-weight: 200 800; font-display: swap; }
  :root { color-scheme: light dark; --ground: hsl(30 20% 98%); --text: #0a0a0a; --soft: #635e5e; --cover: #9b0f06; --paper: #edeae6; --ink: #0a0a0a; --muted: #635e5e; --rule: rgba(99, 94, 94, .25); --tick: hsl(165 76% 24.5%); }
  @media (prefers-color-scheme: dark) { :root { --ground: #000; --text: #fafafa; --soft: #a3a3a3; } }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--ground); color: var(--text); font: 400 .875rem/1.5 Manrope, system-ui, sans-serif; }
  main { max-width: 560px; margin: 0 auto; padding: 20px 14px 32px; }
  .brand { margin: 0 0 18px; font: 600 1.0625rem/1 Barlow, system-ui, sans-serif; }
  h1 { margin: 0 0 20px; font: 600 2.125rem/1.1 Barlow, system-ui, sans-serif; }
  .sub { margin: -14px 0 20px; color: var(--soft); }
  .book { padding: 5px; border-radius: 16px; background: var(--cover); color: var(--ink); box-shadow: 0 10px 24px rgba(0, 0, 0, .18); }
  .top, .record, .message { background: var(--paper); overflow-wrap: anywhere; }
  .top { padding: 18px 16px; border-radius: 12px 12px 0 0; }
  .record { overflow: hidden; border-radius: 0 0 12px 12px; }
  h2 { margin: 0; font: 600 1.625rem/1.15 Barlow, system-ui, sans-serif; }
  .year { margin: 2px 0 0; color: var(--muted); font-weight: 500; }
  dl { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin: 14px 0 0; }
  dt { color: var(--muted); font-size: .75rem; font-weight: 500; }
  dd { margin: 0; font: 600 1.0625rem/1.3 'Barlow Condensed', system-ui, sans-serif; }
  .fold { position: relative; display: flex; align-items: center; justify-content: space-around; height: 20px; margin: -10px 0; background: linear-gradient(transparent, rgba(0, 0, 0, .13) 48%, rgba(0, 0, 0, .22) 50%, rgba(0, 0, 0, .08) 54%, transparent); }
  .fold i { width: 26px; height: 3px; border-radius: 2px; background: var(--muted); opacity: .7; box-shadow: 0 1px 1px rgba(255, 255, 255, .7); }
  table { width: 100%; border-collapse: collapse; }
  th { padding: 18px 16px 8px; font: 600 1.0625rem/1.2 Barlow, system-ui, sans-serif; text-align: left; vertical-align: bottom; }
  th.km, th.receipt { color: var(--muted); font: 600 .75rem/1.5 Manrope, system-ui, sans-serif; }
  td { height: 52px; padding: 8px 8px 8px 16px; border-top: 1px solid var(--rule); }
  td + td { border-left: 1px solid var(--rule); }
  td b { display: block; font-weight: 600; line-height: 1.4; }
  small, .end { color: var(--muted); font-size: .75rem; }
  .km { width: 4.625rem; padding-left: 4px; padding-right: 10px; text-align: right; white-space: nowrap; }
  td.km { font: 600 1.0625rem/1 'Barlow Condensed', system-ui, sans-serif; }
  .receipt { width: 3.25rem; padding-left: 0; padding-right: 0; text-align: center; white-space: nowrap; }
  th.receipt { text-align: center; }
  svg { vertical-align: middle; fill: none; }
  .tick { width: 18px; stroke: var(--tick); stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
  .dash { width: 8px; stroke: var(--muted); stroke-width: 2; opacity: .55; }
  .end { margin: 0; padding: 12px 16px 16px; border-top: 1px solid var(--rule); }
  .empty { margin: 0; padding: 32px 16px 24px; text-align: center; font-weight: 600; }
  .advice { margin: 20px 2px 0; color: var(--soft); font-size: .8125rem; }
  .message { padding: 28px 16px; border-radius: 12px; text-align: center; }
  .message p { margin: 0; }
  .message p + p { margin-top: 8px; color: var(--muted); }
  .message b { font: 600 1.25rem/1.3 Barlow, system-ui, sans-serif; }
</style>
</head>
<body>
<main>
  <p class="brand">MyRideSG</p>
  <h1>Service book</h1>
  ${body}
</main>
</body>
</html>`
}

function kilometres(km: number | null): string | null {
  return km ? km.toLocaleString('en-SG') : null
}

// coe_expiry is free text: a full date, perhaps with a time, a month such as 2031-03, or anything else.
function coeDate(coe: string | null): string | null {
  if (!coe || !/^\d{4}-\d{2}(-\d{2}([T ].*)?)?$/.test(coe) || Number.isNaN(Date.parse(coe))) return null
  // Date.parse rolls 30 Feb over into March.
  if (coe.length > 7 && new Date(coe.slice(0, 10)).getUTCDate() !== Number(coe.slice(8, 10))) return null
  const day = date(coe)
  return coe.length === 7 ? day.slice(day.indexOf(' ') + 1) : day
}

// Intl shortens September to "Sept" here; the app writes "Sep".
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const SINGAPORE_OFFSET_MS = 8 * 60 * 60 * 1000

function date(iso: string): string {
  const day = new Date(Date.parse(iso) + SINGAPORE_OFFSET_MS)
  return `${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]} ${day.getUTCFullYear()}`
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}
