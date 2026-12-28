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
import { posterPng } from '../../../../lib/social';

// 9:16 story/Reels/TikTok poster for a poem inside a collection.
export async function getStaticPaths() {
  const collections = await getPublishedCollections();
  const poems = await getPublishedPoems();
  const versions = await getPublishedVersions();
  return collections.flatMap((collection) =>
    collectionPoems(collection, poems).map((poem) => ({
      params: { slug: collection.id, poem: poemSegment(poem.id) },
      props: { poem, collection, branches: countDescendants(poemKey(poem.id), versions) },
    })),
  );
}

export async function GET(context: {
  props: { poem: Poem; collection: PoemCollection; branches: number };
}) {
  const { poem, collection, branches } = context.props;
  const png = await posterPng(
    {
      title: poemLabel(poem),
      body: poem.data.body,
      kicker: `${collection.data.title} · by Nefas Dei`,
      seed: poem.id,
      branches,
    },
    'story',
  );
  return new Response(png as BodyInit, { headers: { 'content-type': 'image/png' } });
}
