import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Dates are optional. Pages CMS may store an empty string for a
// blank date field, which counts as no date rather than an error.
const optionalDate = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  z.coerce.date().optional(),
);

// One poem per YAML file, edited through Pages CMS (.pages.yml).
// `body` is a literal text block: line breaks, blank lines and leading
// spaces are preserved exactly and rendered with white-space: pre-wrap.
// `title` is optional : untitled poems show their date instead.
const poems = defineCollection({
  loader: glob({ pattern: '**/*.{yml,yaml}', base: './src/content/poems' }),
  schema: z.object({
    title: z.string().optional(),
    body: z.string(),
    date: optionalDate,
    draft: z.boolean().default(false),
    // Optional picture made for this poem, credited where it appears.
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    imageWidth: z.number().optional(),
    imageHeight: z.number().optional(),
    artTitle: z.string().optional(),
    artCreator: z.string().optional(),
    artLicence: z.string().optional(),
    // The one collection this poem belongs to (reference picked in
    // Pages CMS on the poem itself), so a poem can never sit in two
    // collections at once. Empty means the poem stands alone.
    collection: z.string().optional(),
  }),
});

// Collections (books or series) group poems by the poem's own
// `collection` field; reading order comes from the poem file names
// (001-, 002-…). Each collection gets its own page, and its PDF/EPUB
// downloads are generated at build time from the current poems (see
// src/lib/book.ts), so no download files are kept in the CMS by hand.
// The legacy `poems`, `pdf`, and `epub` fields stay in the schema so
// older files keep loading; they are no longer used when poems carry
// their own collection.
const poemCollections = defineCollection({
  loader: glob({ pattern: '**/*.{yml,yaml}', base: './src/content/collections' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    intro: z.string().optional(),
    poems: z.array(z.string()).default([]),
    chapterSize: z.number().optional(),
    pdf: z.string().optional(),
    epub: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

// Reader versions ("forks") of poems, approved by Prabin through Pages
// CMS. A version names its parent poem by slug, and optionally a parent
// version slug when it was forked from another version. Originals are
// never modified by versions.
const versions = defineCollection({
  loader: glob({ pattern: '**/*.{yml,yaml}', base: './src/content/versions' }),
  schema: z.object({
    title: z.string().optional(),
    body: z.string(),
    author: z.string(),
    date: optionalDate,
    draft: z.boolean().default(false),
    parentPoem: z.string(),
    parentVersion: z.string().optional(),
    // Contact details from the fork form. Stored for the owner's review
    // in the draft file only; never rendered on the site.
    contactEmail: z.string().optional(),
    website: z.string().optional(),
    sample: z.boolean().default(false),
  }),
});

// One project per YAML file, edited through Pages CMS.
const projects = defineCollection({
  loader: glob({ pattern: '**/*.{yml,yaml}', base: './src/content/projects' }),
  schema: z.object({
    name: z.string(),
    description: z.string(),
    contribution: z.string().optional(),
    technologies: z.array(z.string()).default([]),
    status: z.string().optional(),
    year: z.number().optional(),
    repository: z.string().optional(),
    demo: z.string().optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    // Optional picture/doodle made for this project, credited in place.
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    imageWidth: z.number().optional(),
    imageHeight: z.number().optional(),
    artTitle: z.string().optional(),
    artCreator: z.string().optional(),
    artLicence: z.string().optional(),
  }),
});

// Work history for the About page. File names are prefixed (01-, 02-…)
// so entries sort in the order they should be read.
// Work and education facts only : never private details (see AGENTS.md).
const experience = defineCollection({
  loader: glob({ pattern: '**/*.{yml,yaml}', base: './src/content/experience' }),
  schema: z.object({
    role: z.string(),
    organization: z.string(),
    period: z.string().optional(),
    description: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const education = defineCollection({
  loader: glob({ pattern: '**/*.{yml,yaml}', base: './src/content/education' }),
  schema: z.object({
    qualification: z.string(),
    institution: z.string(),
    period: z.string().optional(),
    description: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

// People credited at the top of the Credits page (artists and other
// collaborators). No entries means no cards are shown for them.
const creators = defineCollection({
  loader: glob({ pattern: '**/*.{yml,yaml}', base: './src/content/creators' }),
  schema: z.object({
    name: z.string(),
    role: z.string().optional(),
    note: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { poems, poemCollections, versions, projects, experience, education, creators };
