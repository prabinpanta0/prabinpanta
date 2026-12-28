import {
  getPublishedPoems,
  getPublishedVersions,
  getPublishedCollections,
  collectionOfPoem,
  poemLabel,
  type Poem,
} from '../../../lib/content';
import { countDescendants, poemKey } from '../../../lib/tree';
import { ogPng } from '../../../lib/social';

// Auto-generated social preview for a standalone poem, unique to
// this poem (its title, first line, and scribble).
export async function getStaticPaths() {
  const poems = await getPublishedPoems();
  const versions = await getPublishedVersions();
  const collections = await getPublishedCollections();
  return poems
    .filter((poem) => !collectionOfPoem(poem, collections))
    .map((poem) => ({
      params: { slug: poem.id },
      props: {
        poem,
        branches: countDescendants(poemKey(poem.id), versions),
      },
    }));
}

export async function GET(context: {
  props: { poem: Poem; branches: number };
}) {
  const { poem } = context.props;
  const png = await ogPng({
    title: poemLabel(poem),
    body: poem.data.body,
    seed: poem.id,
  });
  return new Response(png as BodyInit, {
    headers: { 'content-type': 'image/png' },
  });
}
