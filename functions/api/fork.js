// Cloudflare Pages Function: POST /api/fork
//
// Readers submit a poem version from the "Make it yours" form on the
// site. This endpoint commits it as a DRAFT version file on the `forks`
// branch of this site's GitHub repository and opens (or reuses) a pull
// request, so the owner reviews and approves it in GitHub/Pages CMS
// before anything is published. No accounts, no database, no email.
//
// Deploy-time configuration (Cloudflare Pages → Settings → Environment
// variables; never commit these values):
//   GITHUB_TOKEN  Fine-grained token for this repo with
//                 "Contents: read and write" and
//                 "Pull requests: read and write".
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

async function ensureForksBranch(token, repo) {
  const branch = await github(token, repo, '/git/ref/heads/forks');
  if (branch.ok) return;
  const main = await github(token, repo, '/git/ref/heads/main');
  if (!main.ok) throw new Error('main branch not found');
  const mainData = await main.json();
  const created = await github(token, repo, '/git/refs', {
    method: 'POST',
    body: JSON.stringify({ ref: 'refs/heads/forks', sha: mainData.object.sha }),
  });
  if (!created.ok && created.status !== 422) {
    throw new Error(`could not create forks branch (${created.status})`);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  // Honeypot: real readers never see or fill this field.
  if (payload.website) {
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
    await ensureForksBranch(token, repo);

    const stamp = new Date().toISOString().slice(0, 10);
    const unique = crypto.randomUUID().slice(0, 8);
    let filename = `fork-${slugify(name)}-${unique}.yml`;
    for (let attempt = 0; attempt < 3; attempt++) {
      const existing = await github(
        token,
        repo,
        `/contents/src/content/versions/${filename}?ref=forks`,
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
        content: btoa(unescape(encodeURIComponent(content))),
        branch: 'forks',
      }),
    });
    if (!put.ok) {
      return json({ ok: false, error: 'github_write_failed', status: put.status }, 502);
    }

    let prUrl = null;
    const pr = await github(token, repo, '/pulls', {
      method: 'POST',
      body: JSON.stringify({
        title: `Poem fork by ${name}`,
        head: 'forks',
        base: 'main',
        body: [
          `A reader forked “${parentLabel || parentPoemSlug}” from the site.`,
          `Submitted by ${name} under CC BY-SA 4.0.`,
          'It is saved as a draft. Merge, then turn Draft off in Pages CMS to publish.',
        ].join('\n'),
      }),
    });
    if (pr.ok) {
      prUrl = (await pr.json()).html_url ?? null;
    }

    return json({ ok: true, filename, prUrl });
  } catch (error) {
    return json({ ok: false, error: 'server_error' }, 502);
  }
}
