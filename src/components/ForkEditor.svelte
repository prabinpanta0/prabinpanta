<script lang="ts">
  import { tick } from 'svelte';
  import Bird from '@lucide/svelte/icons/bird';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Copy from '@lucide/svelte/icons/copy';
  import Check from '@lucide/svelte/icons/check';
  import Mail from '@lucide/svelte/icons/mail';
  import X from '@lucide/svelte/icons/x';
  import Eye from '@lucide/svelte/icons/eye';
  import { diffLines, diffCounts, highlightedHtml } from '../lib/diff';

  interface Props {
    /** Display label of the parent poem/version being forked. */
    parentLabel: string;
    /** Author of the parent (Prabin Panta for originals). */
    parentAuthor: string;
    /** Slug of the root poem this fork ultimately comes from. */
    parentPoemSlug: string;
    /** Slug of the parent version, when forked from a version. */
    parentVersionSlug?: string;
    /** Exact parent body text, offered as the starting copy. */
    parentBody: string;
    /** Pre-highlighted HTML for version pages, shown when not editing. */
    displayHtml?: string;
    /** Fallback email address, shown in the email option. */
    recipientEmail: string;
  }

  let {
    parentLabel,
    parentAuthor,
    parentPoemSlug,
    parentVersionSlug,
    parentBody,
    displayHtml,
    recipientEmail,
  }: Props = $props();

  const editingMadeFrom = parentVersionSlug
    ? `a version by ${parentAuthor}`
    : `${parentAuthor}’s poem`;

  let editing = $state(false);
  let showDiff = $state(false);
  let name = $state('');
  let email = $state('');
  let website = $state('');
  let text = $state(parentBody);
  let agreed = $state(false);
  let status = $state('');
  let statusKind = $state<'' | 'error' | 'success'>('');
  let sending = $state(false);
  let sent = $state(false);
  let copied = $state(false);
  let websiteHoneypot = $state('');
  let textareaEl: HTMLTextAreaElement | undefined = $state(undefined);

  const canSend = $derived(
    name.trim().length > 0 && agreed && text.trim().length > 0 && !sending && !sent,
  );

  const diffSegments = $derived(showDiff ? diffLines(parentBody, text) : []);
  const counts = $derived(diffCounts(diffSegments));

  const mailtoHref = $derived.by(() => {
    const subject = `Poem version of “${parentLabel}”: by ${name.trim() || '(your signature)'}`;
    const body = [
      `Signature: ${name.trim() || '(your signature)'}`,
      email.trim() ? `Email: ${email.trim()}` : null,
      website.trim() ? `Website or socials: ${website.trim()}` : null,
      `Forked from: ${parentLabel} (poem ${parentPoemSlug}${parentVersionSlug ? `, version ${parentVersionSlug}` : ''}, by ${parentAuthor})`,
      'Licence: CC BY-SA 4.0, credited to me and to earlier authors.',
      '',
      text,
    ]
      .filter((line) => line !== null)
      .join('\n');
    return `mailto:${recipientEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  function adjustHeight(el: HTMLTextAreaElement) {
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }

  async function startEditing() {
    editing = true;
    showDiff = false;
    sent = false;
    copied = false;
    status = '';
    statusKind = '';
    await tick();
    if (textareaEl) {
      adjustHeight(textareaEl);
      textareaEl.focus();
    }
  }

  function stopEditing() {
    editing = false;
    showDiff = false;
    status = '';
    statusKind = '';
  }

  async function submitFork() {
    if (!canSend) return;
    sending = true;
    status = 'Sending your version by pigeon…';
    statusKind = '';
    try {
      const res = await fetch('/api/fork', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          website: website.trim(),
          body: text,
          parentPoemSlug,
          parentVersionSlug: parentVersionSlug ?? '',
          parentLabel,
          websiteHoneypot,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        sent = true;
        status = 'Sent. Thank you. It will appear here only after Prabin approves it.';
        statusKind = 'success';
      } else if (data.error === 'not_configured') {
        status =
          'Direct sending is not switched on for this site yet. Use Copy or Email below instead.';
        statusKind = 'error';
      } else {
        status = 'Sending failed just now. Use Copy or Email below instead.';
        statusKind = 'error';
      }
    } catch {
      status = 'Sending failed just now. Use Copy or Email below instead.';
      statusKind = 'error';
    } finally {
      sending = false;
    }
  }

  async function copyVersion() {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
      status = 'Copied. Paste your version into an email to the address above.';
      statusKind = 'success';
    } catch {
      textareaEl?.focus();
      textareaEl?.select();
      status = 'Select the text above and copy it, then paste it into an email.';
      statusKind = 'error';
    }
  }
</script>

<div class="reader-editor" id="make-it-yours">
  {#if editing}
    <p class="edit-note">
      <span class="edit-note-icon" aria-hidden="true"><Pencil size={16} /></span>
      You are editing a copy of {editingMadeFrom}. The text on this page stays exactly
      as written.
    </p>

    {#if showDiff}
      <p class="poem-text serif" aria-label="Preview of your changes">{@html highlightedHtml(diffSegments)}</p>
      <p class="diff-summary">
        Highlighted lines are new or changed: {counts.added} added, {counts.removed} removed.
        Removing a line here never removes it from the original page.
      </p>
    {:else}
      <label class="visually-hidden" for="fork-body-{parentPoemSlug}"
        >Your version of “{parentLabel}”</label
      >
      <textarea
        id="fork-body-{parentPoemSlug}"
        class="poem-text serif editor-text"
        name="body"
        rows="10"
        bind:value={text}
        bind:this={textareaEl}
        oninput={(event) => adjustHeight(event.currentTarget)}
      ></textarea>
    {/if}

    <svg class="edit-underline" viewBox="0 0 800 14" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 7 C60 3 120 11 180 6 C240 2 300 10 360 6 C420 3 480 11 540 6 C600 2 660 10 720 6 C750 4 775 7 800 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
    </svg>

    <div class="edit-fields">
      <div class="field">
        <label for="fork-name-{parentPoemSlug}">Signature</label>
        <p class="field-hint">The name shown as credit if your version is published.</p>
        <input
          id="fork-name-{parentPoemSlug}"
          name="name"
          type="text"
          autocomplete="name"
          bind:value={name}
          placeholder="Sam Reader…"
        />
      </div>
      <div class="field-row">
        <div class="field">
          <label for="fork-email-{parentPoemSlug}">Email (optional)</label>
          <input
            id="fork-email-{parentPoemSlug}"
            name="email"
            type="email"
            autocomplete="email"
            inputmode="email"
            bind:value={email}
            placeholder="name@example.com…"
          />
        </div>
        <div class="field">
          <label for="fork-website-{parentPoemSlug}">Website or socials (optional)</label>
          <input
            id="fork-website-{parentPoemSlug}"
            name="website-field"
            type="text"
            autocomplete="url"
            inputmode="url"
            bind:value={website}
            placeholder="@handle or https://…"
          />
        </div>
      </div>
      <div class="field check-field">
        <input id="fork-agree-{parentPoemSlug}" name="agree" type="checkbox" bind:checked={agreed} />
        <label for="fork-agree-{parentPoemSlug}">
          Share if published: my version under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC&nbsp;BY-SA&nbsp;4.0</a>,
          credited to me and earlier authors.
        </label>
      </div>
    </div>

    <div class="honeypot" aria-hidden="true">
      <label for="fork-honeypot-{parentPoemSlug}">Leave this field empty</label>
      <input
        id="fork-honeypot-{parentPoemSlug}"
        name="website"
        type="text"
        tabindex="-1"
        autocomplete="off"
        bind:value={websiteHoneypot}
      />
    </div>

    <div class="fork-actions">
      <button
        type="button"
        class="pigeon-btn"
        class:sent-fly={sent}
        disabled={!canSend}
        onclick={submitFork}
        title="Saves your version as a draft for Prabin's review. It goes live only if approved."
      >
        {#if sent}
          <Check size={19} aria-hidden="true" /> Sent for review
        {:else}
          <Bird size={20} aria-hidden="true" /> {sending ? 'Sending…' : 'Send my version'}
        {/if}
      </button>
      <button
        type="button"
        class="ghost-btn"
        onclick={() => (showDiff = !showDiff)}
        title="Preview your edits highlighted against the original, without sending anything."
      >
        {#if showDiff}
          <Pencil size={15} aria-hidden="true" /> Back to editing
        {:else}
          <Eye size={15} aria-hidden="true" /> See what changed
        {/if}
      </button>
      <button
        type="button"
        class="ghost-btn"
        onclick={copyVersion}
        title="Copies your edited text so you can paste it into any email yourself."
      >
        {#if copied}
          <Check size={15} aria-hidden="true" /> Copied
        {:else}
          <Copy size={15} aria-hidden="true" /> Copy text
        {/if}
      </button>
      <a
        class="ghost-btn"
        href={mailtoHref}
        title="Opens your email app with your version filled in, addressed to the site owner."
      >
        <Mail size={15} aria-hidden="true" /> Email instead
      </a>
      <button
        type="button"
        class="ghost-btn"
        onclick={stopEditing}
        title="Throws away this copy and returns to reading the original. Nothing was sent."
      >
        <X size={15} aria-hidden="true" /> Back to reading
      </button>
    </div>

    <p class="fork-explainer">
      Send saves a draft for review on the site. Copy and Email are backups if
      sending is unavailable. Back to reading discards this edit.
    </p>
    <p
      class="fork-status"
      class:error={statusKind === 'error'}
      class:success={statusKind === 'success'}
      role={statusKind === 'error' ? 'alert' : undefined}
      aria-live="polite"
    >
      {status}
    </p>
  {:else}
    {#if displayHtml}
      <p class="poem-text serif">{@html displayHtml}</p>
    {:else}
      <p class="poem-text serif">{parentBody}</p>
    {/if}
    <div class="reader-actions">
      <button type="button" class="edit-btn" onclick={startEditing}>
        <Pencil size={16} aria-hidden="true" /> Make it yours
      </button>
      <span class="reader-hint">Edit a copy right here. Nothing changes unless Prabin approves your version.</span>
    </div>
  {/if}
</div>

<style>
  .reader-editor {
    min-width: 0;
  }

  .edit-note {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    margin: 0 0 1rem;
    color: var(--muted);
    font-size: 0.95rem;
    text-wrap: pretty;
  }

  .edit-note-icon {
    display: inline-flex;
    flex: none;
    transform: translateY(2px);
    color: var(--words);
  }

  /* The editor is the poem surface itself: no box, no internal scroll.
     It grows with the text so editing reads exactly like reading. */
  .editor-text {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--fg);
    resize: none;
    overflow: hidden;
  }

  .editor-text:focus-visible {
    outline: none;
  }

  .edit-underline {
    display: block;
    width: 100%;
    height: 0.8rem;
    margin-top: 0.6rem;
    color: var(--words);
    opacity: 0.55;
    transition: opacity 160ms ease, color 160ms ease;
  }

  .reader-editor:focus-within .edit-underline {
    color: var(--fg);
    opacity: 1;
  }

  .diff-summary {
    margin: 1rem 0 0;
    color: var(--muted);
    font-size: 0.95rem;
    text-wrap: pretty;
  }

  .edit-fields {
    display: grid;
    gap: 1.1rem;
    margin-top: 1.6rem;
    max-width: 38rem;
  }

  .field-row {
    display: grid;
    gap: 1.1rem;
  }

  .field {
    min-width: 0;
  }

  .field label {
    display: block;
    margin-bottom: 0.3rem;
    font-weight: 500;
  }

  .field-hint {
    margin: 0 0 0.5rem;
    color: var(--muted);
    font-size: 0.9rem;
  }

  input[type='text'],
  input[type='email'] {
    width: 100%;
    min-height: 2.75rem;
    padding: 0.6rem 0.75rem;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--surface);
    color: var(--fg);
    font: inherit;
  }

  .check-field {
    display: flex;
    gap: 0.6rem;
    align-items: flex-start;
    max-width: 34rem;
  }

  .check-field input {
    flex: none;
    width: 1.3rem;
    height: 1.3rem;
    margin-top: 0.15rem;
    accent-color: var(--words);
  }

  .check-field label {
    margin-bottom: 0;
    font-weight: 400;
  }

  .honeypot {
    position: absolute;
    left: -9999px;
    top: auto;
    width: 1px;
    height: 1px;
    overflow: hidden;
  }

  .reader-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem 1.1rem;
    margin-top: 1.4rem;
  }

  .edit-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding: 0.5rem 1rem;
    border: 1.5px solid var(--fg);
    border-radius: 255px 15px 225px 15px / 15px 225px 15px 255px;
    background: transparent;
    color: var(--fg);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
    transform: rotate(-1deg);
    transition: transform 160ms ease, background-color 160ms ease;
  }

  .edit-btn:hover {
    background: var(--surface);
    transform: rotate(0deg);
  }

  .reader-hint {
    color: var(--muted);
    font-size: 0.92rem;
  }

  .fork-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem 1.1rem;
    margin-top: 1.4rem;
  }

  .pigeon-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    min-height: 3rem;
    padding: 0.65rem 1.3rem;
    border: 2px solid var(--fg);
    border-radius: 255px 15px 225px 15px / 15px 225px 15px 255px;
    background: var(--words);
    color: #151b1b;
    font: inherit;
    font-size: 1.02rem;
    font-weight: 700;
    cursor: pointer;
    box-shadow: 3px 3px 0 var(--fg);
    transform: rotate(-1deg);
    transition: transform 160ms ease, box-shadow 160ms ease, opacity 160ms ease;
  }

  .pigeon-btn:hover:not(:disabled) {
    transform: rotate(0deg) translate(1px, 1px);
    box-shadow: 2px 2px 0 var(--fg);
  }

  .pigeon-btn:disabled {
    opacity: 0.55;
    box-shadow: none;
    cursor: not-allowed;
  }

  .pigeon-btn.sent-fly {
    animation: pigeon-fly 0.9s ease;
  }

  @keyframes pigeon-fly {
    0% {
      transform: rotate(-1deg) translate(0, 0);
    }
    40% {
      transform: rotate(2deg) translate(7px, -7px);
    }
    100% {
      transform: rotate(-1deg) translate(0, 0);
    }
  }

  .ghost-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    min-height: 2.75rem;
    padding: 0.4rem 0.25rem;
    border: 0;
    background: transparent;
    color: var(--muted);
    font: inherit;
    font-size: 0.94rem;
    font-weight: 500;
    cursor: pointer;
    text-decoration: none;
  }

  .ghost-btn:hover {
    color: var(--fg);
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 0.18em;
  }

  .fork-explainer {
    margin: 0.9rem 0 0;
    color: var(--muted);
    font-size: 0.9rem;
    max-width: 36rem;
    text-wrap: pretty;
  }

  .fork-status {
    min-height: 1.65em;
    margin: 0.4rem 0 0;
    color: var(--muted);
    font-size: 0.95rem;
  }

  .fork-status.error {
    color: var(--danger);
    font-weight: 600;
  }

  .fork-status.success {
    color: var(--success);
    font-weight: 600;
  }

  @media (min-width: 40rem) {
    .field-row {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
