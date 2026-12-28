import {
  POEM_AUTHOR,
  poemHref,
  poemLabel,
  versionLabel,
  type Poem,
  type PoemCollection,
  type Version,
} from './content';
import { diffLines, formatDiffSummary } from './diff';

// A tree node key: "poem:<slug>" for an original poem, "version:<slug>"
// for a reader version.
export type NodeKey = string;

export function poemKey(slug: string): NodeKey {
  return `poem:${slug}`;
}

export function versionKey(slug: string): NodeKey {
  return `version:${slug}`;
}

export function parentKeyOf(version: Version): NodeKey {
  const parentVersion = version.data.parentVersion?.trim();
  if (parentVersion) return versionKey(parentVersion);
  return poemKey(version.data.parentPoem.trim());
}

export interface TreeItem {
  version: Version;
  depth: number;
}

function childrenMap(versions: Version[]): Map<NodeKey, Version[]> {
  const map = new Map<NodeKey, Version[]>();
  for (const version of versions) {
    const key = parentKeyOf(version);
    const siblings = map.get(key) ?? [];
    siblings.push(version);
    map.set(key, siblings);
  }
  for (const siblings of map.values()) {
    siblings.sort(
      (a, b) =>
        (a.data.date?.valueOf() ?? Infinity) - (b.data.date?.valueOf() ?? Infinity) ||
        a.id.localeCompare(b.id),
    );
  }
  return map;
}

// All published descendants of a poem or version, flattened depth-first
// in branch order. Direct forks are depth 1.
export function descendantsOf(root: NodeKey, versions: Version[]): TreeItem[] {
  const map = childrenMap(versions);
  const items: TreeItem[] = [];
  const visit = (key: NodeKey, depth: number) => {
    for (const child of map.get(key) ?? []) {
      items.push({ version: child, depth });
      visit(versionKey(child.id), depth + 1);
    }
  };
  visit(root, 1);
  return items;
}

export function countDescendants(root: NodeKey, versions: Version[]): number {
  return descendantsOf(root, versions).length;
}

export interface DisplayTreeItem extends TreeItem {
  summary: string;
}

function summaryFor(
  version: Version,
  poemMap: Map<string, Poem>,
  versionMap: Map<string, Version>,
  collections: PoemCollection[] = [],
): string {
  const parent = parentInfoOf(version, poemMap, versionMap, collections);
  const parentBody =
    parent?.kind === 'poem'
      ? poemMap.get(parent.slug)?.data.body
      : parent
        ? versionMap.get(parent.slug)?.data.body
        : undefined;
  return parentBody
    ? formatDiffSummary(diffLines(parentBody, version.data.body))
    : 'no line changes';
}

function parentAuthorOf(
  version: Version,
  poemMap: Map<string, Poem>,
  versionMap: Map<string, Version>,
  collections: PoemCollection[] = [],
): string {
  return parentInfoOf(version, poemMap, versionMap, collections)?.author ?? POEM_AUTHOR;
}

// Descendants with a "+added −removed" summary against each parent.
export function displayItemsOf(
  root: NodeKey,
  poems: Poem[],
  versions: Version[],
  collections: PoemCollection[] = [],
): DisplayTreeItem[] {
  const poemMap = new Map(poems.map((poem) => [poem.id, poem]));
  const versionMap = new Map(versions.map((version) => [version.id, version]));
  return descendantsOf(root, versions).map((item) => ({
    ...item,
    summary: summaryFor(item.version, poemMap, versionMap, collections),
  }));
}

export interface DisplayNode {
  version: Version;
  summary: string;
  parentAuthor: string;
  children: DisplayNode[];
}

// Nested tree for GitHub-style rendering: direct forks at the top level,
// forks of forks nested beneath their parent version.
export function displayTreeOf(root: NodeKey, poems: Poem[], versions: Version[], collections: PoemCollection[] = []): DisplayNode[] {
  const poemMap = new Map(poems.map((poem) => [poem.id, poem]));
  const versionMap = new Map(versions.map((version) => [version.id, version]));
  const byParent = childrenMap(versions);
  const build = (key: NodeKey, seen: Set<NodeKey>): DisplayNode[] =>
    (byParent.get(key) ?? [])
      .filter((child) => !seen.has(versionKey(child.id)))
      .map((child) => ({
        version: child,
        summary: summaryFor(child, poemMap, versionMap, collections),
        parentAuthor: parentAuthorOf(child, poemMap, versionMap, collections),
        children: build(versionKey(child.id), new Set([...seen, versionKey(child.id)])),
      }));
  return build(root, new Set([root]));
}

export interface ParentInfo {
  kind: 'poem' | 'version';
  slug: string;
  label: string;
  author: string;
  href: string;
}

// Who a version was forked directly from.
export function parentInfoOf(
  version: Version,
  poems: Map<string, Poem>,
  versionsById: Map<string, Version>,
  collections: PoemCollection[] = [],
): ParentInfo | null {
  const parentVersionSlug = version.data.parentVersion?.trim();
  if (parentVersionSlug) {
    const parent = versionsById.get(parentVersionSlug);
    if (!parent) return null;
    return {
      kind: 'version',
      slug: parentVersionSlug,
      label: versionLabel(parent),
      author: parent.data.author,
      href: `/versions/${parentVersionSlug}/`,
    };
  }
  const poemSlug = version.data.parentPoem.trim();
  const poem = poems.get(poemSlug);
  if (!poem) return null;
  return {
    kind: 'poem',
    slug: poemSlug,
    label: poemLabel(poem),
    author: POEM_AUTHOR,
    href: poemHref(poem, collections),
  };
}

export interface Lineage {
  poem: Poem;
  // Versions from the first fork down to (and including) this version.
  chain: Version[];
}

// Walk from a version back to its original poem, then reverse the chain
// so credits read oldest first.
export function lineageOf(
  version: Version,
  poems: Map<string, Poem>,
  versionsById: Map<string, Version>,
): Lineage | null {
  const chain: Version[] = [];
  let current: Version | undefined = version;
  const seen = new Set<string>();
  while (current) {
    if (seen.has(current.id)) return null;
    seen.add(current.id);
    chain.unshift(current);
    const parentVersionSlug = current.data.parentVersion?.trim();
    if (!parentVersionSlug) break;
    current = versionsById.get(parentVersionSlug);
    if (!current) return null;
  }
  const poem = poems.get(version.data.parentPoem.trim());
  if (!poem) return null;
  return { poem, chain };
}
