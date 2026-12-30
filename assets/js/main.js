/* Gustavo Lucena — Portfolio
   Small, dependency-free enhancements. The site works without JS. */
(() => {
  // Resolve other assets relative to this file, so it works at any page depth
  const SCRIPT_URL = document.currentScript ? document.currentScript.src : location.href;
  const root = document.documentElement;
  root.classList.add('js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- Interaction sounds ----------
     'pop' for any tap and for each project passing by, 'view' for opening or
     leaving a page (voices in sound.js, same as Sprinter). Browsers keep a page
     silent until its first tap; Chrome carries that over to the next page. */
  const sfx = (() => {
    const PENDING = 'gus.sound.view';
    const TICK_GAP = 45; // ms: a fast sweep ticks like a wheel instead of buzzing
    let engine = null;
    let lastPop = 0;
    let hushUntil = 0;

    const url = (path) => new URL(path, SCRIPT_URL).href;
    const load = () => {
      // Fetch the engine's modules side by side instead of one after the other
      ['audio/engine', 'audio/output', 'audio/render', 'sounds/themes', 'sounds/recipes', 'sounds/context',
        'sounds/layers', 'sounds/press', 'sounds/mech', 'sounds/bubble'].forEach((f) => {
        const link = document.createElement('link');
        link.rel = 'modulepreload';
        link.href = url(`vendor/cuelume/${f}.js`);
        document.head.append(link);
      });
      return import(url('sound.js')).then((m) => {
        engine = m;
        m.unlock();
      }).catch(() => { /* the site works fine without sound */ });
    };

    const play = (name) => {
      if (!engine) return;
      if (name === 'pop') {
        const now = performance.now();
        if (now - lastPop < TICK_GAP) return;
        lastPop = now;
      }
      try { engine.sound(name); } catch { /* a nice-to-have */ }
    };
    // Passing a project by hand ticks; a tap that travels far sounds once
    const tick = () => { if (performance.now() > hushUntil) play('pop'); };
    ['touchstart', 'wheel'].forEach((t) =>
      window.addEventListener(t, () => { hushUntil = 0; }, { passive: true, capture: true }));

    // The click's own page is gone within milliseconds, so 'view' plays on arrival
    const arrived = performance.now();
    let arriving = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
    try {
      if (Date.now() - Number(sessionStorage.getItem(PENDING)) < 4000) arriving = true;
      sessionStorage.removeItem(PENDING);
    } catch { /* storage blocked */ }
    // A slow load may be late, but not later than the page transition (1.1s)
    load().then(() => { if (arriving && performance.now() - arrived < 1100) play('view'); });
    window.addEventListener('pageshow', (e) => {
      if (!e.persisted) return;
      try { sessionStorage.removeItem(PENDING); } catch { /* storage blocked */ }
      play('view');
    });

    document.addEventListener('click', (e) => {
      const el = e.target.closest('a[href], button');
      if (!el) return;
      const leaves = el.tagName === 'A' && !e.defaultPrevented && el.origin === location.origin &&
        el.target !== '_blank' && !el.hash && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
      if (leaves) {
        try { sessionStorage.setItem(PENDING, Date.now()); } catch { /* storage blocked */ }
      } else {
        play('pop');
        hushUntil = performance.now() + 1200;
      }
    });

    return { play, tick };
  })();

  /* ---------- Fade media in when loaded ---------- */
  document.querySelectorAll('.fade-media').forEach((el) => {
    const done = () => el.classList.add('is-loaded');
    if (el.tagName === 'IMG') {
      if (el.complete && el.naturalWidth) done();
      else el.addEventListener('load', done, { once: true });
      el.addEventListener('error', done, { once: true });
    } else if (el.tagName === 'VIDEO') {
      // poster shows immediately; reveal right away
      done();
    }
  });

  /* ---------- Videos: load + play only while visible ---------- */
  const videos = [...document.querySelectorAll('video[data-autoplay]')];
  if (videos.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ target: v, isIntersecting }) => {
          if (isIntersecting) {
            if (reduceMotion) return; // keep poster frame
            const p = v.play();
            if (p && p.catch) p.catch(() => {});
          } else if (!v.paused) {
            v.pause();
          }
        });
      },
      { rootMargin: '200px 0px', threshold: 0.01 }
    );
    videos.forEach((v) => {
      v.muted = true; // required for autoplay on iOS
      io.observe(v);
    });
  }

  /* ---------- Sound toggle over a video ---------- */
  document.querySelectorAll('.sound-toggle').forEach((btn) => {
    const video = btn.parentElement.querySelector('video');
    if (!video) return;
    btn.addEventListener('click', () => {
      const on = video.muted; // muted now → turn sound on
      video.muted = !on;
      btn.setAttribute('aria-pressed', String(on));
      if (on && video.paused) {
        const p = video.play();
        if (p && p.catch) p.catch(() => {});
      }
    });
  });

  /* ---------- Smooth scroll (Lenis) ----------
     Same library and settings as the Framer "Smooth Scroll" component the
     original site used (intensity 10 → duration 1s, expo-out easing).
     Off for prefers-reduced-motion and on the home page (it doesn't scroll);
     touch keeps native momentum. */
  const LenisCtor = window.Lenis;
  const isHome = document.body.classList.contains('page-home');
  if (typeof LenisCtor === 'function' && !reduceMotion && !isHome) {
    new LenisCtor({
      duration: 1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      autoRaf: true,
    });
  }

  /* ---------- About: the photo docks into the bar ----------
     At the top of the page the avatar is out of the bar, as the big photo.
     Scrolling down carries the photo up into the bar's avatar slot (which
     opens as it arrives); scrolling back to the top takes it out again. */
  const bioPhoto = document.querySelector('.page-about .bio__photo');
  const avatarSlot = document.querySelector('.page-about .nav a.avatar');
  if (bioPhoto && avatarSlot) {
    const body = document.body;
    const ease = (t) => t * t * (3 - 2 * t);
    let base = null; // photo's untransformed box, in page coordinates
    let queued = false;

    const measure = () => {
      bioPhoto.style.transform = '';
      const r = bioPhoto.getBoundingClientRect();
      base = { x: r.left, y: r.top + window.scrollY, size: r.width };
    };

    const update = () => {
      queued = false;
      if (!base) measure();
      const y = window.scrollY;
      const bar = avatarSlot.parentElement.getBoundingClientRect();
      // Done once the photo's centre would reach the bar's centre by scrolling alone
      const range = Math.max(1, base.y + base.size / 2 - (bar.top + bar.height / 2));
      const p = Math.min(1, Math.max(0, y / range));
      const t = ease(p);

      avatarSlot.style.setProperty('--dock', t.toFixed(4));
      const docked = p >= 1;
      if (docked !== body.classList.contains('avatar-docked')) {
        body.classList.toggle('avatar-docked', docked);
        sfx.play('pop'); // the photo lands in the bar, or leaves it
      }

      const slot = avatarSlot.getBoundingClientRect();
      const full = bar.height - 2 * parseFloat(getComputedStyle(avatarSlot.parentElement).paddingTop);
      const cx = base.x + base.size / 2;
      const cy = base.y - y + base.size / 2;
      const tx = (slot.left + slot.width / 2 - cx) * t;
      const ty = (slot.top + slot.height / 2 - cy) * t;
      const scale = 1 + (full / base.size - 1) * t;
      bioPhoto.style.transform = t > 0
        ? `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${scale.toFixed(4)})`
        : '';
    };
    const queue = () => {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    };

    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', () => { base = null; queue(); });
    window.addEventListener('load', () => { base = null; queue(); });
    update();
  }

  /* ---------- Drag-to-scroll (mouse) ---------- */
  function dragScroll(el) {
    let startX = 0;
    let startLeft = 0;
    let moved = false;
    let down = false;

    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = el.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 4) {
        moved = true;
        el.classList.add('is-dragging');
        el.style.scrollSnapType = 'none';
      }
      if (moved) el.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      el.classList.remove('is-dragging');
      el.style.scrollSnapType = '';
    });
    // Swallow the click that ends a drag so links don't fire
    el.addEventListener(
      'click',
      (e) => {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
          moved = false;
        }
      },
      true
    );
  }
  document.querySelectorAll('[data-drag-scroll]').forEach((el) => dragScroll(el));

  /* ---------- Custom cursor (site-wide, mouse/trackpad only) ----------
     States: default (dot) · link (bigger circle) · arrow (unused for now).
     Users who prefer reduced motion keep the native cursor. */
  if (finePointer.matches && !reduceMotion) {
    const sprite = new URL('../icons/sprite.svg', SCRIPT_URL).href;
    const cursor = document.createElement('div');
    cursor.className = 'cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML =
      '<span class="cursor__dot"></span>' +
      `<svg class="cursor__icon cursor__icon--arrow"><use href="${sprite}#arrow-right"></use></svg>`;
    document.body.appendChild(cursor);
    root.classList.add('has-cursor');

    const LINKS = 'a, button, [role="button"], [role="menuitemradio"], label, summary';
    let x = -100;
    let y = -100;
    let cx = x;
    let cy = y;
    let raf = 0;

    const stateFor = (el) => {
      if (!el || !el.closest) return 'default';
      if (el.closest('button.project')) return 'default'; // no case study yet: not clickable
      if (el.closest(LINKS)) return 'link';
      return 'default';
    };
    const setState = (s) => {
      if (cursor.dataset.state !== s) cursor.dataset.state = s;
    };
    const loop = () => {
      cx += (x - cx) * 0.35;
      cy += (y - cy) * 0.35;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.1 ? requestAnimationFrame(loop) : 0;
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX;
      y = e.clientY;
      if (!cursor.classList.contains('is-active')) {
        cx = x; // first move: appear in place, no fly-in
        cy = y;
        cursor.classList.add('is-active');
      }
      setState(stateFor(e.target));
      if (!raf) raf = requestAnimationFrame(loop);
    });
    // Content can move under a still pointer (wheel/scroll) — re-check what's below
    const recheck = () => setState(stateFor(document.elementFromPoint(x, y)));
    window.addEventListener('scroll', recheck, { passive: true });

    window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
    window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
    document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('is-active'));
    document.documentElement.addEventListener('pointerenter', () => cursor.classList.add('is-active'));
  }

  /* ---------- Page transitions ----------
     Defined in CSS (@view-transition). A transition that gets skipped (e.g. a
     second click mid-animation) rejects its `ready` promise — that's fine. */
  const quietTransition = (e) => {
    if (e.viewTransition) e.viewTransition.ready.catch(() => {});
  };
  window.addEventListener('pageswap', quietTransition);
  window.addEventListener('pagereveal', quietTransition);

  /* Leaving a case study: the cover only morphs on the way in (home → case).
     Going back, it just fades out with the rest of the page. */
  const caseCover = '.case-hero img, .case-hero--loop';
  window.addEventListener('pageswap', (e) => {
    if (!e.viewTransition) return;
    document.querySelectorAll(caseCover).forEach((el) => {
      el.style.viewTransitionName = 'none';
    });
  });
  // Coming back to this case later (back/forward cache): morph in again
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) document.querySelectorAll(caseCover).forEach((el) => {
      el.style.viewTransitionName = '';
    });
  });

  /* Home → case with a video cover: hand over the frame on screen and its time,
     so the loop carries on in the case page (picked up by a script next to it). */
  window.addEventListener('pageswap', () => {
    const v = document.querySelector('.cover.is-active video');
    if (!v || v.readyState < 2) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      canvas.getContext('2d').drawImage(v, 0, 0);
      sessionStorage.setItem('cover-loop', JSON.stringify({
        src: v.src, time: v.currentTime, at: Date.now(), frame: canvas.toDataURL('image/jpeg', 0.85),
      }));
    } catch { /* storage blocked or full: the loop just starts over */ }
  });

  /* ---------- Projects bar ----------
     Hover (or focus) a project icon: its name shows under the bar and, on the
     home page, its cover fills the screen with an info card above the bars.
     Mouse: icons magnify like a dock, neighbours grow a little too.
     Touch: first tap previews, second tap opens.
     Mobile home: the bar is a sideways carousel instead; the icon snapped to
     the centre is the one in focus, tapping another one centres it. */
  const header = document.querySelector('.site-header');
  const bars = document.querySelector('.bars');
  const projectsNav = document.querySelector('.projects');

  if (header && bars && projectsNav) {
    const items = [...projectsNav.querySelectorAll('.project')];
    const siteNav = bars.querySelector('.nav');
    const label = header.querySelector('.bars__label');
    const index = (sel) =>
      Object.fromEntries([...document.querySelectorAll(sel)].map((el) => [el.dataset.project, el]));
    const covers = index('.cover');
    const previews = index('.preview');
    const nameOf = (item) => item.getAttribute('aria-label').replace(/\s*\(coming soon\)$/i, '');
    const lockIcon = (item) => {
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      const use = document.createElementNS(NS, 'use');
      svg.setAttribute('class', 'bars__lock');
      use.setAttribute('href', item.querySelector('use').getAttribute('href').replace(/#.*/, '#lock-simple'));
      svg.append(use);
      return svg;
    };

    let active = null;
    let hovering = false;
    let lastPointer = 'mouse';

    const scroller = header.querySelector('.projects-scroller');
    const carouselMQ = window.matchMedia('(max-width: 809.98px)');
    const isCarousel = () => Boolean(scroller) && carouselMQ.matches;

    const placeLabel = () => {
      if (!active || !label) return;
      const h = header.getBoundingClientRect();
      const r = active.getBoundingClientRect(); // the link box; only its <img> is transformed
      const bar = projectsNav.getBoundingClientRect();
      const w = label.offsetWidth;
      const edge = 16;
      const x = Math.max(edge, Math.min(h.width - edge - w, r.left + r.width / 2 - h.left - w / 2));
      const y = bar.bottom - h.top + 14;
      label.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    // Info card (home): centred over the active icon, kept inside the screen
    const previewsBox = document.querySelector('.previews');
    const placePreview = (instant) => {
      if (!previewsBox || !active) return;
      if (isCarousel()) {
        previewsBox.style.transform = ''; // full width at the bottom
        return;
      }
      const r = active.getBoundingClientRect();
      const w = previewsBox.offsetWidth;
      const vw = document.documentElement.clientWidth;
      const edge = 16;
      const left = Math.max(edge, Math.min(vw - edge - w, r.left + r.width / 2 - w / 2));
      if (instant) previewsBox.style.transition = 'none';
      previewsBox.style.transform = `translateX(${(left - (vw - w) / 2).toFixed(1)}px)`;
      if (instant) {
        void previewsBox.offsetWidth;
        previewsBox.style.transition = '';
      }
    };

    const showCover = (key) => {
      Object.entries(covers).forEach(([k, el]) => {
        const on = k === key;
        el.classList.toggle('is-active', on);
        const v = el.querySelector('video');
        if (!v) return;
        if (on && !reduceMotion) {
          v.muted = true;
          const p = v.play();
          if (p && p.catch) p.catch(() => {});
        } else if (!on && !v.paused) {
          v.pause();
        }
      });
    };

    const setActive = (item) => {
      if (item === active) return;
      const wasActive = Boolean(active);
      if (active) active.classList.remove('is-active');
      active = item;
      const key = item ? item.dataset.project : null;

      if (item) {
        sfx.tick();
        item.classList.add('is-active');
        if (label) {
          const appearing = !label.classList.contains('is-visible');
          label.textContent = nameOf(item);
          if (!item.hasAttribute('href')) label.append(lockIcon(item)); // no page yet
          if (appearing) label.style.transitionProperty = 'opacity, translate'; // appear in place
          placeLabel();
          if (appearing) {
            void label.offsetWidth;
            label.style.transitionProperty = '';
          }
          label.classList.add('is-visible');
        }
        placePreview(!wasActive);
      } else if (label) {
        label.classList.remove('is-visible');
      }

      Object.entries(previews).forEach(([k, el]) => el.classList.toggle('is-active', k === key));
      showCover(key);
    };

    /* Dock magnification: each icon scales by its distance to the pointer
       (gaussian falloff) and the row spreads so icons never overlap; the
       bar's background grows with them. */
    const dock = (() => {
      if (!finePointer.matches || reduceMotion) return null;
      projectsNav.classList.add('has-dock');
      const imgs = items.map((it) => it.querySelector('svg'));
      const n = items.length;
      const cur = items.map(() => ({ s: 1, x: 0 }));
      const MAX = 0.5;    // +50% for the icon right under the pointer
      const SIGMA = 0.85; // falloff, in icon widths (neighbours get ~+18%)
      let px = null;
      let raf = 0;

      const frame = () => {
        if (isCarousel()) {
          // the carousel owns the icons now
          cur.forEach((c) => Object.assign(c, { s: 1, x: 0 }));
          ['--ext-l', '--ext-r', '--nav-shift'].forEach((v) => bars.style.setProperty(v, '0px'));
          raf = 0;
          return;
        }
        const rects = items.map((it) => it.getBoundingClientRect());
        const w = rects[0].width;
        const centers = rects.map((r) => r.left + r.width / 2);
        const pitch = n > 1 ? centers[1] - centers[0] : w;
        const sig = w * SIGMA;
        const ts = centers.map((c) =>
          px === null ? 1 : 1 + MAX * Math.exp(-((px - c) ** 2) / (2 * sig * sig))
        );
        const grow = ts.map((s) => w * (s - 1));
        // Keep the point under the cursor still: offset by how much growth lies left of it
        let anchor = 0;
        if (px !== null)
          grow.forEach((g, j) => {
            anchor += g * Math.min(1, Math.max(0, (px - (centers[j] - pitch / 2)) / pitch));
          });
        let acc = 0;
        const tx = grow.map((g) => {
          const v = acc + g / 2 - anchor;
          acc += g;
          return v;
        });

        let moving = false;
        cur.forEach((c, i) => {
          c.s += (ts[i] - c.s) * 0.2;
          c.x += (tx[i] - c.x) * 0.2;
          if (Math.abs(ts[i] - c.s) > 0.001 || Math.abs(tx[i] - c.x) > 0.05) moving = true;
          else {
            c.s = ts[i];
            c.x = tx[i];
          }
          imgs[i].style.transform =
            c.s === 1 && c.x === 0 ? '' : `translate3d(${c.x.toFixed(2)}px, 0, 0) scale(${c.s.toFixed(4)})`;
        });

        const l = Math.max(0, w * (cur[0].s - 1) / 2 - cur[0].x);
        const r = Math.max(0, cur[n - 1].x + w * (cur[n - 1].s - 1) / 2);
        const sameRow = siteNav && Math.abs(siteNav.offsetTop - projectsNav.offsetTop) < 4;
        bars.style.setProperty('--ext-l', `${l.toFixed(2)}px`);
        bars.style.setProperty('--ext-r', `${r.toFixed(2)}px`);
        bars.style.setProperty('--nav-shift', sameRow ? `${l.toFixed(2)}px` : '0px');
        raf = moving ? requestAnimationFrame(frame) : 0;
      };
      const kick = () => {
        if (!raf) raf = requestAnimationFrame(frame);
      };
      return {
        point(x) {
          px = x;
          kick();
        },
        focus(item) {
          const r = item.getBoundingClientRect();
          px = r.left + r.width / 2;
          kick();
        },
      };
    })();

    /* Mobile home carousel: native scroll + snap; icons swell as they near
       the centre (magnetic), and whichever is closest becomes active. */
    const carousel = (() => {
      if (!scroller) return null;
      const imgs = items.map((it) => it.querySelector('svg'));
      let raf = 0;
      const centerOf = (el) => {
        const r = el.getBoundingClientRect();
        return r.left + r.width / 2;
      };
      const mid = () => centerOf(scroller);
      // First state: bar parked on the right, nothing selected, swipe hint
      // showing. Back at that spot later, the hint plays again. A scroll the
      // browser makes on its own (restoring an old position) is undone.
      let touched = false;
      const touch = () => { touched = true; };
      ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach((t) =>
        scroller.addEventListener(t, touch, { passive: true })
      );
      const frame = () => {
        raf = 0;
        if (!isCarousel()) return;
        if (!touched && scroller.scrollLeft > 8) scroller.scrollLeft = 0;
        header.classList.toggle('is-intro', scroller.scrollLeft <= 8);
        const m = mid();
        const pitch = items.length > 1 ? centerOf(items[1]) - centerOf(items[0]) : 1;
        let best = null;
        let bestD = Infinity;
        items.forEach((it, i) => {
          const d = (centerOf(it) - m) / pitch;
          if (Math.abs(d) < bestD) {
            bestD = Math.abs(d);
            best = it;
          }
          const sc = reduceMotion ? 1 : 1 + 0.42 * Math.exp(-(d * d) / (2 * 0.5 * 0.5));
          imgs[i].style.transform = sc > 1.001 ? `scale(${sc.toFixed(4)})` : '';
        });
        if (bestD > 0.5) best = null; // between the parked start and the first icon
        if (best !== active) setActive(best);
        else placeLabel(); // keep the name under the icon as it glides
      };
      scroller.addEventListener('scroll', () => {
        if (!raf) raf = requestAnimationFrame(frame);
      }, { passive: true });
      return {
        center(item, smooth) {
          touched = true;
          const left = scroller.scrollLeft + centerOf(item) - mid();
          scroller.scrollTo({ left, behavior: smooth && !reduceMotion ? 'smooth' : 'auto' });
          if (!smooth) frame();
        },
        update: frame,
        park() {
          touched = false;
          scroller.scrollLeft = 0;
          frame();
        },
        reset() {
          imgs.forEach((img) => { img.style.transform = ''; });
          header.classList.remove('is-intro');
        },
      };
    })();

    // Every visit (coming back from a case study too) starts parked, with the hint
    const enterCarousel = () => {
      if (!carousel || !isCarousel()) return;
      setActive(null);
      carousel.park();
    };
    enterCarousel();
    carouselMQ.addEventListener('change', () => {
      if (!carousel) return;
      if (isCarousel()) {
        enterCarousel();
      } else {
        carousel.reset();
        setActive(null);
      }
    });

    const nearest = (x) => {
      let best = null;
      let bestD = Infinity;
      items.forEach((it) => {
        const r = it.getBoundingClientRect();
        const d = Math.abs(x - (r.left + r.width / 2));
        if (d < bestD) {
          bestD = d;
          best = it;
        }
      });
      return best;
    };

    // Mouse: the whole bar is the hover target, so there are no dead gaps between icons
    projectsNav.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || isCarousel()) return;
      hovering = true;
      setActive(nearest(e.clientX));
      if (dock) dock.point(e.clientX);
    });
    projectsNav.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse' || isCarousel()) return;
      hovering = false;
      if (projectsNav.contains(document.activeElement) && document.activeElement.matches(':focus-visible')) return;
      setActive(null);
      if (dock) dock.point(null);
    });

    // Touch: first tap previews, a second tap on the same icon opens it
    document.addEventListener('pointerdown', (e) => {
      lastPointer = e.pointerType;
      if (e.pointerType !== 'mouse' && !isCarousel() && !projectsNav.contains(e.target)) setActive(null);
    }, true);
    items.forEach((it) =>
      it.addEventListener('click', (e) => {
        if (isCarousel()) {
          // off-centre icon: bring it to the centre; the centred one opens
          if (active !== it) {
            e.preventDefault();
            carousel.center(it, true);
          }
          return;
        }
        if (e.detail === 0 || lastPointer === 'mouse') return; // keyboard / mouse: follow the link
        if (active !== it) {
          e.preventDefault();
          setActive(it);
        }
      })
    );

    // Keyboard
    projectsNav.addEventListener('focusin', (e) => {
      const it = e.target.closest('.project');
      if (!it || !it.matches(':focus-visible')) return;
      if (isCarousel()) {
        carousel.center(it, true);
        return;
      }
      setActive(it);
      if (dock) dock.focus(it);
    });
    projectsNav.addEventListener('focusout', (e) => {
      if (projectsNav.contains(e.relatedTarget) || hovering || isCarousel()) return;
      setActive(null);
      if (dock) dock.point(null);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && active && !isCarousel()) setActive(null);
    });

    window.addEventListener('resize', () => {
      if (isCarousel() && active) carousel.center(active, false);
      placeLabel();
      placePreview(true);
    });

    // Back/forward cache: don't come back with a stale hover state
    window.addEventListener('pageshow', (e) => {
      if (e.persisted && isCarousel()) {
        enterCarousel();
      } else if (e.persisted && !hovering) {
        setActive(null);
        if (dock) dock.point(null);
      }
    });
  }
})();
