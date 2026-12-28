import rss from '@astrojs/rss';
import {
  getPublishedCollections,
  getPublishedPoems,
  collectionPoems,
  poemLabel,
  poemFirstLine,
  poemHref,
  type Poem,
  type PoemCollection,
} from '../../../lib/content';

export async function getStaticPaths() {
  const collections = await getPublishedCollections();
  const poems = await getPublishedPoems();
  return collections.map((collection) => ({
    params: { slug: collection.id },
    props: { collection, items: collectionPoems(collection, poems), collections },
  }));
}

export async function GET(context: {
  site?: URL;
  props: { collection: PoemCollection; items: Poem[]; collections: PoemCollection[] };
}) {
  const { collection, items, collections } = context.props;
  return rss({
    title: `${collection.data.title} | Prabin Panta`,
    description:
      collection.data.description?.trim() ||
      `${collection.data.title}: a collection of poems by Prabin Panta.`,
    site: context.site ?? 'https://prabinpanta.com.np',
    items: items.map((poem) => ({
      title: poemLabel(poem),
      description: poemFirstLine(poem.data.body),
      ...(poem.data.date ? { pubDate: poem.data.date } : {}),
      link: poemHref(poem, collections),
    })),
    customData: '<language>en</language>',
  });
}
