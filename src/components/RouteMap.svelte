<script lang="ts">
  import { animate } from 'motion';
  import { onMount, tick } from 'svelte';
  import { seededRandom, smoothPath } from '../lib/doodle';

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
  let root: HTMLDivElement | undefined = $state(undefined);

  // Hand-drawn routes: smooth splines through jittered points along
  // each trajectory. The server render uses a fixed seed; every real
  // visit redraws them with a fresh seed, so the chart is drawn again
  // by hand each time the page loads.
  function makePaths(seed: string | number) {
    const rand = seededRandom(seed);
    const jitter = (amp: number) => (rand() - 0.5) * 2 * amp;
    const wordsPhase = rand() * Math.PI * 2;
    const systemsPhase = rand() * Math.PI * 2;
    const aboutPhase = rand() * Math.PI * 2;
    const words = smoothPath(
      Array.from({ length: 11 }, (_, i) => {
        const x = -20 + i * 68;
        return {
          x,
          y: 208 - (x + 20) * 0.105 + Math.sin((x + 20) / 150 + wordsPhase) * 14 + jitter(7),
        };
      }),
    );
    const systems = smoothPath(
      Array.from({ length: 11 }, (_, i) => {
        const x = -20 + i * 68;
        return {
          x,
          y: 104 + (x + 20) * 0.16 + Math.sin((x + 20) / 170 + systemsPhase) * 16 + jitter(7),
        };
      }),
    );
    const aboutPoints = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10;
      return {
        x: 258 + t * 322 + Math.sin(t * 5 + aboutPhase) * 10 + jitter(6),
        y: 346 - t * 318 + Math.sin(t * 7 + aboutPhase) * 8 + jitter(6),
      };
    });
    return { words, systems, about: smoothPath(aboutPoints) };
  }

  let paths = $state(makePaths('prabin-route-map'));

  function setActive(id: string | null) {
    activeId = id;
  }

  // Redraw with a fresh seed, then draw the three paths in once.
  // Skipped entirely when the visitor prefers reduced motion; the
  // finished map is also what shows with JavaScript disabled.
  onMount(async () => {
    if (!root) return;
    paths = makePaths(Math.random().toString(36).slice(2));
    await tick();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const elements = root.querySelectorAll<SVGPathElement>('path[data-route]');
    elements.forEach((path, index) => {
      animate(
        path,
        { pathLength: [0, 1] },
        { duration: 1.5, delay: index * 0.25, ease: [0.65, 0, 0.35, 1] },
      );
    });
  });
</script>

<div class="route-map" bind:this={root}>
  <!-- Decorative map art. The real navigation is the list below, so this
       SVG is hidden from assistive tech and ignores pointer input. -->
  <svg class="map-art" viewBox="0 0 640 340" aria-hidden="true" focusable="false">
    <path
      data-route="words"
      class:active={activeId === 'words'}
      class:dim={activeId !== null && activeId !== 'words'}
      d={paths.words}
      fill="none"
      stroke="#D47B60"
      stroke-width="3"
      stroke-linecap="round"
    />
    <path
      data-route="systems"
      class:active={activeId === 'systems'}
      class:dim={activeId !== null && activeId !== 'systems'}
      d={paths.systems}
      fill="none"
      stroke="#8EA9A2"
      stroke-width="3"
      stroke-linecap="round"
    />
    <path
      data-route="about"
      class:active={activeId === 'about'}
      class:dim={activeId !== null && activeId !== 'about'}
      d={paths.about}
      fill="none"
      stroke="#C7A56C"
      stroke-width="3"
      stroke-linecap="round"
    />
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

  .map-art path {
    transition:
      stroke-width 180ms ease,
      opacity 180ms ease;
  }

  .map-art path.active {
    stroke-width: 6;
  }

  .map-art path.dim {
    opacity: 0.35;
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

  /* Mobile: the map becomes a compact vertical route list, no map art. */
  @media (max-width: 47.999rem) {
    .map-art {
      display: none;
    }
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
