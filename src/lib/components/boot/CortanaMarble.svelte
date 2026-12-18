<script lang="ts">
  // A small "Cortana-style" marble: milky white glass with vivid blue swirls
  // suspended inside it. Three color masses travel on independent paths at
  // different speeds, so the interior genuinely reshapes instead of spinning.
  // Nothing rotates; the gloss, rim, and glass stay fixed while only the
  // interior color moves. All animation is CSS, so the global reduced-motion
  // rule already neutralises it. `progress` only nudges scale. `ring` is the
  // loading fraction 0 to 1, owned entirely by BootScreen's single clock
  // (linear climb to halfway, then one sprint to full across the fade). This
  // component just draws whatever value it is given, no shaping of its own.
  let { progress = 1, ring = 0 }: { progress?: number; ring?: number } = $props();

  const RING_R = 57;
  const RING_C = 2 * Math.PI * RING_R;
  const clamped = $derived(Math.min(1, Math.max(0, ring)));

  const uid = $props.id();
  const clipId = `${uid}-clip`;
  const baseId = `${uid}-base`;
  const swirlAId = `${uid}-swirla`;
  const swirlBId = `${uid}-swirlb`;
  const swirlCId = `${uid}-swirlc`;
  const coreId = `${uid}-core`;
  const vigId = `${uid}-vig`;
  const rimId = `${uid}-rim`;
  const softId = `${uid}-soft`;
</script>

<div class="wrap" style="scale: {0.94 + progress * 0.08}">
  <span class="halo"></span>

  <svg class="marble" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <clipPath id={clipId}>
        <circle cx="50" cy="50" r="48" />
      </clipPath>

      <radialGradient id={baseId} cx="42%" cy="32%" r="78%">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="55%" stop-color="#e2edfb" />
        <stop offset="100%" stop-color="#aec6e6" />
      </radialGradient>

      <radialGradient id={swirlAId} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#0d8bf2" stop-opacity="1" />
        <stop offset="45%" stop-color="#0d8bf2" stop-opacity="0.85" />
        <stop offset="100%" stop-color="#0d8bf2" stop-opacity="0" />
      </radialGradient>

      <radialGradient id={swirlBId} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#1e2ff0" stop-opacity="1" />
        <stop offset="50%" stop-color="#1e2ff0" stop-opacity="0.85" />
        <stop offset="100%" stop-color="#1e2ff0" stop-opacity="0" />
      </radialGradient>

      <radialGradient id={swirlCId} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#00c8ff" stop-opacity="1" />
        <stop offset="40%" stop-color="#00c8ff" stop-opacity="0.95" />
        <stop offset="100%" stop-color="#00c8ff" stop-opacity="0" />
      </radialGradient>

      <radialGradient id={coreId} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#0a5cf5" stop-opacity="0.9" />
        <stop offset="55%" stop-color="#0a5cf5" stop-opacity="0.45" />
        <stop offset="100%" stop-color="#0a5cf5" stop-opacity="0" />
      </radialGradient>

      <radialGradient id={vigId} cx="50%" cy="50%" r="50%">
        <stop offset="62%" stop-color="#7d9cc4" stop-opacity="0" />
        <stop offset="100%" stop-color="#7d9cc4" stop-opacity="0.55" />
      </radialGradient>

      <linearGradient id={rimId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
        <stop offset="40%" stop-color="#cfe3f8" stop-opacity="0.35" />
        <stop offset="75%" stop-color="#8fb4dd" stop-opacity="0.5" />
        <stop offset="100%" stop-color="#7ba7d8" stop-opacity="0.8" />
      </linearGradient>

      <filter id={softId} x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="1.1" />
      </filter>
    </defs>

    <g clip-path="url(#{clipId})">
      <circle cx="50" cy="50" r="48" fill="url(#{baseId})" />
      <g filter="url(#{softId})">
        <circle class="drift-a" cx="50" cy="44" r="26" fill="url(#{swirlAId})" />
        <circle class="drift-b" cx="50" cy="58" r="24" fill="url(#{swirlBId})" />
        <circle class="drift-c" cx="50" cy="50" r="11" fill="url(#{swirlCId})" />
      </g>
      <circle class="core" cx="50" cy="50" r="17" fill="url(#{coreId})" />
      <circle cx="50" cy="50" r="48" fill="url(#{vigId})" />
      <ellipse cx="38" cy="22" rx="11" ry="5" fill="#ffffff" opacity="0.85" transform="rotate(-24 38 22)" />
      <ellipse cx="36" cy="21" rx="4.5" ry="2" fill="#ffffff" opacity="0.95" transform="rotate(-24 36 21)" />
    </g>

    <circle cx="50" cy="50" r="47.5" fill="none" stroke="url(#{rimId})" stroke-width="1.2" />

    <!-- Loading ring: dim full track plus the glowing white progress arc. -->
    <circle
      cx="50"
      cy="50"
      r={RING_R}
      fill="none"
      stroke="rgba(255,255,255,0.16)"
      stroke-width="2"
    />
    <circle
      class="ring-arc"
      cx="50"
      cy="50"
      r={RING_R}
      fill="none"
      stroke="#ffffff"
      stroke-width="2.5"
      stroke-linecap="round"
      stroke-dasharray="{RING_C * clamped} {RING_C}"
      transform="rotate(-90 50 50)"
    />
  </svg>
</div>

<style>
  .wrap {
    position: relative;
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    transition: scale 140ms linear;
  }

  .halo {
    position: absolute;
    inset: -11px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(120, 200, 255, 0.45), rgba(120, 200, 255, 0) 70%);
    filter: blur(3px);
    animation: halo-pulse 2.4s ease-in-out infinite;
    pointer-events: none;
  }

  .marble {
    position: relative;
    width: 46px;
    height: 46px;
    display: block;
    border-radius: 50%;
    overflow: visible; /* the loading ring sits outside the viewBox */
    isolation: isolate;
  }

  .ring-arc {
    filter: drop-shadow(0 0 2.5px rgba(255, 255, 255, 0.95))
      drop-shadow(0 0 7px rgba(140, 200, 255, 0.55));
  }

  .drift-a,
  .drift-b,
  .drift-c {
    transform-box: view-box;
    transform-origin: 50% 50%;
    will-change: transform, opacity;
  }

  .drift-a {
    animation: drift-a 2.1s ease-in-out infinite;
  }

  .drift-b {
    animation: drift-b 2.7s ease-in-out infinite;
  }

  .drift-c {
    animation: drift-c 1.6s ease-in-out infinite;
  }

  .core {
    transform-box: view-box;
    transform-origin: 50% 50%;
    animation: core-breathe 2.2s ease-in-out infinite;
  }

  @keyframes drift-a {
    0%,
    100% {
      transform: translate(0, -10px) scale(1);
      opacity: 0.85;
    }
    35% {
      transform: translate(14px, 6px) scale(1.25);
      opacity: 1;
    }
    70% {
      transform: translate(-13px, 8px) scale(0.82);
      opacity: 0.7;
    }
  }

  @keyframes drift-b {
    0%,
    100% {
      transform: translate(0, 11px) scale(1.1);
      opacity: 0.8;
    }
    40% {
      transform: translate(-15px, -4px) scale(0.85);
      opacity: 1;
    }
    75% {
      transform: translate(11px, -10px) scale(1.2);
      opacity: 0.9;
    }
  }

  @keyframes drift-c {
    0%,
    100% {
      transform: translate(-7px, 4px) scale(0.8);
      opacity: 0.75;
    }
    50% {
      transform: translate(9px, -8px) scale(1.3);
      opacity: 1;
    }
  }

  @keyframes core-breathe {
    0%,
    100% {
      transform: scale(0.92);
      opacity: 0.7;
    }
    50% {
      transform: scale(1.08);
      opacity: 1;
    }
  }

  @keyframes halo-pulse {
    0%,
    100% {
      opacity: 0.55;
      transform: scale(1);
    }
    50% {
      opacity: 1;
      transform: scale(1.15);
    }
  }
</style>
