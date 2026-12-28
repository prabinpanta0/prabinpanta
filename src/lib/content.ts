import { getCollection, type CollectionEntry } from 'astro:content';
import site from '../data/site.json';

export type Poem = CollectionEntry<'poems'>;
export type PoemCollection = CollectionEntry<'poemCollections'>;
export type Version = CollectionEntry<'versions'>;
export type Project = CollectionEntry<'projects'>;
export type Experience = CollectionEntry<'experience'>;
export type Education = CollectionEntry<'education'>;
export type Creator = CollectionEntry<'creators'>;


export const POEM_AUTHOR = 'Prabin Panta';

// Sort key for a poem's position in newest-first lists. An explicit
// date wins. Undated poems (date is optional) fall back to the
// creation date Pages CMS encodes at the start of the file name, so
// recently added poems still surface first. Remaining ties break by
// slug in reverse alphabetical order.
function poemDateValue(poem: Poem): number {
  if (poem.data.date) return poem.data.date.valueOf();
  const match = poem.id.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? Date.parse(match[1]) : -Infinity;
}

// Published poems, newest first. Drafts never reach the site.
export async function getPublishedPoems(): Promise<Poem[]> {
  const poems = await getCollection('poems', ({ data }) => !data.draft);
  return poems.sort(
    (a, b) => poemDateValue(b) - poemDateValue(a) || b.id.localeCompare(a.id),
  );
}

// Published collections (books/series) in file order.
export async function getPublishedCollections(): Promise<PoemCollection[]> {
  const entries = await getCollection('poemCollections', ({ data }) => !data.draft);
  return entries.sort((a, b) => a.id.localeCompare(b.id));
}

// A collection poem entry may be a plain slug or a file path saved by
// the Pages CMS reference field. Both reduce to the poem's id.
function poemSlugFromRef(ref: string): string {
  const trimmed = ref.trim();
  if (!trimmed) return '';
  const base = trimmed.split('/').pop() ?? trimmed;
  return base.replace(/\.(ya?ml)$/i, '');
}

// Poems of a collection in the order picked in Pages CMS. Entries that
// no longer exist (deleted or draft poems) are skipped silently.
export function collectionPoems(collection: PoemCollection, poems: Poem[]): Poem[] {
  const byId = new Map(poems.map((poem) => [poem.id, poem]));
  return collection.data.poems
    .map((ref) => byId.get(poemSlugFromRef(ref)))
    .filter((poem): poem is Poem => Boolean(poem));
}

// First collection that lists a poem, or null when it stands alone.
export function collectionOfPoem(poemId: string, collections: PoemCollection[]): PoemCollection | null {
  return (
    collections.find((collection) =>
      collection.data.poems.some((ref) => poemSlugFromRef(ref) === poemId),
    ) ?? null
  );
}

// Published versions, oldest first (tree siblings read chronologically).
export async function getPublishedVersions(): Promise<Version[]> {
  const versions = await getCollection('versions', ({ data }) => !data.draft);
  return versions.sort(
    (a, b) =>
      (a.data.date?.valueOf() ?? Infinity) - (b.data.date?.valueOf() ?? Infinity) ||
      a.id.localeCompare(b.id),
  );
}

// Published projects: featured first, then newest year, then file order.
export async function getPublishedProjects(): Promise<Project[]> {
  const projects = await getCollection('projects', ({ data }) => !data.draft);
  return projects.sort(
    (a, b) =>
      Number(b.data.featured) - Number(a.data.featured) ||
      (b.data.year ?? 0) - (a.data.year ?? 0) ||
      a.id.localeCompare(b.id),
  );
}

// Published creators in file order. Empty means no cards are shown.
export async function getPublishedCreators(): Promise<Creator[]> {
  const entries = await getCollection('creators', ({ data }) => !data.draft);
  return entries.sort((a, b) => a.id.localeCompare(b.id));
}

// Experience/education in file order (01-, 02-… filename prefixes).
export async function getPublishedExperience(): Promise<Experience[]> {
  const entries = await getCollection('experience', ({ data }) => !data.draft);
  return entries.sort((a, b) => a.id.localeCompare(b.id));
}

export async function getPublishedEducation(): Promise<Education[]> {
  const entries = await getCollection('education', ({ data }) => !data.draft);
  return entries.sort((a, b) => a.id.localeCompare(b.id));
}

// A poem's display label: its real title if it has one, otherwise its
// first line (for lists and links only : poem pages show no fake title).
export function poemLabel(poem: Poem): string {
  const title = poem.data.title?.trim();
  if (title) return title;
  return poemFirstLine(poem.data.body);
}

// Same idea for versions.
export function versionLabel(version: Version): string {
  const title = version.data.title?.trim();
  if (title) return title;
  return poemFirstLine(version.data.body);
}

// First non-empty line of a poem, trimmed for use as a list label.
export function poemFirstLine(body: string): string {
  return body.split('\n').find((line) => line.trim().length > 0)?.trim() ?? '';
}

// First few non-empty lines, joined with real newlines for a preview
// block. The poem page itself always renders the body untouched.
export function poemPreview(body: string, maxLines = 4): string {
  return body
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .slice(0, maxLines)
    .join('\n');
}

// URL slug for a contributor name, shared by the credits list and the
// per-contributor pages so links always match.
export function slugifyContributor(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'contributor';
}

const dateFormatter = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function formatDate(date: Date): string {
  return dateFormatter.format(date);
}

export type SocialIcon = 'github' | 'org' | 'instagram' | 'facebook' | 'threads' | 'patreon' | 'email';

export interface SocialLink {
  label: string;
  handle: string;
  href: string;
  external: boolean;
  icon: SocialIcon;
}

// Links shown on the About page, built from Site settings in Pages CMS.
export function getSocialLinks(): SocialLink[] {
  const links: SocialLink[] = [];
  const add = (label: string, handle: string, href: string, icon: SocialIcon, external = true) => {
    if (handle.trim() && href.trim()) links.push({ label, handle, href, external, icon });
  };

  add('GitHub', '@prabinpanta0', site.githubUrl?.trim() ?? '', 'github');
  add('GitHub org', 'Nefas-Dei', site.githubOrgUrl?.trim() ?? '', 'org');
  for (const handle of site.instagramHandles ?? []) {
    add('Instagram', `@${handle}`, `https://www.instagram.com/${handle}/`, 'instagram');
  }
  for (const handle of site.facebookHandles ?? []) {
    add('Facebook', `@${handle}`, `https://www.facebook.com/${handle}`, 'facebook');
  }
  for (const handle of site.threadsHandles ?? []) {
    add('Threads', `@${handle}`, `https://www.threads.net/@${handle}`, 'threads');
  }
  const patreon = site.patreonUrl?.trim() ?? '';
  if (patreon) {
    add('Patreon', patreon.split('/').filter(Boolean).pop() ?? '', patreon, 'patreon');
  }
  const email = site.email?.trim() ?? '';
  if (email) {
    links.push({ label: 'Email', handle: email, href: `mailto:${email}`, external: false, icon: 'email' });
  }
  return links;
}
