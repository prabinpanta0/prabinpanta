import rss from '@astrojs/rss';
import { getPublishedPoems, getPublishedCollections, poemLabel, poemFirstLine, poemHref } from '../lib/content';

export async function GET(context: { site?: URL }) {
  const poems = await getPublishedPoems();
  const collections = await getPublishedCollections();
  return rss({
    title: 'Prabin Panta | Poems',
    description: 'Selected poems by Prabin Panta.',
    site: context.site ?? 'https://prabinpanta.com.np',
    items: poems.map((poem) => ({
      title: poemLabel(poem),
      description: poemFirstLine(poem.data.body),
      ...(poem.data.date ? { pubDate: poem.data.date } : {}),
      link: poemHref(poem, collections),
    })),
    customData: '<language>en</language>',
  });
}
