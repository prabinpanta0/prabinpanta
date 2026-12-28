# Prabin Panta: poems and software

Personal site for `prabinpanta.com.np`. Astro and Svelte, published with
Cloudflare Pages from GitHub. You control everything through dashboards:
Pages CMS for content, GitHub pull requests for reader poem versions, and
the hidden owner page at `/studio`. You never edit code or content files
by hand.

The site has one theme everywhere: **dark by default**, with a toggle in
the header to switch the whole site to light. Poem pages use the same
background and type as the rest of the site.

The sample poems are test content. One sample poem has three sample
reader versions (labelled "Sample" on the site) so you can see the
branching tree. Replace the samples with real text in Pages CMS, or
delete them.

## First time: connect the dashboard

1. Push this folder to a GitHub repository.
2. Go to [app.pagescms.org](https://app.pagescms.org/), sign in with
   GitHub, and connect that repository. Pages CMS then shows forms for
   poems, versions, projects, experience, education, and site settings.
   This is your dashboard. Bookmark `/studio` on the live site as well:
   it is not linked from any page.

## Add a poem

In Pages CMS, go to **Poems** and choose **New**:

- **Title**: leave empty if the poem has no title. Untitled poems show
  their date. No fake title is invented.
- **Body**: paste the poem exactly as written. This is a plain text box
  on purpose, so line breaks, blank lines, and spacing stay as they are.
- **Date**: optional, and the box starts empty. Leave it empty when
  you do not know the date: the site then shows no date anywhere.
  Lists sort by poem date when set, otherwise by the date the poem
  was added here. File names are generated for you; you never need
  to think about them.
- **Collection**: optional. Pick the one collection this poem belongs
  to, or leave it empty for a standalone poem. A poem can only be in
  one collection, so it can never appear in two books at once. Inside
  a collection, poems read in file order (the numbered prefixes in
  their file names), and the poem gets a short address like
  `/collections/graveyard-of-words/my-monster/`. Standalone poems
  keep `/poems/<file-name>/`.
- **Draft**: on hides the poem. Off publishes it.

Save. Pages CMS commits to GitHub, Cloudflare rebuilds, and the poem
appears with its CC BY-SA 4.0 licence link. Hover or focus the licence
on any poem page to read what it allows.

## Collections and book downloads

A collection is a book or series: title, description, introduction,
and an optional poems-per-chapter number. Poems join it from their own
form (the **Collection** field above), so the collection form never
maintains a separate poem list that could disagree with the poems.

The PDF and EPUB downloads on a collection page are generated
automatically at build time from the current poems. There is nothing
to upload or paste into the CMS for them, and they can never drift
from the poems on the site. They live at
`/downloads/<collection>.pdf` and `/downloads/<collection>.epub`.

Lists are not paginated: the poems index, collection contents, and
Work page each show everything on one page, which keeps reading and
finding a poem simple at this scale. If a list ever grows past a few
hundred entries, revisit this then.

## Make it yours (for readers)

On every poem and version page, the **Make it yours** button turns the
poem text itself into an editable copy, right where it is read. The
reader crosses out lines, changes words, or adds a stanza, can preview
exactly what changed against the original with **See what changed**,
signs it with a signature name (email and website or socials are
optional, for your review only), ticks the CC BY-SA 4.0 agreement, and
presses the pigeon **Send my version** button. That sends the version
straight to the site as a draft for review. Copy text and Email instead
are fallbacks if sending is unavailable, and Back to reading discards
the copy. There are no accounts, and the original poem never changes.

## Approve a reader version

Submissions arrive directly in this repository as draft version files
on `main`. They never render on the site while draft. Your `/studio`
page lists them under Needs attention.

1. In Pages CMS under **Poem versions** (or Studio → Needs attention),
   open the new draft and check the text and its parent links.
2. To publish, turn **Draft** off. It joins the tree on the poem page
   and the homepage, with changes from its parent highlighted and
   credit to every earlier author. The poem's scribble in the index
   grows a branch and a dot. To reject it, delete the entry.

If a reader used the copy or email option instead, add their text the
same way by hand in **Poem versions**: author, body exactly as sent,
date, parent poem slug (file name without `.yml`), and parent version
slug only when they forked a version. The sample
`sample-evening-fork-b` was forked from `sample-evening-fork-a`, so it
carries both slugs. Try the samples, then delete them.

### One-time setup for direct sending

The Send button needs two Cloudflare secret environment variables
(Pages project → Settings → Environment variables). Values live only
there, never in this repository:

- `GITHUB_TOKEN`: a fine-grained GitHub token for this repository with
  Contents read and write. Read-only tokens will make Send fail with a
  403 from GitHub, which the endpoint reports as a write failure.
- `GITHUB_REPO`: `owner/repo` for this site's repository.
- `STUDIO_PASSWORD`: a password only you know. It locks `/studio` on
  the live site (sign in with username `studio`). Until it is set, the
  studio page stays locked rather than accidentally public. Local
  previews are not locked because they never leave your machine.

Also set **Repository URL** under Site settings in Pages CMS so the
studio page can list waiting submissions. Until these are set, the form
falls back to copy and email.

## Update my info

In **Site settings**: name as shown, short introduction, biography,
Patreon URL, email, GitHub links, this repository URL, and your
Instagram, Facebook, and Threads handles and languages.

**Projects** controls the Work page, curated from your GitHub repos.
Mark a project Featured to lift it to the top group. **Experience** and
**Education** control the About page lists in file order.

Artwork lives on the thing it belongs to: each poem and project form has
picture, alt text, artwork title, creator, and licence fields. Pictures
upload to `public/media`. They show on the poem or project page with
credit, and the Credits page gathers them with their creators and
licences. Your card sits at the top of that page, and each artist or
collaborator gets a card from the Creators collection, shown only once
one exists. Reader poem contributors are listed there automatically
with generated avatars and their own pages.

Privacy rule: work and education facts only, taken from your CV. Never
add your birth date, home address, or phone number to any file, and
never commit the CV file itself. It is listed in `.gitignore`.

## Run it on your own machine

```sh
npm install
npm run dev      # local preview while editing
npm run build    # production build into dist/
npm run preview  # serve the finished build
```

## Deploy: GitHub, Cloudflare Pages, Wrangler, domain

You only do this once. After it, Pages CMS saves and GitHub pushes
publish automatically.

### 1. Create the GitHub repository and push

From this folder (the CV PDF in this folder is gitignored and will
not be pushed):

```sh
git init -b main
git add .
git commit -m "Build site"
gh repo create prabinpanta --public --source . --remote origin --push
```

Use any repository name you like instead of `prabinpanta`, then use
`owner/name` everywhere below (for example `prabinpanta0/prabinpanta`).

### 2. Connect Cloudflare Pages to GitHub (recommended)

In Cloudflare (the **Prabin Panta** account if that is where the domain
lives), go to **Workers & Pages → Create → Pages → Connect to Git**,
pick the repository, and use:

- Build command: `npm run build`
- Build output directory: `dist`
- Production branch: `main`

Every push to `main` then deploys automatically, including the
`functions/` endpoints (fork submissions and the studio lock). The
live `prabinpanta` project is already connected this way (source set
in Cloudflare, build command `npm run build`, output `dist`), so
Pages CMS saves and Git pushes publish on their own. Direct Wrangler
deploys in step 3 are only a fallback.

### 3. Or deploy manually with Wrangler

No global install needed. `cf auth` and `wrangler login` are separate
sign-ins, so run the Wrangler one once:

```sh
npx -y wrangler@latest login
npx -y wrangler@latest whoami
npm ci
npm run build
npx -y wrangler@latest pages project create prabinpanta --production-branch main
npx -y wrangler@latest pages deploy dist --project-name prabinpanta --branch main
```

If Wrangler picks the wrong account (you have more than one), set
`CLOUDFLARE_ACCOUNT_ID` to the account id shown by `cf auth whoami`
for the account that owns the domain, in the same shell, then rerun.

### 4. Set the three secrets

In the Cloudflare dashboard: Pages project → Settings →
Environment variables (Production), or with Wrangler:

```sh
npx -y wrangler@latest pages secret put STUDIO_PASSWORD --project-name prabinpanta
npx -y wrangler@latest pages secret put GITHUB_TOKEN --project-name prabinpanta
npx -y wrangler@latest pages secret put GITHUB_REPO --project-name prabinpanta
```

- `STUDIO_PASSWORD`: a password only you know. It locks `/studio`
  (username `studio`). Until it is set, the studio stays locked.
- `GITHUB_TOKEN`: fine-grained GitHub token for the site repository
  with Contents read/write and Pull requests read/write. Create it in
  GitHub Settings → Developer settings → Fine-grained tokens.
- `GITHUB_REPO`: `owner/repository` from step 1.

Redeploy after setting secrets (push any commit, or rerun step 3).

### 5. Connect Pages CMS and the domain

1. At app.pagescms.org, connect the same repository.
2. In Pages CMS → Site settings, set Repository URL to the GitHub
   repository URL so `/studio` can list submissions and file links.
3. In the Pages project: **Custom domains → Set up a custom domain**,
   enter `prabinpanta.com.np`, and follow the DNS prompts. If the
   domain is on Cloudflare already, DNS is added for you. If it is
   registered elsewhere, add the CNAME record Cloudflare shows you.
4. Open `https://prabinpanta.com.np`, check the theme toggle, then
   open `/studio` and sign in with username `studio` plus your
   password. Bookmark it.
5. Test the full loop: fork a poem with **Make it yours**, confirm a
   new draft appears under Poem versions in Pages CMS, then turn Draft
   off. The version joins the tree.

Reader submissions only ever land as drafts for your review, never
straight on the live site.
