/* ============================================================
   BIRTHDAY EXPERIENCE — INTERACTIONS + GSAP CINEMATIC ENGINE
   Step order:
     0  Envelope (tap seal → opens, then auto-advances)
     1  Happy Birthday Wish Card
     2  Our Little Album (carousel)
     3  Three Wishes (bouquet — button appears after all 3 picked)
     4  Mini Birthday Card (happy birthday ♡ + READ MY LETTER)
     5  The Letter (sign-off + START AGAIN)

   Every screen swap now runs through GSAP timelines:
     1) the current stage's content exits — fade out, lift up 15px,
        scale to 0.98, power2.inOut, ~0.6s
     2) screens swap (.is-active toggles)
     3) the new stage's pieces stagger in — heading, image/gif,
        paragraph, extra text, buttons — each starting at
        opacity 0 / y:30 / scale:0.98 and easing to full opacity
        with power3.out over ~0.9-1.1s, with small overlapping
        delays so it never feels mechanical.

   Reusable entry point: call showSection(index) from anywhere.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------
     0) AMBIENT BACKGROUND — slow floating gradient blobs
  ---------------------------------------------------------- */
  const blobs = gsap.utils.toArray('.ambient-blob');
  if (!reduceMotion) {
    blobs.forEach((blob, i) => {
      const dx = gsap.utils.random(-60, 60);
      const dy = gsap.utils.random(-50, 50);
      const dur = gsap.utils.random(16, 26);
      gsap.to(blob, {
        x: dx, y: dy,
        scale: gsap.utils.random(1, 1.15),
        opacity: '-=0.12',
        duration: dur,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        delay: i * 0.6
      });
    });
  }

  /* ----------------------------------------------------------
     0-B) FALLING PARTICLES — petals & leaves drifting through
     the background. Purely cosmetic; never touches UI layers.
  ---------------------------------------------------------- */
  const particleLayer = document.getElementById('particle-layer');
  const PARTICLE_IMAGES = [
    'assets/petals.png',
    'assets/leaf.png',
    'assets/daisy.png',
    'assets/cherry-blossom.png',
    'assets/dahlia.png',
    'assets/mexican-aster.png'
  ];
  const MAX_PARTICLES = 32;
  const SPAWN_INTERVAL = 850;
  let activeParticles = 0;

  function createHeartSVG(size, color) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.style.overflow = 'visible';
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'M12 21C12 21 3 13.5 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 5.5-9 13-9 13z');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', color);
    path.setAttribute('stroke-width', '0.8');
    path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path);
    return svg;
  }

  const HEART_COLORS = ['#e8689a', '#f0a0c0', '#d94f86', '#f6b6cd', '#c87090'];

  function spawnParticle() {
    if (!particleLayer || reduceMotion) return;
    if (activeParticles >= MAX_PARTICLES) return;

    // ~25% hearts, ~75% random image (petals, leaf, daisy, cherry-blossom, dahlia, mexican-aster)
    const roll = Math.random();
    let el;
    const size = 11 + Math.random() * 8;

    if (roll < 0.25) {
      // outlined heart SVG
      const color = HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)];
      el = createHeartSVG(size, color);
      el.className.baseVal = 'falling-particle';
    } else {
      el = document.createElement('img');
      el.src = PARTICLE_IMAGES[Math.floor(Math.random() * PARTICLE_IMAGES.length)];
      el.className = 'falling-particle';
      el.draggable = false;
      el.style.width  = size + 'px';
      el.style.height = size + 'px';
    }

    const opacity = 0.3 + Math.random() * 0.38;

    // Bias X spawn toward the sides of the card.
    // Card is max 600px wide, centred. We split into three zones:
    //   left side  (0  → cardLeft)      — 45% of spawns
    //   right side (cardRight → vw)     — 45% of spawns
    //   behind card (cardLeft → right)  — 10% of spawns (peek through glass)
    const vw       = window.innerWidth;
    const cardW    = Math.min(600, vw * 0.88);   // matches max-width + padding
    const cardLeft = (vw - cardW) / 2;
    const cardRight= cardLeft + cardW;

    let startX;
    const zone = Math.random();
    if (zone < 0.45) {
      // left side — spread from edge to just past card edge (a few overlap)
      startX = Math.random() * (cardLeft + 30) - 10;
    } else if (zone < 0.90) {
      // right side
      startX = cardRight - 30 + Math.random() * (vw - cardRight + 40);
    } else {
      // small fraction falls behind the card (shows through frosted glass)
      startX = cardLeft + Math.random() * cardW;
    }

    gsap.set(el, { x: startX, y: -size - 10, opacity: 0, rotation: Math.random() * 360 });
    particleLayer.appendChild(el);
    activeParticles++;

    const fallDuration = 8 + Math.random() * 8;
    const driftX = (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 50);
    const rotateEnd = (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 360);

    const tl = gsap.timeline({
      onComplete: () => {
        el.remove();
        activeParticles = Math.max(0, activeParticles - 1);
      }
    });

    tl.to(el, { opacity, duration: 0.8, ease: 'none' }, 0)
      .to(el, {
        y: window.innerHeight + size + 40,
        x: `+=${driftX}`,
        rotation: rotateEnd,
        duration: fallDuration,
        ease: 'none'
      }, 0)
      .to(el, {
        x: `-=${driftX * 0.5}`,
        duration: fallDuration * 0.5,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: 1
      }, fallDuration * 0.15)
      .to(el, { opacity: 0, duration: fallDuration * 0.15, ease: 'none' }, fallDuration * 0.85);
  }

  // Stagger the initial burst so they don't all appear at once
  if (!reduceMotion && particleLayer) {
    for (let i = 0; i < 14; i++) {
      gsap.delayedCall(i * 0.35, spawnParticle);
    }
    // Keep spawning indefinitely
    gsap.ticker.add(() => {
      // Throttle via a simple interval equivalent on the ticker
    });
    setInterval(spawnParticle, SPAWN_INTERVAL);
  }

  /* ==========================================================
     1) CINEMATIC REVEAL ENGINE (GSAP)
     Finds a stage's "content pieces" in DOM order (label →
     heading → subheading → image → paragraph → button, which
     already matches this markup), then staggers a fade-up-in
     for every one of them with overlapping organic delays.
  ---------------------------------------------------------- */

  const STAGE_SELECTOR = '.envelope-stage, .wish-stage, .album-stage, .bouquet-stage, .mini-card-stage, .letter-outer';

  function getStage(screen) {
    return screen.querySelector(STAGE_SELECTOR);
  }

  // Flattens a stage into its meaningful content pieces. If a
  // direct child is a `.card`, we reveal the card's own children
  // instead of the card as a single block, so every line inside
  // the card gets its own staggered entrance too.
  function getRevealItems(stage) {
    const items = [];
    Array.from(stage.children).forEach(child => {
      if (child.classList.contains('card')) {
        // The card wrapper itself (e.g. .hb-card) still carries a
        // CSS opacity:0 starting state — clear it immediately since
        // only its children are individually animated below.
        gsap.set(child, { opacity: 1 });
        Array.from(child.children).forEach(grandchild => items.push(grandchild));
      } else {
        items.push(child);
      }
    });
    // Skip anything intentionally hidden right now (e.g. the
    // bouquet's "read my letter" button, gated behind picking
    // all three flowers — it gets its own reveal later).
    return items.filter(el => !el.classList.contains('is-hidden'));
  }

  // Split headings into words once, reused on every replay.
  const splitCache = new WeakMap();
  function getSplitWords(el) {
    if (splitCache.has(el)) return splitCache.get(el).words;
    el.classList.add('split-heading');
    const split = new SplitType(el, { types: 'words', tagName: 'span' });
    splitCache.set(el, split);
    return split.words;
  }

  function isHeading(el) {
    return el.matches('.stage-title, .card-title, .letter-salutation, .stage-script');
  }

  // Animate a single stage's reveal from scratch using a GSAP timeline.
  function animateStageIn(stage, delay = 0) {
    if (!stage) return;
    const items = getRevealItems(stage);
    if (!items.length) return;

    const tl = gsap.timeline({ delay: delay / 1000 });

    items.forEach((el, i) => {
      const offset = i * 0.12; // small overlapping stagger, organic not mechanical

      if (isHeading(el) && el.textContent.trim()) {
        const words = getSplitWords(el);
        gsap.set(el, { opacity: 1 });
        gsap.set(words, { opacity: 0, y: 26, scale: 0.98 });
        tl.to(words, {
          opacity: 1, y: 0, scale: 1,
          duration: 0.85,
          ease: 'power3.out',
          stagger: 0.045
        }, offset);
      } else {
        gsap.set(el, { opacity: 0, y: 30, scale: 0.98 });
        tl.to(el, {
          opacity: 1, y: 0, scale: 1,
          duration: gsap.utils.random(0.9, 1.1),
          ease: 'power3.out'
        }, offset);
      }
    });

    return tl;
  }

  /* ----------------------------------------------------------
     2) STEP NAVIGATION — showSection(index)
  ---------------------------------------------------------- */
  const screens = Array.from(document.querySelectorAll('.screen'));
  const dots    = Array.from(document.querySelectorAll('.progress-rail .dot'));
  let current   = screens.findIndex(s => s.classList.contains('is-active'));
  if (current === -1) current = 0;
  let transitioning = false;

  function showSection(index) {
    if (index < 0 || index >= screens.length || index === current || transitioning) return;
    transitioning = true;

    const curScreen = screens[current];
    const curStage  = getStage(curScreen);

    function activateNext() {
      curScreen.classList.remove('is-active');
      gsap.set(curScreen, { opacity: 0, clearProps: 'transform' });

      current = index;
      const nextScreen = screens[current];
      nextScreen.classList.add('is-active');

      dots.forEach(d => d.classList.remove('is-active'));
      const activeDot = dots.find(d => +d.dataset.dot === current);
      if (activeDot) activeDot.classList.add('is-active');

      gsap.set(nextScreen, { opacity: 1 });

      const nextStage = getStage(nextScreen);
      if (nextStage) {
        gsap.set(nextStage, { opacity: 1, y: 0, scale: 1, clearProps: 'transform' });
        animateStageIn(nextStage, 90);
      }
      transitioning = false;
    }

    if (curStage) {
      // Exit: fade out, lift up ~15px, scale down to 0.98
      gsap.to(curStage, {
        opacity: 0,
        y: -15,
        scale: 0.98,
        duration: 0.6,
        ease: 'power2.inOut',
        onComplete: activateNext
      });
    } else {
      activateNext();
    }
  }

  // Keep the old internal name working everywhere below.
  const goToStep = showSection;
  window.showSection = showSection;

  /* ----------------------------------------------------------
     3) [data-next] BUTTONS — advance one step
  ---------------------------------------------------------- */
  document.querySelectorAll('[data-next]').forEach(btn => {
    btn.addEventListener('click', () => goToStep(current + 1));
  });

  dots.forEach(dot => {
    dot.addEventListener('click', () => goToStep(+dot.dataset.dot));
  });

  /* ----------------------------------------------------------
     4) ENVELOPE — tap flap/seal to open, then auto-advance
  ---------------------------------------------------------- */
  const envelope = document.getElementById('envelope');
  const sealBtn  = document.getElementById('envelope-seal-btn');
  const tapHint  = document.getElementById('tap-hint');

  function openEnvelope() {
    if (!envelope || envelope.classList.contains('is-open')) return;
    envelope.classList.add('is-open');
    if (tapHint) gsap.to(tapHint, { opacity: 0, duration: 0.3, onComplete: () => tapHint.classList.add('is-hidden') });
    bloomBouquet();

    window.setTimeout(() => {
      goToStep(1);
    }, 850);
  }

  if (sealBtn) sealBtn.addEventListener('click', openEnvelope);
  if (envelope) {
    envelope.addEventListener('click', e => {
      if (e.target.closest('#envelope-seal-btn')) return;
      openEnvelope();
    });
  }

  /* ----------------------------------------------------------
     4-B) HIDDEN BOUQUET — decorative flowers tucked behind the
     envelope's pocket. The moment the seal is tapped (inside
     openEnvelope above), they rise up from behind the flap into
     a loose hand-tied bouquet shape, then settle into a gentle
     forever-floating idle. Built once, reused every re-open,
     reset cleanly on "start again" — never touches the existing
     flap/seal/letter-peek animation.
  ---------------------------------------------------------- */
  const bouquetLayer = document.getElementById('envelope-bouquet');

  // Reuses the flower graphics already used elsewhere on the page.
  const BOUQUET_FLOWER_IMAGES = [
    'assets/daisy.png',
    'assets/cherry-blossom.png',
    'assets/dahlia.png',
    'assets/mexican-aster.png'
  ];

  // A fixed "hand-tied bouquet" arrangement: one flower centered
  // up front, two smaller ones peeking from behind, two leaning
  // left, two leaning right. Every slot has its own rise height,
  // angle, delay and duration so nothing ever moves identically.
  // x/riseY are in px (relative to the envelope's own size); z is
  // the stacking order once bloomed (higher = further forward).
  const BOUQUET_SLOTS = [
    { x: 0,   riseY: 118, rot: -2,  scale: 1.05, delay: 0.00, duration: 0.85, z: 8, behind: false }, // centre
    { x: -18, riseY: 132, rot: -9,  scale: 0.80, delay: 0.10, duration: 0.95, z: 4, behind: true  }, // behind, left
    { x: 16,  riseY: 130, rot: 8,   scale: 0.80, delay: 0.14, duration: 0.95, z: 4, behind: true  }, // behind, right
    { x: -42, riseY: 96,  rot: -16, scale: 0.95, delay: 0.06, duration: 0.80, z: 6, behind: false }, // lean left
    { x: -64, riseY: 70,  rot: -24, scale: 0.85, delay: 0.22, duration: 0.90, z: 5, behind: false }, // lean left, outer
    { x: 44,  riseY: 94,  rot: 14,  scale: 0.95, delay: 0.08, duration: 0.80, z: 6, behind: false }, // lean right
    { x: 66,  riseY: 68,  rot: 22,  scale: 0.85, delay: 0.24, duration: 0.90, z: 5, behind: false }  // lean right, outer
  ];

  const bouquetFlowers = [];

  // Builds the flower elements exactly once. Safe to call more
  // than once — it no-ops if they already exist.
  function buildBouquet() {
    if (!bouquetLayer || bouquetFlowers.length) return;

    BOUQUET_SLOTS.forEach(slot => {
      const img = document.createElement('img');
      img.className = 'bouquet-flower';
      img.draggable = false;
      img.alt = '';
      img.src = BOUQUET_FLOWER_IMAGES[Math.floor(Math.random() * BOUQUET_FLOWER_IMAGES.length)];
      bouquetLayer.appendChild(img);
      bouquetFlowers.push({ el: img, slot, idleTween: null });
    });

    resetBouquet();
  }

  // Snaps every flower back to its fully-hidden resting state —
  // tucked low and centred behind the pocket, invisible, below
  // the envelope in the stacking order. Called on build and on
  // "start again" so the bouquet is ready to bloom fresh.
  function resetBouquet() {
    bouquetFlowers.forEach(flower => {
      if (flower.idleTween) {
        flower.idleTween.kill();
        flower.idleTween = null;
      }
      gsap.killTweensOf(flower.el);
      gsap.set(flower.el, {
        x: flower.slot.x * 0.35,
        y: 26,
        rotation: flower.slot.rot * 0.3,
        scale: flower.slot.scale * 0.85,
        opacity: 0,
        zIndex: 0
      });
    });
  }

  // Rises the whole bouquet up from behind the envelope. Fired
  // right as the flap begins opening; a short shared head-start
  // (~0.32s) lets the flap rotate past the point it's no longer
  // facing the viewer before any flower becomes visible, so the
  // bouquet never appears to cover the still-opening flap.
  function bloomBouquet() {
    if (!bouquetLayer || reduceMotion || !bouquetFlowers.length) return;

    bouquetFlowers.forEach(flower => {
      const { el, slot } = flower;
      gsap.set(el, { zIndex: slot.z });
      gsap.to(el, {
        x: slot.x,
        y: -slot.riseY,
        rotation: slot.rot,
        scale: slot.scale,
        opacity: slot.behind ? 0.9 : 1,
        duration: slot.duration,
        delay: 0.32 + slot.delay,
        ease: 'back.out(1.6)',
        onComplete: () => startBouquetIdle(flower)
      });
    });
  }

  // Subtle forever-idle once a flower has settled: a couple px
  // of float and a couple degrees of sway, like a light breeze.
  function startBouquetIdle(flower) {
    const { el, slot } = flower;
    flower.idleTween = gsap.to(el, {
      y: `+=${gsap.utils.random(2, 4) * (Math.random() < 0.5 ? -1 : 1)}`,
      rotation: slot.rot + gsap.utils.random(-2, 2),
      duration: gsap.utils.random(2.6, 3.6),
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1
    });
  }

  buildBouquet();

  /* ----------------------------------------------------------
     5) PHOTO CARD STACK — a fanned deck of memory cards. All
        cards live absolutely-positioned on top of one another;
        their depth (translate/scale/rotate/opacity) is purely
        transform-driven so it stays smooth at 60fps. Clicking
        "next" flies the front card out and tucks it invisibly
        to the back of the deck, where it quietly fades back in
        — a continuous shuffle rather than a swap. "prev" is the
        exact time-reverse of that same motion.
  ---------------------------------------------------------- */
  const stackEl = document.getElementById('card-stack');
  const cards   = stackEl ? Array.from(stackEl.querySelectorAll('.stack-card')) : [];
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const cDots   = Array.from(document.querySelectorAll('.c-dot'));

  const total = cards.length;
  let stackIndex   = 0;     // index of the card currently at the front
  let stackBusy    = false; // guards against overlapping shuffles
  const MAIN_DUR   = 0.6;   // seconds — the "shuffle" duration, per spec 500-700ms

  // Slightly smaller offsets on narrow screens so the fan never
  // pokes past the edge of the viewport.
  function fanScale() { return window.innerWidth <= 480 ? 0.72 : 1; }

  // Resting look for a card `offset` steps behind the front of the
  // deck (0 = front & centered). Cards fan up and to the right,
  // shrinking, rotating, and fading the deeper they sit — matching
  // a hand of cards held loosely, giving the stack real depth.
  function restState(offset) {
    const s = fanScale();
    if (offset <= 0) return { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, zIndex: 100 };
    const capped = Math.min(offset, 2);
    return {
      x: 14 * s * capped,
      y: -11 * s * capped,
      scale: 1 - 0.07 * capped,
      rotation: 6 * capped,
      opacity: Math.max(0.16, 1 - 0.32 * capped),
      zIndex: 100 - capped * 10
    };
  }

  // The hidden "off-stage" waypoint used by both directions: the
  // exiting card flies out through here on "next", and the
  // incoming card flies in through here (in reverse) on "prev" —
  // literally the same motion, played forward or backward.
  function exitState() {
    const s = fanScale();
    return { x: -60 * s, y: 45 * s, scale: 0.76, rotation: -14, opacity: 0, zIndex: 130 };
  }

  function setInstant(card, t) {
    gsap.set(card, { x: t.x, y: t.y, scale: t.scale, rotation: t.rotation, opacity: t.opacity, zIndex: t.zIndex });
  }

  function tweenTo(card, t, opts) {
    gsap.set(card, { zIndex: t.zIndex });
    return gsap.to(card, Object.assign({
      x: t.x, y: t.y, scale: t.scale, rotation: t.rotation, opacity: t.opacity
    }, opts));
  }

  function updateDots() {
    cDots.forEach((d, idx) => d.classList.toggle('is-active', idx === stackIndex));
  }

  function layoutStack(instant) {
    cards.forEach((card, i) => {
      const offset = (i - stackIndex + total) % total;
      const target = restState(offset);
      if (instant) setInstant(card, target);
      else tweenTo(card, target, { duration: MAIN_DUR, ease: 'power3.inOut' });
    });
    updateDots();
  }

  function shuffle(direction) {
    if (stackBusy || total < 2) return;
    stackBusy = true;

    const exit = exitState();

    if (direction === 1) {
      // NEXT — the current front card flies out and tucks itself
      // invisibly to the back of the deck, then quietly fades in.
      const leaverIdx = stackIndex;
      stackIndex = (stackIndex + 1) % total;
      const landing = restState(total - 1);

      cards.forEach((card, i) => {
        if (i === leaverIdx) {
          gsap.set(card, { zIndex: exit.zIndex });
          gsap.to(card, {
            x: exit.x, y: exit.y, scale: exit.scale, rotation: exit.rotation, opacity: 0,
            duration: MAIN_DUR * 0.62, ease: 'power2.in',
            onComplete: () => {
              gsap.set(card, { x: landing.x, y: landing.y, scale: landing.scale, rotation: landing.rotation, zIndex: landing.zIndex });
              gsap.to(card, {
                opacity: landing.opacity, duration: MAIN_DUR * 0.4, ease: 'power1.out',
                onComplete: () => { stackBusy = false; }
              });
            }
          });
        } else {
          const offset = (i - stackIndex + total) % total;
          tweenTo(card, restState(offset), { duration: MAIN_DUR, ease: 'power3.inOut' });
        }
      });
    } else {
      // PREV — exact reverse: the back-most card fades out in
      // place, jumps invisibly to that same off-stage waypoint,
      // then flies in to become the new front card.
      stackIndex = (stackIndex - 1 + total) % total;
      const entererIdx = stackIndex;

      cards.forEach((card, i) => {
        if (i === entererIdx) {
          gsap.to(card, {
            opacity: 0, duration: MAIN_DUR * 0.3, ease: 'power1.in',
            onComplete: () => {
              gsap.set(card, { x: exit.x, y: exit.y, scale: exit.scale, rotation: exit.rotation, zIndex: exit.zIndex });
              gsap.to(card, {
                x: 0, y: 0, scale: 1, rotation: 0, opacity: 1,
                duration: MAIN_DUR * 0.7, ease: 'power3.out',
                onComplete: () => {
                  gsap.set(card, { zIndex: restState(0).zIndex });
                  stackBusy = false;
                }
              });
            }
          });
        } else {
          const offset = (i - stackIndex + total) % total;
          tweenTo(card, restState(offset), { duration: MAIN_DUR, ease: 'power3.inOut' });
        }
      });
    }

    updateDots();
  }

  // Jump to an arbitrary card (used by the dot navigation and by
  // restart). Picks whichever direction is the shorter way round
  // the deck, then steps the shuffle that many times.
  function goToSlide(target, opts) {
    const instant = !!(opts && opts.instant);
    if (total === 0) return;
    target = ((target % total) + total) % total;

    if (instant) {
      stackIndex = target;
      stackBusy = false;
      layoutStack(true);
      return;
    }
    if (target === stackIndex || stackBusy) return;

    const forward  = (target - stackIndex + total) % total;
    const backward = total - forward;
    const direction = forward <= backward ? 1 : -1;
    const steps = direction === 1 ? forward : backward;

    let taken = 0;
    const advance = () => {
      if (taken >= steps) return;
      taken += 1;
      shuffle(direction);
      if (taken < steps) {
        const wait = () => {
          if (!stackBusy) advance();
          else requestAnimationFrame(wait);
        };
        requestAnimationFrame(wait);
      }
    };
    advance();
  }

  if (prevBtn) prevBtn.addEventListener('click', () => shuffle(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => shuffle(1));
  cDots.forEach(dot => {
    dot.addEventListener('click', () => goToSlide(+dot.dataset.go));
  });

  if (stackEl) {
    let touchStartX = 0;
    stackEl.addEventListener('touchstart', e => {
      touchStartX = e.touches[0].clientX;
    }, { passive: true });
    stackEl.addEventListener('touchend', e => {
      const diff = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(diff) > 40) shuffle(diff < 0 ? 1 : -1);
    }, { passive: true });
  }

  layoutStack(true); // establish the fanned resting state on load

  /* ----------------------------------------------------------
     6) BOUQUET — picking flowers. Once all three are picked, the
        bouquet plays a short "reward" finishing animation and
        then auto-advances through the existing cinematic
        goToStep — no button, no extra click required.
  ---------------------------------------------------------- */
  const wishBouquetList = document.getElementById('bouquet-list');
  let bouquetAdvancing = false;      // guards against double-advance
  let bouquetAdvanceTimeoutId = null;
  let bouquetFinishTween = null;

  // Scale up slightly, glow, lift a few px, then settle back down —
  // a quick "reward" beat rather than a pop-up, before the screen
  // transition takes over.
  function playBouquetFinish(onDone) {
    if (!wishBouquetList) { onDone(); return; }
    bouquetFinishTween = gsap.timeline({ onComplete: onDone })
      .to(wishBouquetList, {
        scale: 1.03,
        y: -4,
        filter: 'drop-shadow(0 0 22px rgba(240, 160, 190, 0.55))',
        duration: 0.4,
        ease: 'power2.out'
      })
      .to(wishBouquetList, {
        scale: 1,
        y: 0,
        filter: 'drop-shadow(0 0 0px rgba(240, 160, 190, 0))',
        duration: 0.55,
        ease: 'power2.inOut'
      });
  }

  function checkAllPicked() {
    if (bouquetAdvancing) return;
    const allCards = document.querySelectorAll('.wish-card');
    const allPicked = Array.from(allCards).every(c => c.classList.contains('is-picked'));
    if (!allPicked) return;

    bouquetAdvancing = true;

    // Give the user a proper beat to appreciate the completed
    // bouquet before the reward animation and transition begin —
    // this is now the last stop before the letter, so let it linger.
    bouquetAdvanceTimeoutId = window.setTimeout(() => {
      playBouquetFinish(() => {
        goToStep(current + 1);
        bouquetAdvancing = false;
      });
    }, gsap.utils.random(1800, 2200));
  }

  // Cancels any pending auto-advance and snaps the bouquet list
  // back to its resting look — used on restart so a half-finished
  // sequence never lingers into the next playthrough.
  function resetWishPicking() {
    if (bouquetAdvanceTimeoutId !== null) {
      window.clearTimeout(bouquetAdvanceTimeoutId);
      bouquetAdvanceTimeoutId = null;
    }
    if (bouquetFinishTween) {
      bouquetFinishTween.kill();
      bouquetFinishTween = null;
    }
    bouquetAdvancing = false;
    if (wishBouquetList) {
      gsap.set(wishBouquetList, { scale: 1, y: 0, filter: 'none' });
    }
  }

  document.querySelectorAll('.wish-card').forEach(card => {
    card.addEventListener('click', () => {
      if (card.classList.contains('is-picked')) return;
      card.classList.add('is-picked');
      checkAllPicked();
    });
  });

  /* ----------------------------------------------------------
     7) RESTART — jump back to step 0, reset all sub-states
  ---------------------------------------------------------- */
  const restartBtn = document.getElementById('restart-btn');
  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      if (envelope) envelope.classList.remove('is-open');
      if (tapHint) {
        tapHint.classList.remove('is-hidden');
        gsap.set(tapHint, { opacity: 1 });
      }

      resetBouquet();

      document.querySelectorAll('.wish-card').forEach(c => c.classList.remove('is-picked'));
      resetWishPicking();

      goToSlide(0, { instant: true });
      goToStep(0);
    });
  }

  /* ----------------------------------------------------------
     8) LUXURY BUTTON INTERACTIONS — applies itself to every
        .btn--pill / .btn--ghost (including ones added later) so
        the glossy hover/press feel is consistent everywhere.
  ---------------------------------------------------------- */
  function initLuxuryButton(btn) {
    if (!btn || btn.dataset.luxuryReady) return;
    btn.dataset.luxuryReady = 'true';
    btn.classList.add('btn-luxury');

    const press   = () => btn.classList.add('is-pressed');
    const release = () => btn.classList.remove('is-pressed');

    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointerleave', release);
    btn.addEventListener('pointercancel', release);
  }

  function initLuxuryButtons(root = document) {
    root.querySelectorAll('.btn--pill, .btn--ghost').forEach(initLuxuryButton);
  }

  initLuxuryButtons();

  /* ----------------------------------------------------------
     9) Graceful fallback if mascot GIFs are missing
  ---------------------------------------------------------- */
  document.querySelectorAll('.mascot-gif').forEach(img => {
    img.addEventListener('error', () => {
      img.style.display = 'none';
      const wrap = img.parentElement;
      if (wrap && !wrap.querySelector('.mascot-fallback-heart')) {
        const span = document.createElement('span');
        span.className = 'mascot-fallback-heart';
        span.textContent = '♡';
        span.style.cssText = 'font-size:34px; color:#ec7ba3;';
        wrap.appendChild(span);
      }
    }, { once: true });
  });

  /* ----------------------------------------------------------
     10) INITIAL REVEAL — animate screen 0's content in on load
  ---------------------------------------------------------- */
  const initialStage = getStage(screens[current]);
  animateStageIn(initialStage, 300);

});