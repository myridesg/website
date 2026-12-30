import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const footer = () => readFileSync('src/components/ui/SiteFooter.astro', 'utf8')
const page = () => readFileSync('src/pages/about.astro', 'utf8')

test('about route: a static page in ProseLayout with AboutPage and breadcrumbs', () => {
  assert.ok(existsSync('src/pages/about.astro'))
  const src = page()
  assert.match(src, /import ProseLayout from '@\/layouts\/ProseLayout\.astro'/)
  assert.match(src, /type: 'AboutPage'/)
  assert.match(src, /path: '\/about\/'/)
  assert.match(src, /breadcrumbEntity\(Astro\.site!, '\/about\/'/)
  assert.doesNotMatch(src, /getStaticPaths|prerender\s*=\s*false/)
})

test('about route: partner section is gated, with preview links and no images or tracking', () => {
  const card = readFileSync('src/components/ui/PartnerCard.astro', 'utf8')
  const src = page() + card
  assert.match(src, /partnersFor\(Astro\.site\)/)
  assert.doesNotMatch(src, /<img|<Image|utm_|posthog|data-analytics|carousel|autoplay/i)
  assert.match(card, /<a\b[^>]*href=/)
  assert.doesNotMatch(card, /target\s*=\s*["']_blank["']|<script/i)
})

test('footer: About sits right beside Support, nowhere else', () => {
  assert.match(
    footer(),
    /\{ label: 'Support', href: '\/support\/' \},\s*\{ label: 'About', href: '\/about\/' \}/,
  )
  assert.equal((footer().match(/\/about\//g) ?? []).length, 1)
  assert.doesNotMatch(readFileSync('src/consts.ts', 'utf8'), /\/about\//)
  assert.doesNotMatch(readFileSync('src/pages/index.astro', 'utf8'), /\/about\//)
})

/** Builds the site for one origin into its own folder and returns the About HTML. */
function buildAbout(siteUrl, label) {
  const outDir = mkdtempSync(join(tmpdir(), `${label}-`))
  try {
    const r = spawnSync('node_modules/.bin/astro', ['build', '--outDir', outDir], {
      env: { ...process.env, SITE_URL: siteUrl, ASTRO_TELEMETRY_DISABLED: '1' },
      encoding: 'utf8',
    })
    assert.equal(r.status, 0, r.stdout + r.stderr)
    return readFileSync(join(outDir, 'about', 'index.html'), 'utf8')
  } finally {
    rmSync(outDir, { recursive: true, force: true })
  }
}

test('built page: production omits the partners section and drafts', () => {
  const html = buildAbout('https://myridesg.com', 'dist-about-prod')
  assert.match(html, /Your bike, sorted\./)
  assert.match(html, /"AboutPage"/)
  assert.doesNotMatch(html, /SixthDip|Dirtwheel|Our partners/)
  assert.match(html, /href="mailto:hello@myridesg\.com"/)
  assert.match(html, /href="\/support\/"/)
})

test('built page: the 127.0.0.1:8080 preview shows both partners with preview-only business and Maps links', () => {
  const html = buildAbout('http://127.0.0.1:8080', 'dist-about-preview')
  const section = html.split('Our partners')[1].split('</section>')[0]
  assert.match(section, /[Pp]review only/)
  assert.doesNotMatch(section, /<img|utm_|posthog|data-analytics|target=["']_blank["']/i)

  const links = [...section.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map(([, attrs, inner]) => {
    const hrefMatch = attrs.match(/\bhref="([^"]*)"/i)
    assert.ok(hrefMatch, `Expected href on anchor: ${attrs}`)
    assert.doesNotMatch(inner, /<a\b/i, 'Partner links must not be nested')
    const href = hrefMatch[1].replace(/&amp;|&#38;|&#x26;/gi, '&')
    const text = inner
      .replace(/<svg[\s\S]*?<\/svg>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;|&#38;|&#x26;/gi, '&')
      .replace(/\s+/g, ' ')
      .trim()
    return { text, href }
  })

  assert.deepEqual(links, [
    {
      text: 'SixthDip',
      href: 'https://www.sixthdip.com/',
    },
    {
      text: '21 Toh Guan Rd E, #06-11 Toh Guan Centre, Singapore 608609',
      href: 'https://www.google.com/maps/search/?api=1&query=SixthDip+21+Toh+Guan+Road+East+Singapore+608609',
    },
    {
      text: 'Dirtwheel',
      href: 'https://www.google.com/maps/search/?api=1&query=Dirt+Wheel+Tampines+Singapore',
    },
    {
      text: '9004 Tampines Street 93, #01-100, Singapore 528838',
      href: 'https://www.google.com/maps/search/?api=1&query=Dirt+Wheel+Tampines+9004+Tampines+Street+93+Singapore+528838',
    },
  ])
})
