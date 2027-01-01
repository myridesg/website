/**
 * Editable copy and partner roster for /about/. Kept outside the vendored
 * content layer (src/content/). Edit words here, not in the page.
 */

/** The one origin where the partner section is shown, for review only. */
export const PREVIEW_ORIGIN = 'http://127.0.0.1:8080'

export interface Partner {
  /** Stable id: never change it once a partner is listed. */
  readonly id: string
  readonly name: string
  /** `preview` shows on the preview origin only; `draft` never shows. */
  readonly status: 'preview' | 'draft'
}

export interface PartnerEditorial {
  readonly href: string
  readonly address: string
  readonly mapsHref: string
  readonly body: string
}

export const ABOUT_COPY = {
  title: 'About',
  headline: 'Your bike, sorted.',
  description:
    'Built by riders in Singapore for motorcycle service records, running costs, Causeway cameras and nearby workshops. Why we started and how to reach us.',
  introHeading: 'By riders, for riders',
  intro:
    'We’re a small team of riders in Singapore. What started as a way to help Singapore riders keep track of their bike’s upkeep has grown into an app for everyday rides, too.',
  introDetail:
    'When your mechanic asks when you last changed your brake pads, you should be able to pull up the answer. And when you sell your bike, you should be able to show the next rider how you looked after it.',
  why: {
    heading: 'Why we started',
    origin:
      'When one of us first started riding, they’d leave the workshop knowing exactly how much they’d paid, but not always what they’d paid for.',
    habit:
      'That changed with a simple habit: writing down what the workshop did at each service. Looking back at those entries made it easier to understand the bike and know what to ask next time.',
    body: 'MyRideSG began with maintenance records to make bike ownership easier. Our founder built the first version on an iPhone. A direct message brought another rider on board to work on the app, and a third rider joined us later.',
  },
  beyond: {
    heading: 'Beyond the workshop',
    lead: 'At first, you’d open MyRideSG after a service. Now there’s a reason to open it before you even put your helmet on.',
    ridesLead: 'Heading to JB? Check the ',
    camsLabel: 'Causeway cameras',
    camsHref: '/rider-tools/#causeway-cams',
    ridesMid:
      ' at Woodlands and the Second Link cameras at Tuas before you set off. Staying in Singapore? Use the map to ',
    workshopsLabel: 'find a workshop nearby',
    workshopsHref: '/motorcycle-workshop-directory/',
    ridesTail: ' or save a place you ride to often.',
    recordsLead: 'Your ',
    recordsLabel: 'service records',
    recordsHref: '/motorcycle-maintenance-app/',
    recordsTail: ' still sit alongside your running costs, road tax and COE dates.',
  },
  cta: {
    lead: 'Start with your last service, or check the Causeway cameras and nearby workshops before your next ride.',
    label: 'Get MyRideSG',
    href: '/#download',
  },
  feedback: {
    heading: 'What should we build next?',
    body: 'When you tell us what’s frustrating about the app, you’re talking to the riders who build it. We use that feedback to fix what gets in your way and decide what to build next.',
    linkLead:
      'Is there a step you always skip when logging a service? Something you still keep in your phone’s notes? Tell us in ',
    linkLabel: 'our Telegram group, @myridesgapp',
    linkHref: 'https://t.me/myridesgapp',
    linkTail: '.',
  },
  partners: {
    heading: 'Our partners',
    note: 'Preview only · Draft workshop profiles',
    thanks: 'Thank you to the workshops who have supported MyRideSG.',
  },
  contact: {
    heading: 'Contact',
    workshop:
      'Run a workshop? We’d love to hear what you wish riders knew before they brought their bikes in.',
    emailLead: 'Email ',
    email: 'hello@myridesg.com',
    supportLead: ', or visit ',
    supportHref: '/support/',
    supportLabel: 'Support',
    supportTail: '.',
  },
} as const

/** The roster, in display order. Names only: no logos, links or tracking. */
export const PARTNERS: readonly Partner[] = [
  { id: 'sixthdip', name: 'SixthDip', status: 'preview' },
  { id: 'dirtwheel', name: 'Dirtwheel', status: 'preview' },
]

/** Preview-only draft editorial details keyed by partner id, including verified preview links. */
export const PARTNER_EDITORIAL: Readonly<Partial<Record<string, PartnerEditorial>>> = {
  sixthdip: {
    href: 'https://www.sixthdip.com/',
    address: '21 Toh Guan Rd E, #06-11 Toh Guan Centre, Singapore 608609',
    mapsHref:
      'https://www.google.com/maps/search/?api=1&query=SixthDip+21+Toh+Guan+Road+East+Singapore+608609',
    body: 'After a week of wet rides, SixthDip can give your bike a foam wash, clean the rims and lubricate the chain.',
  },
  dirtwheel: {
    href: 'https://www.google.com/maps/search/?api=1&query=Dirt+Wheel+Tampines+Singapore',
    address: '9004 Tampines Street 93, #01-100, Singapore 528838',
    mapsHref:
      'https://www.google.com/maps/search/?api=1&query=Dirt+Wheel+Tampines+9004+Tampines+Street+93+Singapore+528838',
    body: 'Ride a KTM? Dirtwheel handles routine servicing and valve checks, and you can ask the team about spare parts for your model.',
  },
}

/** Editorial details for a partner id, or undefined to fall back to name-only. */
export function partnerEditorialFor(id: string): PartnerEditorial | undefined {
  return Object.hasOwn(PARTNER_EDITORIAL, id) ? PARTNER_EDITORIAL[id] : undefined
}

/** True only for the preview origin, http://127.0.0.1:8080. */
export function isPreviewSite(site: URL | undefined): boolean {
  return site?.origin === PREVIEW_ORIGIN
}

/** The partners to show for this site origin: none outside preview, never drafts. */
export function partnersFor(
  site: URL | undefined,
  roster: readonly Partner[] = PARTNERS,
): Partner[] {
  if (!isPreviewSite(site)) return []
  return roster.filter((p) => p.status === 'preview')
}
