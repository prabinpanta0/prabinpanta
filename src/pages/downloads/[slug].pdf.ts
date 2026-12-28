import { getPublishedCollections, getPublishedPoems, collectionPoems } from '../../lib/content';
import { buildCollectionPdf } from '../../lib/book';

// Auto-generated book download: rebuilt from the collection's current
// poems on every deploy, at the long-standing /downloads/<slug>.pdf
// address. No PDF files are kept in the CMS any more.
export async function getStaticPaths() {
  const collections = await getPublishedCollections();
  const poems = await getPublishedPoems();
  return collections
    .map((collection) => ({ collection, items: collectionPoems(collection, poems) }))
    .filter(({ items }) => items.length > 0)
    .map(({ collection, items }) => ({
      params: { slug: collection.id },
      props: { collection, items },
    }));
}

export async function GET(context: { props: Awaited<ReturnType<typeof getStaticPaths>>[number]['props'] }) {
  const { collection, items } = context.props;
  const pdf = buildCollectionPdf(collection, items);
  return new Response(pdf as BodyInit, {
    headers: {
      'content-type': 'application/pdf',
      'content-disposition': `inline; filename="${collection.id}.pdf"`,
    },
  });
}
