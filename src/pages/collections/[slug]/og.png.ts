import {
  getPublishedCollections,
  getPublishedPoems,
  collectionPoems,
  type PoemCollection,
} from '../../../lib/content';
import { ogPng } from '../../../lib/social';

// Auto-generated social preview for a collection page.
export async function getStaticPaths() {
  const collections = await getPublishedCollections();
  const poems = await getPublishedPoems();
  return collections.map((collection) => ({
    params: { slug: collection.id },
    props: { collection, count: collectionPoems(collection, poems).length },
  }));
}

export async function GET(context: {
  props: { collection: PoemCollection; count: number };
}) {
  const { collection } = context.props;
  const png = await ogPng({
    title: collection.data.title,
    subtitle: collection.data.description?.trim() || undefined,
    seed: collection.id,
  });
  return new Response(png as BodyInit, {
    headers: { 'content-type': 'image/png' },
  });
}
