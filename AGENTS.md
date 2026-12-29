# Prabin Panta — portfolio and poem site (`prabinpanta.com.np`)

Build a personal portfolio and poem site for Prabin Panta. This file is the
requirements record. Follow it before making design or code choices.

## Status

- Direction chosen by Prabin from a supplied proposal: **Parallel Paths**
  (revised — see Design direction below).
- Stage 1 only, do not build the whole site at once:
  - Build the homepage and one real-looking poem reading page first.
  - Judge those two screens together before building poem archive extras,
    project pages, systems page, and about page.
- Sample/test poem and project content is temporary placeholder only, to be
  replaced or deleted through Pages CMS. Never invent personal information
  as if it were real.
- Stage 1 built and Playwright-tested (mobile 390px, tablet, desktop):
  homepage, poems index, poem reading page. Awaiting Prabin's judgement of
  those screens before stage 2 (project pages, full systems/about pages).
- Still needed from Prabin: real poem text to replace samples, and the
  three personal answers under Design (place/object/memory, mood words,
  a liked site and why) — do not invent these.
- Stage 2 (requested after stage 1):
  - One theme for the whole site. Dark is the default everywhere, including
    poem pages; a toggle switches the whole site to light. No page may
    suddenly invert its background or jump type scale.
  - Public details supplied by Prabin: email
    `receive@head.prabinpanta.com.np`, Patreon
    `https://www.patreon.com/NefasDei`, Instagram `prabinpanta0` and
    `nefas_dei`, Facebook `prabinpanta0` and `nefas_dei`, Threads
    `nefas_dei` only, GitHub profile `prabinpanta0`, GitHub org `Nefas-Dei`.
    Resume may be viewed for work/education/project facts only; the
    privacy rule below still bans publishing birth date, home address,
    phone number, or the CV file.
  - A scribble/doodle beside each poem in the poem index, drawn per poem;
    the index grows a branch/dot for each published version.
  - Software is separated: one small "I also build things" link from the
    homepage to a dedicated work page. Poems and projects do not compete
    on the homepage.
  - Open-source poems: each poem/version page has "Make it yours" — the
    reader edits a copy in the browser, enters a name, agrees to CC BY-SA
    4.0 with credit to earlier authors, and sends it by email (mailto,
    no accounts, no database). Prabin approves good versions by adding
    them in Pages CMS as `versions` entries, choosing the parent poem or
    parent version slug. Versions render as a branching tree with changes
    from the parent highlighted; originals are never modified. Homepage
    centres on the newest poem and its tree. First build uses one poem
    with 3 fake versions, clearly labelled as samples.
- Stage 2 built and Playwright-tested: site-wide dark-default theme with
  toggle, homepage newest poem + tree, scribbles in the poems index,
  "Make it yours" email fork editor (originals verified untouched),
  version pages with parent-diff highlighting, separate Work page with
  real projects, About page (experience/education/socials from the CV
  and supplied handles). Phone screenshots are `stage2-*.png` in the
  project root (gitignored). Awaiting Prabin's judgement; sample poem,
  sample versions, and sample bio text still to be replaced for launch.
- Stage 3 revisions per Prabin: Work page curated to the best GitHub
  repos (not only the CV shortlist), no em dashes in site copy, scribbled
  dividers instead of straight section rules, GitHub-style nested tree
  with scribbled guides, four seeded doodle styles (one unique mark per
  poem), hover/focus CC BY-SA 4.0 explainer, Lucide icons, minimal
  breadcrumb, smaller theme switch, reader edits the poem in place with
  a pigeon send button posting drafts directly to `main` via
  a Cloudflare Pages Function (email/copy only as fallback), a hidden
  `/studio` owner page, and a Credits page for artwork licences plus
  poem contributors with generated avatars. Awaiting judgement.
- Stage 5 refinements: chart/tree/divider lines are smooth splines with
  a fresh random seed on every load (no ruler-straight snappy segments),
  homepage balanced across About/Words/Work, tree nodes show parent
  credit with junction dots, the editor is uncaged (auto-growing text
  identical to reading view) with Signature plus optional email/website
  and a "See what changed" diff preview, Home nav item added, and each
  contributor gets `/contributors/<slug>/` listing every version grouped
  by poem with dates. `/studio` gained a full content index, quick-add
  file generators, and one-click backup. Awaiting judgement.
- Stage 6 refinements: fork warnings render in red (green on success),
  `/studio` is password locked on Cloudflare via `STUDIO_PASSWORD`
  middleware (fail-closed when unset), artwork fields live on poems and
  projects (no separate artworks collection) with Credits gathering
  artwork in use plus contributor pages, Quick Add removed because
  Pages CMS is the add/edit/delete dashboard (studio keeps content
  index with edit/file links, submission queue, and backup), and the
  studio layout was reorganised into spaced dashboard, index, backup,
  and protection sections. Awaiting judgement.
- Pages CMS MCP added to the global OpenCode config (remote,
  `oauth: false`, `protocol: "legacy"`, bearer token header; a
  duplicate local entry created by `opencode mcp add` was removed).
  The repo is connected in Pages CMS (id verified via MCP search).
  Root cause of CMS entries being invisible: collections defaulted
  to Markdown. Fixed in `.pages.yml` with `format: yaml` and `.yml`
  filename templates on every collection, plus contact fields on
  versions and `settings.content.merge: true`; verified via MCP
  `model_read`/`entries_list` that poems and projects now parse.
  Custom domain `prabinpanta.com.np` is attached to the Pages project
  (status active) with an apex CNAME to `prabinpanta.pages.dev`.
- Stage 7 refinements: spacing tightened on all pages, homepage About
  no longer repeats the hero intro or duplicates the footer Credits
  link, `/studio` index collapsed into Needs attention (drafts) plus
  per-type counts with expandable lists so it scales, contributor and
  profile avatars use playful-avatars (MIT, seeded by name) with an
  initials fallback, and a `wrangler.toml` plus README deploy guide
  (GitHub repo, Cloudflare Pages via Git or Wrangler, the three
  secrets, domain, Pages CMS connection) were added. Owner still
  needs to create the repo and set secrets before going live.
- Poem and version dates are optional everywhere (schema, Pages CMS,
  sorting with undated last, RSS, and all displays). The owner deleted
  all sample poems and versions through Pages CMS; the deployed site
  is a direct Wrangler upload, so CMS commits alone do not redeploy
  it. After pulling CMS deletions, redeploy with
  `wrangler pages deploy dist` to make the live site match. CMS date
  fields now default to empty (`default: ""`) and the filename field
  was removed from create forms (auto templates only), verified via
  Pages CMS MCP by creating and deleting an untitled, undated test
  poem that stored no date or title. Newest-first poem ordering uses
  the explicit date when present, otherwise the CMS creation date in
  the file name, with reverse slug as tie-break (undated additions
  still surface as newest on the homepage).
- Social/SEO (2026 research): one 1200×630 preview image derived from
  the owner's hero crop on the site dark background, served as
  `og:image` and `twitter:image` (`summary_large_image`) on every page;
  clamped meta descriptions, index/follow robots meta (studio stays
  noindex), `robots.txt` with sitemap and `/studio` disallowed, and
  JSON-LD WebSite plus Person graph with `sameAs` social links.
  IndexNow is set up: the public key file lives at the site root and
  a GitHub Action submits the live sitemap URLs on every push to main.
- Stage 8 layout/intent pass per Prabin: homepage is one narrow
  column (Words preview, then Work, then a single About line; the
  hero carries the identity and the newest poem shows a short
  preview, not the whole poem or its tree); poem pages have exactly
  one contextual prev/next nav (inside the collection, or
  older/newer for standalone poems) plus one breadcrumb, and no
  whole-collection download block; poems in a collection live at
  `/collections/<collection>/<short-slug>/` with the old
  `/poems/<id>/` addresses redirecting there (generated in
  `astro.config.mjs` from each poem's `collection` field); each poem
  now carries its single collection in Pages CMS (the collection
  form no longer picks poems, so a poem can never be in two
  collections), and collection PDF/EPUB downloads are generated at
  build time (`src/lib/book.ts`) at `/downloads/<slug>.pdf|epub`
  with no CMS uploads; the footer no longer injects collection links
  on utility pages and Support/Refunds/guide copy no longer names a
  single collection; the poems index uses plain rows instead of
  cards (with a title filter once the list grows); About is a
  portfolio page headed Prabin Panta / Nefas Dei with poem and
  software identity cards. No pagination anywhere by design (see
  README). Awaiting judgement.
- Stage 9 correction per Prabin (supersedes the stage 8 homepage
  shape): research-based system first (NN/g grouping: wide space
  between groups, tight within; containers sparingly; one type
  scale). Homepage hero is two columns again (identity beside a
  denser route map with branch paths and endpoint markers); below
  it, Words and Work are two separate colour-ruled lanes, each with
  one featured item and its own short list (Recent poems / More
  projects), so poems and projects never blend into one list while
  scanning; no About block or line on the homepage. One type scale
  in `global.css` tokens (`--fs-h1/h2/h3`, shared `.lede`) replaces
  per-page clamp sizes everywhere, and filled `--surface` panels
  were removed from content cards (About identity, Credits, Studio);
  `--surface` remains only on controls and hover states.
- Stage 10 reader/preview pass per Prabin: poem and version readers
  use the shared page pattern and type scale (76rem container,
  left-aligned shared measure, `--fs-h1` titles, `--fs-poem` body)
  instead of a centred private column; every poem, collection, and
  version gets an auto-generated 1200x630 social preview PNG at
  build time (`src/lib/social.ts`, sharp declared as a dev
  dependency) served at `<page>/og.png` and wired as
  `og:image`/`twitter:image` with per-page alt text, while other
  pages keep the site preview; poem and version pages also get a
  dynamic favicon drawn from that poem's own scribble (branch dots
  = version count), and the site favicon now adapts to light/dark
  via `prefers-color-scheme`. Awaiting judgement.
- Stage 11 polish per Prabin: hero route lines are wobblier
  (15 spline points, larger sway) with varied scattered shapes
  (triangles, crosses, squares, arcs, asterisks) added to the map
  field, and the map no longer redraws to a new random seed after
  mount (the visible jump/zoom feeling on page switches, together
  with `scrollbar-gutter: stable` and removing the body colour
  transition); About copy no longer names any single collection or
  project, and the page is a two-column portfolio (sticky summary
  with facts and links beside a scannable experience/education
  record); poem scribble doodles are replaced by the shared Lucide
  set (feather for poems everywhere including the favicon, book-open
  for collections, fork icon with count chip on versioned poems);
  all stage screenshots were deleted from the repo root; new reader
  ideas added and browser-tested: arrow-key previous/next poem
  navigation and a Copy link share button (with Copied feedback).
  Awaiting judgement.
- Stage 12 per Prabin: hero art is his ink-blob poet / tin-can
  computer SVG (integrated into RouteMap with route-hover dimming,
  reduced-motion safe, colours aligned to tokens; the `{ }` label
  is escaped for Svelte); the page-switch pop was measured as
  layout shift at ~40ms (webfont swap moving text/sections,
  Poems CLS 0.033) and fixed with font preloads plus the stable
  scrollbar gutter — re-measured at zero shifts on Home and Poems;
  playful-avatars is now the entity icon system (sunset for poems,
  marble for collections, pixel for versions, beam for projects,
  bauhaus for people) replacing feather/book lucide marks, with a
  seeded sunset favicon per poem; poems gain an Export image
  portrait poster (preview dialog first, then PNG download,
  generated at build time like the social previews); version diffs
  are a git-style viewer (---/+++ header, +n/−n stats, dual line
  numbers, green/red rows) with green highlights in the reading
  view. Stage screenshots deleted again. Awaiting judgement.
- Stage 13 per Prabin: never kill his running dev server (test
  against it instead); About summary column narrowed (4fr) and
  shortened (Elsewhere moved to the end of the main column) so the
  sticky summary fits the viewport and stays put while column two
  scrolls (measured 365x406px, sticks at top offset on scroll);
  poster exports are doodle-free clean type in three fixed social
  sizes (Post 1080x1350, Story/Reels/TikTok 1080x1920, Square
  1080x1080, body auto-fits) with a format switcher in the preview
  dialog; the preview dialog locks background scroll while open
  (overflow hidden + overscroll containment, restored on close);
  version pages now show the diff inline on the poem itself
  (green added, red struck removed lines in reading order, +n/−n
  chip in the credits) instead of a separate What changed section,
  and gained the same Copy link and Export image actions as poem
  pages. Awaiting judgement.
- Stage 14 per Prabin: social previews redesigned to his
  threads-and-shapes card (seeded wandering threads + scattered
  shapes, accent bar, title plus the poem's first four lines,
  italic footer) inside the existing build-time generator; site
  preview image regenerated in the same style; old scribble line
  art removed from tree guides, editor underline, and Credits
  (doodle entries deleted, imageless artwork thumbs are now
  playful avatars; Scribble component and per-poem doodle generator
  deleted). The wobbly section dividers were restored byte-identical
  after Prabin said he likes them — do not remove them again.
- Stage 15 favicon per Prabin: site favicon is now his ink-blob
  mark (metadata/C2PA block stripped, nothing provenance-related
  remains in the file or generated previews), and poem/version
  favicons are the same blob in a seeded route colour.
- Stage 16 mobile/poster per Prabin: poem and version header rows
  wrap instead of overflowing on phones (avatar, version chip, and
  the two action buttons drop below the date and wrap within
  themselves at 320px). The three build-time poster sizes are gone:
  "Share as image" now draws a canvas poster in the browser
  (`PosterExport.svelte`, one or two columns chosen by the supplied
  layout logic): portrait 1080x1350 (4:5) by default, with a small
  icon-only toggle in the preview dialog to landscape 1440x1080
  (4:3), so no size picker and the dialog only ever takes those two
  shapes. The nine `/poster*.png` build endpoints and the poster
  generator in `social.ts` were deleted; old poster URLs 404.
- Stage 17 reader/homepage pass per Prabin: the poster dialog is a
  fixed size per orientation and never scrolls (the downloaded PNG
  carries the resolution; the poster footer attribution (author
  left, licence and site right) is drawn at a readable 30px with no
  other text or metadata in the PNG, and the poem's collection name
  is drawn under the title). Homepage lane subtexts
  ("Newest poem", "I also build things") and the reader hint beside
  "Make it yours" are removed. Ordering now ranks poems with an
  explicit date above undated ones (undated still order by file-name
  date among themselves), so the dated "Still waiting" (2026-12-25)
  is the homepage's newest poem instead of an undated collection
  poem. Reader features added: stanzas are individual blocks with
  anchors (`#stanza-N`) and a copy-link button, click/Enter/Space on
  a stanza spotlights it and dims the rest, version pages gain a
  Reading / Changes / Side by side switch (compare takes the
  previous text via a new `previousBody` prop), and the poems index
  gains a Random poem dice link over all published poems.
- Stage 18 de-templating per Prabin ("the website looking Claude
  made it"): IBM Plex Sans/Mono webfonts removed entirely (UI text
  uses the system sans/mono stacks; only Literata remains loaded,
  for poems and headings), and pill/bordered controls became plain
  underlined text actions (Copy link, Share as image, theme toggle,
  version chip, Reading/Changes tabs) with squarer radii elsewhere.
  Palette deliberately kept: it matches Prabin's own ink-blob
  artwork colours, so changing it means recolouring his art, which
  is his call. The hand-drawn wobbly button borders stay.
- Stage 19 palette rebuild per Prabin (he authorised recolouring
  the art if it follows colour theory): the old cream/terracotta/
  sage/brass palette is replaced everywhere (tokens, RouteMap art,
  poster canvas, OG/thread art, favicons, meta theme-color, and a
  regenerated `public/preview.png`) by a theory-based scheme: cool
  analogous teal-blue-indigo family (Systems 174deg, ink 217deg,
  About 228deg) with split-complementary vermilion Words (11-16deg,
  beside blue's complement) and amber focus (exact complement).
  Same hues in both themes, light values are shades tuned to WCAG
  AA (body 15:1, muted 7.2:1 dark / 5.2:1 light, accents >=4.5:1).
- Stage 20 theme handling per Prabin: first visits follow the
  browser/OS `prefers-color-scheme` (a stored toggle choice still
  wins and is remembered), and the poster canvas now draws in the
  current site theme instead of always dark (light posters use the
  paper shades of the same hues). Poster footer attribution spans
  the fixed page margins and steps its font down until author and
  licence/link fit with a gap, fixing their overlap in portrait;
  dialog actions stay on one row at phone widths. Playful-avatars
  kept as-is per Prabin.
- The Pages project is now Git-connected (source:
  `prabinpanta0/prabinpanta`, production branch `main`, build command
  `npm run build`, output `dist`), so pushes and Pages CMS commits
  auto-deploy. Manual Wrangler deploys are only a fallback. The Git
  source was disconnected and reconnected via the API on 2026-12-24 to
  test whether builds start without a retry. Note: on
  2026-12-24, Git-triggered deployments queued without starting and
  needed an API retry to build; if pushes stop deploying, retry the
  queued deployment or reconnect the Git source in the dashboard.

## Skills to use

- `frontend-design` — deliberate, audience-specific design; avoid generic
  defaults (cream + terracotta, near-black + neon, broadsheet hairlines,
  card grids, all-caps labels, mono-by-default, arrows on every link).
- `web-design-guidelines` — review built files against its rules
  (`references/command.md` in that skill) and fix findings; report any
  remaining issues in terse `file:line` form.
- `vercel-composition-patterns` and `vercel-react-best-practices` — React
  skills. This site is Astro + Svelte, so apply only the underlying
  principles (keep state in the component that owns it, avoid boolean-prop
  sprawl, keep bundles small, avoid unnecessary client JavaScript).
  Do not add React for these skills.

## Design direction: Parallel Paths (revised)

- An editorial personal atlas: three routes on one map — Words (poems),
  Systems (software/projects), About (background). The paths are navigation,
  not decoration; they are visually distinct and occasionally intersect.
- Not a scrapbook, notebook, paper-slip stack, terminal, or generic blog.
  No hero-plus-card-grid, no gradients, no glass panels.
- Palette (Stage 19, replaces the originally proposed palette):
  colour-theory based. Cool analogous family around a blue base
  (teal Systems, ink blue neutrals, indigo About) with Words as the
  split-complementary warm accent (vermilion beside blue's
  complement). Dark: ink `#0F141C`, text `#E7EAF0`, muted `#94A3BC`,
  Words `#FF6B4A`, Systems `#3DBFB2`, About `#93A7EA`, focus amber
  `#FFC94D` (exact complement of the blue base). Light theme uses
  shades of the same hues on reading paper `#F2EFE7`. Every text
  pair passes WCAG AA. Site default is the dark ink surface.
- Type: Literata (poems/headings) only as a webfont; interface and
  metadata use the reader's system sans/mono stacks (Stage 18).
- Revisions to the supplied mock, to avoid generic template tells:
  - No all-caps eyebrow labels, no `01/02/03` route numbering (routes are
    not a sequence), no middle-dot meta strings, no arrows appended to links.
  - Navigation must work without the diagram; the SVG map is sided by real
    text links and is decorative for assistive tech.
- Animation: official Motion package with Svelte 5, only for the route
  diagram draw-in and route highlight. No custom animation engine, no
  Three.js/WebGL. Honour `prefers-reduced-motion`; never animate poem text.
- Mobile: the map becomes a compact vertical route list. Poems need no
  swiping or tapping through stanzas.

## Design

- It should feel like Prabin, not a template.
- Avoid hero-plus-cards layouts, purple gradients, and buzzwords.
- Personal grounding (to be answered by Prabin, used in the chosen design, not invented):
  - A place, object, or memory he loves:
  - Three words for his mood:
  - A site he likes, and why:
- Poems must be comfortable to read on a phone: readable line length, type size,
  line height, and margins on small screens.

## Tech

- Astro, with Svelte only where interaction is needed.
- Host on Cloudflare Pages from GitHub.
- All content lives in files editable through Pages CMS (`.pages.yml`):
  poems, bio, projects, experience, links.
- Poem fields: `title` (optional), `body`, `date`, `draft`.
  - Keep line breaks and spacing exactly as written.
  - Handle untitled poems gracefully.
- Poems are CC BY-SA 4.0, shown with a link on every poem page.
- Never change Prabin's words.
- Include: Patreon link, sitemap, RSS, page titles, and social previews
  (Open Graph / Twitter cards).

## Privacy

- Use his CV for work and education only.
- Never publish or commit: birth date, home address, phone number, or the CV file itself.
- Check files before publishing for any of the above.

## Finish (only after a design is chosen and built)

- Test on mobile and desktop with Playwright.
- Write a short README in plain words:
  - How to add a poem
  - How to update his info
  - How to connect the domain (`prabinpanta.com.np`) on Cloudflare Pages
