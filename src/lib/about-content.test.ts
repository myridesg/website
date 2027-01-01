import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ABOUT_COPY, PARTNERS, PREVIEW_ORIGIN, isPreviewSite, partnersFor } from './about-content.ts'

test('about copy: states what MyRideSG does and why it started', () => {
  assert.equal(ABOUT_COPY.title, 'About')
  assert.equal(ABOUT_COPY.headline, 'Your bike, sorted.')
  assert.match(ABOUT_COPY.intro, /Singapore riders keep track of their bike’s upkeep/)
  assert.match(ABOUT_COPY.why.body, /began with maintenance records to make bike ownership easier/)
  assert.equal(ABOUT_COPY.contact.email, 'hello@myridesg.com')
  assert.equal(ABOUT_COPY.contact.supportHref, '/support/')
})

test('partners: stable ids and names, no links, logos or tracking fields', () => {
  assert.deepEqual(
    PARTNERS.map((p) => [p.id, p.name]),
    [
      ['sixthdip', 'SixthDip'],
      ['dirtwheel', 'Dirtwheel'],
    ],
  )
  for (const p of PARTNERS) {
    assert.deepEqual(Object.keys(p).sort(), ['id', 'name', 'status'])
  }
})

test('preview: only the 127.0.0.1:8080 origin counts as preview', () => {
  assert.equal(PREVIEW_ORIGIN, 'http://127.0.0.1:8080')
  assert.equal(isPreviewSite(new URL('http://127.0.0.1:8080')), true)
  assert.equal(isPreviewSite(new URL('http://127.0.0.1:8080/about/')), true)
  assert.equal(isPreviewSite(new URL('https://myridesg.com')), false)
  assert.equal(isPreviewSite(new URL('http://127.0.0.1:4321')), false)
  assert.equal(isPreviewSite(undefined), false)
})

test('partners: production shows none, preview shows both in order, drafts never', () => {
  assert.deepEqual(partnersFor(new URL('https://myridesg.com')), [])
  assert.deepEqual(partnersFor(undefined), [])
  assert.deepEqual(
    partnersFor(new URL('http://127.0.0.1:8080')).map((p) => p.id),
    ['sixthdip', 'dirtwheel'],
  )
  const roster = [
    { id: 'a', name: 'A', status: 'preview' },
    { id: 'b', name: 'B', status: 'draft' },
  ] as const
  assert.deepEqual(partnersFor(new URL('http://127.0.0.1:8080'), roster).map((p) => p.id), ['a'])
})
