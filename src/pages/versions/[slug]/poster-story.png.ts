import { getPublishedVersions, versionLabel, type Version } from '../../../lib/content';
import { posterPng } from '../../../lib/social';

// 9:16 story/Reels/TikTok poster for a reader version.
export async function getStaticPaths() {
  const versions = await getPublishedVersions();
  return versions.map((version) => ({
    params: { slug: version.id },
    props: { version },
  }));
}

export async function GET(context: { props: { version: Version } }) {
  const { version } = context.props;
  const png = await posterPng(
    {
      title: versionLabel(version),
      body: version.data.body,
      kicker: `Version by ${version.data.author} · CC BY-SA 4.0`,
      seed: version.id,
    },
    'story',
  );
  return new Response(png as BodyInit, { headers: { 'content-type': 'image/png' } });
}
