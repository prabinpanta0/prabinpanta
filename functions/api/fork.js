// Cloudflare Pages Function: POST /api/fork
//
// Readers submit a poem version from the "Make it yours" form on the
// site. This endpoint commits it as a DRAFT version file directly on
// `main`. Drafts never render on the site, so the owner reviews them
// in Pages CMS (or Studio "Needs attention") and publishes by turning
// Draft off, or deletes the entry to reject it. No accounts, no
// database, no email, and no branch or pull-request step (the token
// used here has Contents access only, which cannot create refs).
//
// Deploy-time configuration (Cloudflare Pages → Settings → Environment
// variables; never commit these values):
//   GITHUB_TOKEN  Fine-grained token for this repo with
//                 "Contents: read and write".
//   GITHUB_REPO   "owner/repo" of this site's repository.
//
// Without both values the endpoint answers 503 and the form falls back
// to copy/email. Submissions are always drafts (draft: true).

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_BODY = 20000;
const MAX_NAME = 80;
const MAX_LABEL = 200;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function slugify(text) {
  const slug = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'reader';
}

function yamlString(value) {
  // JSON string syntax is valid YAML double-quoted style.
  return JSON.stringify(value);
}

function versionYaml({ name, email, website, body, parentPoemSlug, parentVersionSlug, date }) {
  const lines = [
    `# Poem version submitted from the site. Review, then publish in Pages CMS.`,
    `author: ${yamlString(name)}`,
    `date: ${date}`,
    `draft: true`,
    `parentPoem: ${parentPoemSlug}`,
  ];
  if (email) lines.push(`contactEmail: ${yamlString(email)}`);
  if (website) lines.push(`website: ${yamlString(website)}`);
  if (parentVersionSlug) {
    lines.push(`parentVersion: ${parentVersionSlug}`);
  }
  lines.push('body: |+');
  for (const line of body.replace(/\n+$/, '').split('\n')) {
    lines.push(line ? `  ${line}` : '');
  }
  lines.push('');
  return lines.join('\n');
}

async function github(token, repo, path, init = {}) {
  const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'prabinpanta-site-fork-endpoint',
      ...(init.headers ?? {}),
    },
  });
  return res;
}

function base64Encode(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  // Honeypot: real readers never see or fill this field. Note the
  // payload also carries the reader's optional `website` value, which
  // is a different field and must not be treated as the honeypot.
  if (payload.websiteHoneypot) {
    return json({ ok: true });
  }

  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const body = typeof payload.body === 'string' ? payload.body : '';
  const parentPoemSlug =
    typeof payload.parentPoemSlug === 'string' ? payload.parentPoemSlug.trim() : '';
  const parentVersionSlug =
    typeof payload.parentVersionSlug === 'string' ? payload.parentVersionSlug.trim() : '';
  const parentLabel =
    typeof payload.parentLabel === 'string' ? payload.parentLabel.trim().slice(0, MAX_LABEL) : '';

  const email = typeof payload.email === 'string' ? payload.email.trim().slice(0, 200) : '';
  const website =
    typeof payload.website === 'string' ? payload.website.trim().slice(0, 200) : '';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: 'invalid_email' }, 400);
  }
  if (!name || name.length > MAX_NAME) return json({ ok: false, error: 'invalid_name' }, 400);
  if (!body.trim() || body.length > MAX_BODY) return json({ ok: false, error: 'invalid_body' }, 400);
  if (!SLUG_RE.test(parentPoemSlug)) return json({ ok: false, error: 'invalid_parent' }, 400);
  if (parentVersionSlug && !SLUG_RE.test(parentVersionSlug)) {
    return json({ ok: false, error: 'invalid_parent' }, 400);
  }

  const token = env.GITHUB_TOKEN;
  const repo = env.GITHUB_REPO;
  if (!token || !repo || !/[^/\s]+\/[^/\s]+/.test(repo)) {
    return json({ ok: false, error: 'not_configured' }, 503);
  }

  try {
    const stamp = new Date().toISOString().slice(0, 10);
    const unique = crypto.randomUUID().slice(0, 8);
    let filename = `fork-${slugify(name)}-${unique}.yml`;
    for (let attempt = 0; attempt < 3; attempt++) {
      const existing = await github(
        token,
        repo,
        `/contents/src/content/versions/${filename}`,
      );
      if (existing.status === 404) break;
      filename = `fork-${slugify(name)}-${crypto.randomUUID().slice(0, 8)}.yml`;
    }

    const content = versionYaml({
      name,
      email,
      website,
      body,
      parentPoemSlug,
      parentVersionSlug: parentVersionSlug || undefined,
      date: stamp,
    });
    const put = await github(token, repo, `/contents/src/content/versions/${filename}`, {
      method: 'PUT',
      body: JSON.stringify({
        message: `Add poem fork by ${name} (draft for review)`,
        content: base64Encode(content),
        branch: 'main',
      }),
    });
    if (!put.ok) {
      console.error('fork_write_failed', put.status);
      return json({ ok: false, error: 'github_write_failed', status: put.status }, 502);
    }

    return json({ ok: true, filename });
  } catch (error) {
    console.error('fork_server_error', error?.name, error?.message);
    return json({ ok: false, error: 'server_error' }, 502);
  }
}
