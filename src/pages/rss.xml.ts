import rss from '@astrojs/rss';
import { getPublishedPoems, poemLabel, poemFirstLine } from '../lib/content';

export async function GET(context: { site?: URL }) {
  const poems = await getPublishedPoems();
  return rss({
    title: 'Prabin Panta | Poems',
    description: 'Selected poems by Prabin Panta.',
    site: context.site ?? 'https://prabinpanta.com.np',
    items: poems.map((poem) => ({
      title: poemLabel(poem),
      description: poemFirstLine(poem.data.body),
      ...(poem.data.date ? { pubDate: poem.data.date } : {}),
      link: `/poems/${poem.id}/`,
    })),
    customData: '<language>en</language>',
  });
}
