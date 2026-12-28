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

  interface NetLink {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }

  interface NetNode {
    x: number;
    y: number;
    r: number;
  }

  interface Ring {
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    tilt: number;
  }

  // Hand-drawn routes plus a loose field of lines and nodes around them,
  // like a chart someone sketched: paths, a net of connections, contour
  // rings, and junction dots. The server render uses a fixed seed; every
  // real visit redraws with a fresh seed.
  function makeMap(seed: string | number) {
    const rand = seededRandom(seed);
    const jitter = (amp: number) => (rand() - 0.5) * 2 * amp;
    const wordsPhase = rand() * Math.PI * 2;
    const systemsPhase = rand() * Math.PI * 2;
    const aboutPhase = rand() * Math.PI * 2;

    const wordsPoints = Array.from({ length: 11 }, (_, i) => {
      const x = -20 + i * 68;
      return {
        x,
        y: 208 - (x + 20) * 0.105 + Math.sin((x + 20) / 150 + wordsPhase) * 14 + jitter(7),
      };
    });
    const systemsPoints = Array.from({ length: 11 }, (_, i) => {
      const x = -20 + i * 68;
      return {
        x,
        y: 104 + (x + 20) * 0.16 + Math.sin((x + 20) / 170 + systemsPhase) * 16 + jitter(7),
      };
    });
    const aboutPoints = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10;
      return {
        x: 258 + t * 322 + Math.sin(t * 5 + aboutPhase) * 10 + jitter(6),
        y: 346 - t * 318 + Math.sin(t * 7 + aboutPhase) * 8 + jitter(6),
      };
    });

    const words = smoothPath(wordsPoints);
    const systems = smoothPath(systemsPoints);
    const about = smoothPath(aboutPoints);

    // A net: scattered points joined to their near neighbours.
    const netPoints = Array.from({ length: 24 }, () => ({
      x: 20 + rand() * 600,
      y: 24 + rand() * 292,
    }));
    const netLinks: NetLink[] = [];
    for (let i = 0; i < netPoints.length; i++) {
      let links = 0;
      for (let j = i + 1; j < netPoints.length && links < 2; j++) {
        const a = netPoints[i];
        const b = netPoints[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist > 40 && dist < 150) {
          netLinks.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
          links++;
        }
      }
    }

    // Junction dots along the routes and at some net points.
    const routeNodes: NetNode[] = [...wordsPoints, ...systemsPoints, ...aboutPoints]
      .filter((_, index) => index % 2 === 0)
      .map((point) => ({
        x: point.x + jitter(3),
        y: point.y + jitter(3),
        r: 1.6 + rand() * 1.8,
      }));
    const netNodes: NetNode[] = netPoints
      .filter((_, index) => index % 3 === 0)
      .map((point) => ({ x: point.x, y: point.y, r: 1 + rand() * 1.6 }));

    // Loose contour rings that the lines pass through.
    const rings: Ring[] = Array.from({ length: 4 }, () => ({
      cx: 90 + rand() * 460,
      cy: 60 + rand() * 220,
      rx: 46 + rand() * 90,
      ry: 22 + rand() * 48,
      tilt: -40 + rand() * 80,
    }));

    return {
      words,
      systems,
      about,
      netLinks,
      routeNodes,
      netNodes,
      rings,
    };
  }

  let map = $state(makeMap('prabin-route-map'));

  function setActive(id: string | null) {
    activeId = id;
  }

  // Redraw with a fresh seed, then draw the three routes in once.
  // Skipped entirely when the visitor prefers reduced motion; the
  // finished map is also what shows with JavaScript disabled.
  onMount(async () => {
    if (!root) return;
    map = makeMap(Math.random().toString(36).slice(2));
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
    <g class="net">
      {#each map.rings as ring}
        <ellipse
          cx={ring.cx}
          cy={ring.cy}
          rx={ring.rx}
          ry={ring.ry}
          transform={`rotate(${ring.tilt} ${ring.cx} ${ring.cy})`}
          fill="none"
          stroke="currentColor"
          stroke-width="1"
          stroke-dasharray="3 7"
        />
      {/each}
      {#each map.netLinks as link}
        <line
          x1={link.x1}
          y1={link.y1}
          x2={link.x2}
          y2={link.y2}
          stroke="currentColor"
          stroke-width="1"
        />
      {/each}
      {#each map.netNodes as node}
        <circle cx={node.x} cy={node.y} r={node.r} fill="currentColor" opacity="0.55" />
      {/each}
    </g>

    <path
      data-route="words"
      class:active={activeId === 'words'}
      class:dim={activeId !== null && activeId !== 'words'}
      d={map.words}
      fill="none"
      stroke="#D47B60"
      stroke-width="3"
      stroke-linecap="round"
    />
    <path
      data-route="systems"
      class:active={activeId === 'systems'}
      class:dim={activeId !== null && activeId !== 'systems'}
      d={map.systems}
      fill="none"
      stroke="#8EA9A2"
      stroke-width="3"
      stroke-linecap="round"
    />
    <path
      data-route="about"
      class:active={activeId === 'about'}
      class:dim={activeId !== null && activeId !== 'about'}
      d={map.about}
      fill="none"
      stroke="#C7A56C"
      stroke-width="3"
      stroke-linecap="round"
    />

    <g class="nodes">
      {#each map.routeNodes as node}
        <circle cx={node.x} cy={node.y} r={node.r} fill="#151B1B" stroke="currentColor" stroke-width="1.2" />
      {/each}
    </g>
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
    color: var(--muted);
  }

  .map-art .net line,
  .map-art .net ellipse {
    opacity: 0.22;
  }

  .map-art .nodes circle {
    opacity: 0.9;
    transition: opacity 180ms ease;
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
