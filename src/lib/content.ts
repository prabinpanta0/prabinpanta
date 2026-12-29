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
// A poem with an explicit date is a dated poem and always ranks
// above undated ones: the file-name date on an undated poem is when
// it was added, not a publication date to compete with real dates.
// Undated poems then fall back to the file-name date (see
// poemDateValue), so recent additions still surface at the top of
// the undated group.
export async function getPublishedPoems(): Promise<Poem[]> {
  const poems = await getCollection('poems', ({ data }) => !data.draft);
  return poems.sort((a, b) => {
    const ad = a.data.date?.valueOf();
    const bd = b.data.date?.valueOf();
    if (ad !== undefined && bd !== undefined) {
      return bd - ad || b.id.localeCompare(a.id);
    }
    if (ad !== undefined) return -1;
    if (bd !== undefined) return 1;
    return poemDateValue(b) - poemDateValue(a) || b.id.localeCompare(a.id);
  });
}

// Published collections (books/series) in file order.
export async function getPublishedCollections(): Promise<PoemCollection[]> {
  const entries = await getCollection('poemCollections', ({ data }) => !data.draft);
  return entries.sort((a, b) => a.id.localeCompare(b.id));
}

// A poem belongs to at most one collection. The poem's own
// `collection` field (a single reference picked in Pages CMS) is the
// source of truth, so a poem can never be picked into two collections
// at once. Legacy collection files that still list poems in their
// `poems` field are honoured as a fallback until they are cleaned up.
function refSlug(ref: string | undefined): string {
  const trimmed = (ref ?? '').trim();
  if (!trimmed) return '';
  const base = trimmed.split('/').pop() ?? trimmed;
  return base.replace(/\.(ya?ml)$/i, '');
}

function poemSlugFromRef(ref: string): string {
  return refSlug(ref);
}

export function poemCollectionId(poem: Poem): string {
  return refSlug(poem.data.collection);
}

// Poems of a collection in reading order. Poems carry their collection,
// and file names carry the order (001-, 002-…), so sorting by id reads
// correctly. Entries that no longer exist are skipped silently.
export function collectionPoems(collection: PoemCollection, poems: Poem[]): Poem[] {
  const own = poems
    .filter((poem) => poemCollectionId(poem) === collection.id)
    .sort((a, b) => a.id.localeCompare(b.id));
  if (own.length > 0) return own;
  const byId = new Map(poems.map((poem) => [poem.id, poem]));
  return (collection.data.poems ?? [])
    .map((ref) => byId.get(poemSlugFromRef(ref)))
    .filter((poem): poem is Poem => Boolean(poem));
}

// The one collection a poem belongs to, or null when it stands alone.
export function collectionOfPoem(
  poem: Poem | string,
  collections: PoemCollection[],
): PoemCollection | null {
  if (typeof poem !== 'string') {
    const cid = poemCollectionId(poem);
    if (cid) return collections.find((c) => c.id === cid) ?? null;
    return collectionOfPoem(poem.id, collections);
  }
  return (
    collections.find((collection) =>
      (collection.data.poems ?? []).some((ref) => poemSlugFromRef(ref) === poem),
    ) ?? null
  );
}

// Short URL segment for a poem inside its collection: the date and
// sequence-number prefixes in the file name are housekeeping, not
// part of the address. Falls back to the full id.
export function poemSegment(poemId: string): string {
  const segment = poemId.replace(/^\d{4}-\d{2}-\d{2}-(?:\d{3}-)?/, '');
  return segment || poemId;
}

// Canonical address for a poem. Inside a collection it lives under
// the collection (/collections/<collection>/<poem>/); standalone
// poems keep /poems/<id>/.
export function poemHref(poem: Poem, collections: PoemCollection[]): string {
  const collection = collectionOfPoem(poem, collections);
  return collection
    ? `/collections/${collection.id}/${poemSegment(poem.id)}/`
    : `/poems/${poem.id}/`;
}

// The single, contextual neighbour pair for a poem page. A poem in a
// collection navigates inside that collection (reading order); a
// standalone poem navigates chronologically (newest-first list).
// One pair only: pages never show collection and chronological
// navigation at the same time.
export interface PoemNav {
  collection: PoemCollection | null;
  prev: Poem | null;
  next: Poem | null;
}

export function poemNav(poem: Poem, allPoems: Poem[], collections: PoemCollection[]): PoemNav {
  const collection = collectionOfPoem(poem, collections);
  if (collection) {
    const items = collectionPoems(collection, allPoems);
    const index = items.findIndex((item) => item.id === poem.id);
    return {
      collection,
      prev: index > 0 ? items[index - 1] : null,
      next: index >= 0 && index < items.length - 1 ? items[index + 1] : null,
    };
  }
  const index = allPoems.findIndex((item) => item.id === poem.id);
  return {
    collection: null,
    // allPoems is newest-first: "next" in a collection sense reads as
    // the newer poem, "prev" as the older one. Labels are set by the
    // page so standalone poems keep Older/Newer wording.
    prev: index >= 0 && index < allPoems.length - 1 ? allPoems[index + 1] : null,
    next: index > 0 ? allPoems[index - 1] : null,
  };
}

export interface Chapter {
  label: string;
  poems: Poem[];
}

// Group a collection's poems into chapters of `chapterSize`, when the
// collection sets one. Shared by the collection page and the book
// downloads so they always agree.
export function chaptersFor(collection: PoemCollection, items: Poem[]): Chapter[] {
  const size = Math.floor(collection.data.chapterSize ?? 0);
  if (size <= 0) return items.length > 0 ? [{ label: '', poems: items }] : [];
  const chapters: Chapter[] = [];
  for (let i = 0; i < items.length; i += size) {
    chapters.push({
      label: `0.${String(chapters.length + 1).padStart(2, '0')}`,
      poems: items.slice(i, i + size),
    });
  }
  return chapters;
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
