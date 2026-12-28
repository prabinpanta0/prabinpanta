import {
  getPublishedPoems,
  getPublishedVersions,
  getPublishedCollections,
  collectionOfPoem,
  poemLabel,
  type Poem,
} from '../../../lib/content';
import { countDescendants, poemKey } from '../../../lib/tree';
import { posterPng } from '../../../lib/social';

// Portrait poster export for a standalone poem. The reader previews
// this PNG in a dialog before downloading.
export async function getStaticPaths() {
  const poems = await getPublishedPoems();
  const versions = await getPublishedVersions();
  const collections = await getPublishedCollections();
  return poems
    .filter((poem) => !collectionOfPoem(poem, collections))
    .map((poem) => ({
      params: { slug: poem.id },
      props: { poem, branches: countDescendants(poemKey(poem.id), versions) },
    }));
}

export async function GET(context: { props: { poem: Poem; branches: number } }) {
  const { poem, branches } = context.props;
  const png = await posterPng({
    title: poemLabel(poem),
    body: poem.data.body,
    kicker: 'A poem by Prabin Panta (Nefas Dei)',
    seed: poem.id,
    branches,
  });
  return new Response(png as BodyInit, {
    headers: { 'content-type': 'image/png' },
  });
}
