import {
  getPublishedPoems,
  getPublishedVersions,
  getPublishedCollections,
  collectionPoems,
  poemLabel,
  poemSegment,
  type Poem,
  type PoemCollection,
} from '../../../../lib/content';
import { countDescendants, poemKey } from '../../../../lib/tree';
import { ogPng } from '../../../../lib/social';

// Auto-generated social preview for a poem inside a collection.
export async function getStaticPaths() {
  const collections = await getPublishedCollections();
  const poems = await getPublishedPoems();
  const versions = await getPublishedVersions();
  return collections.flatMap((collection) =>
    collectionPoems(collection, poems).map((poem) => ({
      params: { slug: collection.id, poem: poemSegment(poem.id) },
      props: {
        poem,
        collection,
        branches: countDescendants(poemKey(poem.id), versions),
      },
    })),
  );
}

export async function GET(context: {
  props: { poem: Poem; collection: PoemCollection; branches: number };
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
