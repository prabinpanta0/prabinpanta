<script lang="ts">
  // The component owns its hover/focus state. Callers pass route data only;
  // there are no boolean behaviour props to proliferate.
  export interface Route {
    id: string;
    label: string;
    description: string;
    href: string;
    color: string;
  }

  let { routes }: { routes: Route[] } = $props();

  let activeId = $state<string | null>(null);

  function setActive(id: string | null) {
    activeId = id;
  }

  const dim = (id: string) => activeId !== null && activeId !== id;
</script>

<div class="route-map">
  <!-- Hero illustration: an ink-blob poet and a little computer talking
       through tin cans, words travelling one way and code the other.
       Decorative next to the real navigation list below it, so it is
       hidden from assistive tech. Hovering a route dims the other
       characters. Animation respects prefers-reduced-motion. -->
  <svg class="map-art" viewBox="0 0 660 340" aria-hidden="true" focusable="false">
    <style>
      .h-ink { stroke: var(--muted); stroke-width: 3; fill: none; stroke-linecap: round; stroke-linejoin: round; }
      .h-face { stroke: #0F141C; stroke-width: 3.5; fill: none; stroke-linecap: round; }
      .h-dot { fill: #0F141C; }
      .h-word { font: italic 20px Literata, Georgia, serif; fill: #FF6B4A; text-anchor: middle; }
      .h-code { font: 600 18px ui-monospace, monospace; fill: #3DBFB2; text-anchor: middle; }
      .h-bob { animation: h-bob 3s ease-in-out infinite; }
      .h-late { animation-delay: -1.5s; }
      .h-eye { animation: h-blink 4s infinite; transform-box: fill-box; transform-origin: center; }
      .h-dim { transition: opacity 180ms ease; }
      .h-dim.dim { opacity: 0.3; }
      @keyframes h-bob { 50% { transform: translateY(-6px); } }
      @keyframes h-blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.1); } }
      @media (prefers-reduced-motion: reduce) {
        .h-bob, .h-eye { animation: none; }
        .h-move { display: none; }
      }
    </style>
    <path
      class="h-dim {dim('about') ? 'dim' : ''}"
      d="M196 214 C 250 320, 410 320, 464 214"
      fill="none"
      stroke="#93A7EA"
      stroke-width="3"
    />
    <path class="h-ink" d="M40 290 Q180 280 300 292 T620 288" opacity=".5" />

    <!-- poet: ink blob -->
    <g class="h-bob h-dim {dim('words') ? 'dim' : ''}">
      <path fill="#FF6B4A" d="M70 210C62 150 92 108 138 112C186 106 214 146 204 196C222 240 196 282 162 270C150 296 122 290 116 272C86 290 54 262 70 210Z" />
      <circle class="h-dot h-eye" cx="122" cy="166" r="8" /><circle class="h-dot h-eye" cx="164" cy="164" r="8" />
      <path class="h-face" d="M130 192Q146 210 164 190" />
      <!-- quill -->
      <path fill="#93A7EA" d="M84 122C40 108 30 66 36 40C70 52 104 82 100 122Z" />
      <path class="h-face" d="M44 54L106 142" />
      <!-- can -->
      <path fill="#93A7EA" d="M168 200L198 194L206 232L176 238Z" />
      <path class="h-face" d="M174 212l29-6M176 224l29-6" />
    </g>

    <!-- coder: little computer -->
    <g class="h-bob h-late h-dim {dim('systems') ? 'dim' : ''}">
      <rect x="462" y="118" width="142" height="116" rx="22" fill="#3DBFB2" />
      <rect x="478" y="134" width="110" height="80" rx="12" fill="#CEEFEC" />
      <circle class="h-dot h-eye" cx="514" cy="164" r="8" /><circle class="h-dot h-eye" cx="554" cy="164" r="8" />
      <path class="h-face" d="M520 188Q534 202 548 188" />
      <path class="h-ink" d="M533 118V92M506 234l-10 40M558 234l12 40M482 276h16M568 276h16" />
      <circle cx="533" cy="86" r="8" fill="#FF6B4A" />
      <path fill="#93A7EA" d="M492 200L462 194L454 232L484 238Z" />
      <path class="h-face" d="M486 212l-29-6M484 224l-29-6" />
    </g>

    <g class="h-move">
      <animateMotion dur="6s" begin="-0s" repeatCount="indefinite" path="M196 214 C 250 320, 410 320, 464 214" />
      <text class="h-word" y="-10">moon<animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.08;.45;.55;1" dur="6s" begin="-0s" repeatCount="indefinite" /></text>
      <text class="h-code" y="-10" opacity="0">{'{ }'}<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.45;.55;.92;1" dur="6s" begin="-0s" repeatCount="indefinite" /></text>
    </g>
    <g class="h-move">
      <animateMotion dur="6s" begin="-2s" repeatCount="indefinite" path="M196 214 C 250 320, 410 320, 464 214" />
      <text class="h-word" y="-10">love<animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.08;.45;.55;1" dur="6s" begin="-2s" repeatCount="indefinite" /></text>
      <text class="h-code" y="-10" opacity="0">0 1<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.45;.55;.92;1" dur="6s" begin="-2s" repeatCount="indefinite" /></text>
    </g>
    <g class="h-move">
      <animateMotion dur="6s" begin="-4s" repeatCount="indefinite" path="M196 214 C 250 320, 410 320, 464 214" />
      <text class="h-word" y="-10">once<animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.08;.45;.55;1" dur="6s" begin="-4s" repeatCount="indefinite" /></text>
      <text class="h-code" y="-10" opacity="0"></text>
    </g>

    <!-- paper plane and sparks -->
    <g class="h-bob h-dim {dim('about') ? 'dim' : ''}">
      <path class="h-ink" d="M292 92L372 62L340 128L326 104Z M326 104L372 62" />
      <path class="h-ink" d="M214 120q30 22 70-14" stroke-dasharray="2 10" />
    </g>
    <path class="h-ink" d="M250 50v18M241 59h18M430 92v14M423 99h14M620 70v18M611 79h18" />
  </svg>

  <nav aria-label="Site sections">
    <ul class="route-list">
      {#each routes as route (route.id)}
        <li>
          <a
            href={route.href}
            style="--route: {route.color}"
            onmouseenter={() => setActive(route.id)}
            onmouseleave={() => setActive(null)}
            onfocus={() => setActive(route.id)}
            onblur={() => setActive(null)}
          >
            <span class="route-name">{route.label}</span>
            <span class="route-desc">{route.description}</span>
          </a>
        </li>
      {/each}
    </ul>
  </nav>
</div>

<style>
  .route-map {
    min-width: 0;
  }

  .map-art {
    display: block;
    width: 100%;
    height: auto;
  }

  .route-list {
    display: grid;
    gap: 0.5rem;
    margin: 0.75rem 0 0;
    padding: 0;
    list-style: none;
  }

  .route-list a {
    display: block;
    min-height: 2.75rem;
    padding: 0.65rem 0.75rem 0.65rem 1rem;
    border-left: 4px solid var(--route);
    text-decoration: none;
  }

  .route-list a:hover {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 0.18em;
  }

  .route-name {
    display: block;
    font-family: 'Literata', Georgia, 'Times New Roman', serif;
    font-size: 1.45rem;
    font-weight: 600;
    line-height: 1.25;
  }

  .route-desc {
    display: block;
    margin-top: 0.15rem;
    color: var(--muted);
    font-size: 0.95rem;
  }

  @media (min-width: 48rem) {
    .route-list {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
    }

    .route-list a {
      border-left: none;
      border-top: 4px solid var(--route);
      padding: 0.8rem 0.25rem 0.65rem;
    }
  }
</style>
