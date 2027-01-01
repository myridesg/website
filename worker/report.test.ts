import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { handleReportRequest } from './report.ts'

const env = { SUPABASE_URL: 'https://db.example', SUPABASE_PUBLISHABLE_KEY: 'public-key' }

const active = {
  status: 'active',
  generated_at: '2026-07-23T16:30:00Z',
  revoked_at: null,
  snapshot: {
    bike: { make: 'Honda', model: 'CB400', year: 2019, odometer_km: 62720, coe_expiry: '2031-03-12' },
    months_tracked: 14,
    counts: { services: 2, fuel: 40 },
    odometer_consistent: true,
    receipts_attached: 3,
    promptly: { within_days: 7, logged_promptly: 4, total: 6 },
    services: [
      {
        date: '2026-07-01', type: 'other', label: 'Engine flush, Oil additive, Labour', odometer_km: 62100,
        items: [{ label: 'Engine flush' }, { label: 'Oil additive' }, { label: 'Labour fee' }],
        workshop: 'Ah Seng Motor', has_receipt: true,
      },
      { date: '2026-02-14', type: 'chain_sprocket', label: 'chain sprocket', odometer_km: 58300, workshop: 'Bike Hub', has_receipt: false },
    ],
  },
}

function database(body: unknown, status = 200) {
  const calls: { url: string; init: RequestInit }[] = []
  const fetchFn = async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} })
    return new Response(JSON.stringify(body), { status })
  }
  return { calls, fetchFn: fetchFn as typeof fetch }
}

const showing = async (snapshot: object) =>
  (await visit('/r/AbC123xYz0', database({ ...active, snapshot: { ...active.snapshot, ...snapshot } }).fetchFn)).text()

const fact = (label: string, value: string | number) => `<dt>${label}</dt><dd>${value}</dd>`

const visit = (path: string, fetchFn: typeof fetch, method = 'GET') =>
  handleReportRequest(new Request(`https://myridesg.com${path}`, { method }), env, fetchFn)

test('looks the code up with its capital letters intact', async () => {
  const db = database(active)
  await visit('/r/AbC123xYz0', db.fetchFn)
  assert.equal(db.calls[0].url, 'https://db.example/rest/v1/rpc/get_ownership_report')
  assert.deepEqual(JSON.parse(String(db.calls[0].init.body)), { p_short_code: 'AbC123xYz0' })
  assert.equal(new Headers(db.calls[0].init.headers).get('apikey'), 'public-key')
})

test('accepts the address with a trailing slash', async () => {
  const db = database(active)
  const res = await visit('/r/AbC123xYz0/', db.fetchFn)
  assert.equal(res.status, 200)
  assert.deepEqual(JSON.parse(String(db.calls[0].init.body)), { p_short_code: 'AbC123xYz0' })
})

test('shows the bike and every service in the book', async () => {
  const html = await showing({})
  for (const expected of ['<title>Service book | MyRideSG</title>', '<h1>Service book</h1>', '<h2>Honda CB400</h2>', '2019',
    fact('Mileage', '62,720 km'), fact('COE till', '12 Mar 2031'), fact('Services', 2), fact('Receipts', 3),
    'Engine flush, Oil additive', '1 Jul 2026 · Ah Seng Motor', '>62,100<',
    'Chain sprocket', '14 Feb 2026 · Bike Hub', '>58,300<', 'OneMotoring']) {
    assert.ok(html.includes(expected), `missing: ${expected}`)
  }
  assert.equal(html.split('aria-label="Receipt attached"').length - 1, 1)
  assert.equal(html.split('aria-label="No receipt"').length - 1, 1)
})

test('loads its lettering from this site only, and every file it names is there', async () => {
  const res = await visit('/r/AbC123xYz0', database(active).fetchFn)
  const html = await res.text()
  const urls = [...html.matchAll(/url\(([^)]*)\)/g)].map(([, url]) => url)
  assert.equal(urls.length, 3)
  for (const url of urls) {
    assert.match(url, /^\/fonts\/[a-z0-9-]+\.woff2$/)
    assert.ok(existsSync(new URL(`../public${url}`, import.meta.url)), url)
  }
})

test('writes September the way the app does', async () => {
  const [service] = active.snapshot.services
  const html = await showing({ services: [{ ...service, date: '2026-09-21' }] })
  assert.ok(html.includes('21 Sep 2026 · '))
})

test('leaves labour out of the jobs, and falls back to the label when nothing else is left', async () => {
  assert.ok(!(await showing({})).includes('Labour'))
  const [service] = active.snapshot.services
  const html = await showing({ services: [{ ...service, label: 'oil change', items: [{ label: 'Labor' }] }] })
  assert.ok(html.includes('Oil change'))
  assert.ok(!html.includes('Labor'))
})

test('no longer lists fuel logs, months tracked or the odometer and promptness checks', async () => {
  const html = await showing({})
  for (const gone of ['fuel log', 'month', 'Odometer', 'logged within']) {
    assert.ok(!html.includes(gone), `still there: ${gone}`)
  }
})

test('prints a month-only COE date without inventing a day', async () => {
  const html = await showing({ bike: { ...active.snapshot.bike, coe_expiry: '2031-03' } })
  assert.ok(html.includes(fact('COE till', 'Mar 2031')))
})

test('reads a COE date that carries a time', async () => {
  for (const coe_expiry of ['2031-03-12T00:00:00Z', '2031-03-12 00:00:00+00']) {
    const html = await showing({ bike: { ...active.snapshot.bike, coe_expiry } })
    assert.ok(html.includes(fact('COE till', '12 Mar 2031')), coe_expiry)
  }
})

test('leaves out a COE date it cannot read', async () => {
  for (const coe_expiry of [null, '', 'next year', '2031-13', '2031-03-99', '2031-02-30']) {
    const html = await showing({ bike: { ...active.snapshot.bike, coe_expiry } })
    assert.ok(!html.includes('COE till'), String(coe_expiry))
    assert.ok(!html.includes('Invalid Date'), String(coe_expiry))
  }
})

test('never shows private data, even when the snapshot carries it', async () => {
  const services = active.snapshot.services.map((service) => ({
    ...service, cost_sgd: 7341, labour_cost_sgd: 7352, items: [{ label: 'Engine flush', cost_sgd: 7363 }],
  }))
  const html = await showing({
    services,
    totals: { services_sgd: 8411, fuel_sgd: 8422, expenses_sgd: 8433, lifetime_sgd: 8444 },
    bike: {
      ...active.snapshot.bike, name: 'Black Mamba', plate_masked: 'FBX••••K',
      road_tax_expiry: '2044-05-17', insurance_expiry: '2045-08-23',
    },
  })
  assert.ok(html.includes('Engine flush'))
  for (const hidden of ['$', '7341', '7352', '7363', '8411', '8422', '8433', '8444', '7,3', '8,4',
    'Black Mamba', 'FBX', '2044', '2045']) {
    assert.ok(!html.includes(hidden), `shows: ${hidden}`)
  }
})

test('names the bike Bike when make and model are both empty', async () => {
  for (const empty of [null, '', ' ']) {
    const html = await showing({ bike: { ...active.snapshot.bike, make: empty, model: empty } })
    assert.ok(html.includes('<h2>Bike</h2>'), JSON.stringify(empty))
  }
})

test('leaves out a year the record does not have', async () => {
  const html = await showing({ bike: { ...active.snapshot.bike, year: null } })
  assert.ok(!html.includes('class="year"'))
  assert.ok(!html.includes('null'))
})

test('says so when the book has no services', async () => {
  const html = await showing({ services: [], counts: { services: 0, fuel: 0 } })
  assert.ok(html.includes('No services recorded'))
  assert.ok(!html.includes('<table'))
})

test('leaves out what a service does not have', async () => {
  const html = await showing({ services: [{ date: null, type: null, label: 'wash', odometer_km: null, workshop: '', has_receipt: false }] })
  assert.ok(html.includes('Wash'))
  for (const wrong of ['null', 'Invalid Date', '1970', 'Receipt attached']) assert.ok(!html.includes(wrong), wrong)
})

test('dates the record in Singapore time', async () => {
  const html = await (await visit('/r/AbC123xYz0', database(active).fetchFn)).text()
  assert.ok(html.includes('24 Jul 2026'))
})

test('claims only what the record can prove', async () => {
  const html = await (await visit('/r/AbC123xYz0', database(active).fetchFn)).text()
  assert.ok(html.includes('Real MyRideSG record, unchanged since 24 Jul 2026'))
  assert.ok(html.includes('Entered by the owner. Not stamped or checked by a workshop.'))
})

test('leaves out a missing odometer rather than printing a bare unit', async () => {
  const html = await showing({ bike: { ...active.snapshot.bike, odometer_km: null }, services: [] })
  assert.ok(!html.includes(' km'))
})

test('escapes rider-entered text so it cannot become markup', async () => {
  const bike = { ...active.snapshot.bike, make: '<script>alert(1)</script>', model: 'A&B' }
  const html = await (await visit('/r/AbC123xYz0', database({ ...active, snapshot: { ...active.snapshot, bike } }).fetchFn)).text()
  assert.ok(!html.includes('<script>'))
  assert.ok(html.includes('&lt;script&gt;'))
  assert.ok(html.includes('A&amp;B'))
})

test('a service with no name at all still leaves the page readable', async () => {
  const [service] = active.snapshot.services
  const html = await showing({ services: [{ ...service, label: null, items: [] }] })
  assert.ok(html.includes('<b>Service</b>'))
})

test('escapes workshop names and job labels', async () => {
  const [service] = active.snapshot.services
  const attack = '<img src=x onerror=alert(1)>'
  const html = await showing({
    services: [
      { ...service, workshop: attack, items: [{ label: `Item ${attack}` }] },
      { ...service, workshop: '', items: [], label: `label ${attack}` },
      { ...service, workshop: '', items: [], label: attack },
    ],
  })
  assert.ok(!html.includes('<img'))
  assert.equal(html.split('&lt;img src=x onerror=alert(1)&gt;').length - 1, 4)
})

test('tells the buyer when the owner switched the book off', async () => {
  const res = await visit('/r/AbC123xYz0', database({ status: 'revoked', revoked_at: '2026-08-01T02:00:00Z' }).fetchFn)
  const html = await res.text()
  assert.equal(res.status, 200)
  assert.ok(html.includes('The owner switched off this service book on 1 Aug 2026.'))
  assert.ok(html.includes('ask the seller for a new link'))
  assert.ok(!html.includes('Real MyRideSG record'))
})

test('answers an unknown code with not found and sends the buyer to the seller', async () => {
  const res = await visit('/r/AbC123xYz0', database(null).fetchFn)
  const html = await res.text()
  assert.equal(res.status, 404)
  assert.ok(html.includes('No service book found for this code.'))
  assert.ok(html.includes('ask the seller'))
})

test('never reaches the database for something that cannot be a code', async () => {
  for (const path of ['/r/', '/r/abc-def', '/r/abc/def', '/r/%3Cscript%3E', `/r/${'a'.repeat(65)}`]) {
    const db = database(active)
    const res = await visit(path, db.fetchFn)
    assert.equal(res.status, 404, path)
    assert.equal(db.calls.length, 0, path)
  }
})

test('a database failure asks the buyer to retry and does not read as fake', async () => {
  const res = await visit('/r/AbC123xYz0', database({ message: 'down' }, 500).fetchFn)
  const html = await res.text()
  assert.equal(res.status, 503)
  assert.ok(html.includes('check this service book right now'))
  assert.ok(html.includes('try again later'))
  assert.ok(html.includes('does not mean the document is fake'))
  assert.ok(!html.includes('No service book found'))
})

test('a network failure also asks the buyer to retry', async () => {
  const offline = (async () => { throw new Error('offline') }) as typeof fetch
  const res = await visit('/r/AbC123xYz0', offline)
  assert.equal(res.status, 503)
})

test('an unexpected database answer is treated as a failure', async () => {
  const res = await visit('/r/AbC123xYz0', database({ status: 'surprise' }).fetchFn)
  assert.equal(res.status, 503)
})

test('every answer stays out of search results and caches', async () => {
  for (const body of [active, null, { status: 'revoked', revoked_at: '2026-08-01T02:00:00Z' }]) {
    const res = await visit('/r/AbC123xYz0', database(body).fetchFn)
    const html = await res.text()
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow')
    assert.equal(res.headers.get('cache-control'), 'no-store')
    assert.ok(html.includes('<meta name="robots" content="noindex, nofollow">'))
  }
})

test('the code in the address is not leaked to other sites', async () => {
  const res = await visit('/r/AbC123xYz0', database(active).fetchFn)
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer')
  assert.equal(res.headers.get('content-security-policy'),
    "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
  assert.ok(!(await res.text()).includes('<script'))
})

test('answers HEAD without a body and refuses other methods', async () => {
  const head = await visit('/r/AbC123xYz0', database(active).fetchFn, 'HEAD')
  assert.equal(head.status, 200)
  assert.equal(await head.text(), '')
  const db = database(active)
  const post = await visit('/r/AbC123xYz0', db.fetchFn, 'POST')
  assert.equal(post.status, 405)
  assert.equal(post.headers.get('allow'), 'GET, HEAD')
  assert.equal(db.calls.length, 0)
})
