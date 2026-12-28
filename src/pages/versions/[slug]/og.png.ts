import {
  getPublishedVersions,
  versionLabel,
  type Version,
} from '../../../lib/content';
import { ogPng } from '../../../lib/social';

// Auto-generated social preview for a reader version page.
export async function getStaticPaths() {
  const versions = await getPublishedVersions();
  return versions.map((version) => ({
    params: { slug: version.id },
    props: { version },
  }));
}

export async function GET(context: { props: { version: Version } }) {
  const { version } = context.props;
  const png = await ogPng({
    title: versionLabel(version),
    body: version.data.body,
    seed: version.id,
  });
  return new Response(png as BodyInit, {
    headers: { 'content-type': 'image/png' },
  });
}
