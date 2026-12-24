// Cloudflare Pages Function middleware: locks the owner studio.
//
// Every request for /studio (and anything under it) must present HTTP
// Basic credentials: username "studio", password from the
// STUDIO_PASSWORD secret set in Cloudflare (Pages project, Settings,
// Environment variables). If the secret is not set, the studio stays
// locked with 503 instead of being accidentally public. This runs on
// Cloudflare only; local `astro preview` does not execute Functions,
// so the lock applies on the deployed site, which is the point.
//
// The public site is unaffected: all other paths pass straight through.

function timingSafeEqual(a, b) {
  const encoder = new TextEncoder();
  const bytesA = encoder.encode(a);
  const bytesB = encoder.encode(b);
  let diff = bytesA.length ^ bytesB.length;
  const len = Math.max(bytesA.length, bytesB.length);
  for (let i = 0; i < len; i++) {
    diff |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0);
  }
  return diff === 0;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const isStudio = url.pathname === '/studio' || url.pathname.startsWith('/studio/');
  if (!isStudio) {
    return next();
  }

  const password = env.STUDIO_PASSWORD;
  if (!password) {
    return new Response(
      'The owner studio is locked. Set the STUDIO_PASSWORD secret in Cloudflare to unlock it.',
      { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } },
    );
  }

  const header = request.headers.get('Authorization') ?? '';
  if (header.startsWith('Basic ')) {
    let decoded = '';
    try {
      decoded = atob(header.slice(6).trim());
    } catch {
      decoded = '';
    }
    const separator = decoded.indexOf(':');
    const user = separator >= 0 ? decoded.slice(0, separator) : '';
    const pass = separator >= 0 ? decoded.slice(separator + 1) : '';
    if (user === 'studio' && timingSafeEqual(pass, String(password))) {
      return next();
    }
  }

  return new Response('Authentication required', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Owner studio", charset="UTF-8"',
      'content-type': 'text/plain; charset=utf-8',
    },
  });
}
