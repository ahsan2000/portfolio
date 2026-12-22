/* Ahsan Nawaz — scroll-scene portfolio.
   One RAF loop: smooth scroll (Lenis) → measure scroll → write a single --p per pinned scene.
   No framework; every effect degrades to a readable static page without JS or with reduced motion. */
(() => {
  'use strict';
  const root = document.documentElement;
  const motion = root.classList.contains('motion');
  const small = matchMedia('(max-width: 900px)');
  const fine = matchMedia('(pointer: fine)');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const smooth = t => t * t * (3 - 2 * t);
  let vw = innerWidth, vh = innerHeight;

  /* ---------- Text splitting ---------- */
  // Deterministic pseudo-random so letters scatter the same way every load.
  const rand = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  let letterIndex = 0;
  $$('[data-letters]').forEach(el => {
    const text = el.textContent;
    el.textContent = '';
    [...text].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c === ' ' ? ' ' : c;
      const n = letterIndex++;
      s.style.setProperty('--ci', i);
      s.style.setProperty('--dy', (-40 - rand(n) * 90).toFixed(1));
      s.style.setProperty('--rot', ((rand(n + 7) - .5) * 50).toFixed(1));
      s.style.setProperty('--dy2', (60 + rand(n + 3) * 80).toFixed(1));
      el.append(s);
    });
  });
  // Swap the second hero row's scatter direction so the name splits apart.
  $$('.hero-row-2 .ch').forEach(s => s.style.setProperty('--dy', (-parseFloat(s.style.getPropertyValue('--dy')) * .8).toFixed(1)));

  $$('[data-split]').forEach(el => {
    const parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map((p, i) => `<span class="split-line" style="--l:${i}"><span>${p.trim()}</span></span>`).join('');
  });

  // Wrap words while keeping inline markup (<em>) intact.
  const words = [];
  $$('[data-words]').forEach(el => {
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const w = document.createElement('span'); w.className = 'w'; w.textContent = part;
            words.push(w); frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) walk(child);
      });
    };
    walk(el);
  });

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new window.Lenis({ lerp: .1, wheelMultiplier: .9, smoothWheel: true, syncTouch: false });
  }
  const scrollTo = (y, opts = {}) => {
    if (lenis) lenis.scrollTo(y, { duration: 1.4, ...opts });
    else window.scrollTo({ top: y, behavior: motion ? 'smooth' : 'auto' });
  };

  /* ---------- Scene references ---------- */
  const hero = $('.scene-hero'), heroPin = hero && $('.pin', hero);
  const impact = $('.scene-impact'), impactItems = impact ? $$('.impact-item', impact) : [];
  const impactBars = impact ? $('.impact-progress', impact) : null;
  const work = $('.scene-work'), track = work && $('.work-track', work), workCards = work ? $$('.work-card', work) : [];
  const pipe = $('.scene-pipeline');
  const board = pipe && $('.pipe-board', pipe), nodes = pipe ? $$('.pipe-node', pipe) : [];
  const pathTrack = pipe && $('.pipe-track', pipe), pathFill = pipe && $('.pipe-fill', pipe), commit = pipe && $('.pipe-commit', pipe);
  const consoleEl = pipe && $('.pipe-console', pipe), stageEl = pipe && $('.pipe-stage', pipe), descEl = pipe && $('.pipe-desc', pipe);
  const mind = $('.scene-mind'), afterHours = $('#side-projects');
  const stackCards = $$('.stack-card');
  const services = $('#services');
  const chapters = $$('[data-chapter]');
  const chapterNum = $('.nav-chapter-num'), chapterName = $('.nav-chapter-name');
  const contact = $('#contact'), giant = $('.contact-giant');
  const footer = $('.footer');
  const dock = $('.dock');

  // Each work image sits over a blurred copy of itself so nothing gets cropped.
  $$('.work-media').forEach(fig => {
    const img = $('img', fig); if (!img) return;
    const bg = img.cloneNode(); bg.className = 'work-media-bg'; bg.alt = ''; bg.setAttribute('aria-hidden', 'true');
    fig.prepend(bg);
  });

  const progress = el => {
    const r = el.getBoundingClientRect();
    const total = el.offsetHeight - vh;
    return total > 0 ? clamp(-r.top / total) : 0;
  };

  /* ---------- Measurement ---------- */
  let workDist = 0, pipePoints = [], pipeCum = [], pipeLen = 0;
  function measure() {
    vw = innerWidth; vh = innerHeight;
    if (work && track) {
      if (motion && !small.matches) {
        workDist = Math.max(0, track.scrollWidth - vw);
        work.style.height = `${workDist + vh}px`;
      } else { work.style.height = ''; workDist = 0; track.style.removeProperty('--x'); }
    }
    if (pipe && board) {
      const b = board.getBoundingClientRect();
      pipePoints = nodes.map(n => { const r = n.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + r.height / 2]; });
      pipeCum = [0];
      for (let i = 1; i < pipePoints.length; i++) {
        const [x1, y1] = pipePoints[i - 1], [x2, y2] = pipePoints[i];
        pipeCum.push(pipeCum[i - 1] + Math.hypot(x2 - x1, y2 - y1));
      }
      pipeLen = pipeCum[pipeCum.length - 1] || 1;
      const d = pipePoints.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      pathTrack.setAttribute('d', d); pathFill.setAttribute('d', d);
      pathFill.style.strokeDasharray = pipeLen;
    }
    if (mind && motion) measureMind();
    force = true;
  }

  /* ---------- Per-scene updates ---------- */
  /* ---------- Hero ambience: pointer depth + looping deploy card ---------- */
  let heroA = 0, hmx = 0, hmy = 0, tmx = 0, tmy = 0;
  if (motion && fine.matches) {
    addEventListener('pointermove', e => { tmx = e.clientX / vw * 2 - 1; tmy = e.clientY / vh * 2 - 1; }, { passive: true });
  }
  function heroAmbience() {
    if (!heroPin || heroA > .99) return;
    hmx = lerp(hmx, tmx, .06); hmy = lerp(hmy, tmy, .06);
    if (Math.abs(hmx - tmx) + Math.abs(hmy - tmy) < .0005) return;
    heroPin.style.setProperty('--mx', hmx.toFixed(4));
    heroPin.style.setProperty('--my', hmy.toFixed(4));
  }
  const status = $('.hero-status');
  if (motion && status) {
    const log = $('.hero-status-log', status), clock = $('.hero-status-clock', status);
    const stages = [...status.querySelectorAll('.hero-status-stages li')];
    // Illustrative pipeline, not a claim about a real system.
    // [kind, label, detail, seconds on the fake clock, stage index]
    const steps = [
      ['cmd', 'git push origin main', '', 1, 0],
      ['job', 'build', ' · docker image', 38, 0],
      ['job', 'test', ' · all suites passed', 52, 1],
      ['job', 'scan', ' · trivy · 0 critical', 14, 2],
      ['job', 'terraform plan', ' · no drift', 21, 3],
      ['cmd', 'helm upgrade api --atomic', '', 6, 4],
      ['job', 'rollout', ' · 3/3 pods ready', 33, 4],
      ['live', 'live', ' · all checks healthy', 0, 5]
    ];
    const fmt = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    // Only advance while the hero is on screen and the tab is visible.
    const active = () => !document.hidden && heroA < .3 && (lenis ? lenis.scroll : scrollY) < vh * 2;
    const hold = async ms => { await wait(ms); while (!active()) await wait(400); };
    const setStage = (now, done) => stages.forEach((li, i) => {
      li.classList.toggle('is-on', i < done);
      li.classList.toggle('is-now', i === now && i >= done);
    });
    const addLine = cls => {
      const line = document.createElement('p');
      line.className = `hs-line ${cls}`;
      line.innerHTML = '<span class="hs-ico"></span><span class="hs-text"><span></span><em></em></span><span class="hs-time"></span>';
      log.append(line);
      while (log.children.length > 6) log.firstElementChild.remove();
      return line;
    };
    async function run() {
      for (;;) {
        status.className = 'hero-status is-reset';
        await wait(450);
        log.textContent = ''; clock.textContent = fmt(0); setStage(-1, 0);
        status.className = 'hero-status';
        let elapsed = 0;
        for (let s = 0; s < steps.length; s++) {
          const [kind, label, detail, secs, stage] = steps[s];
          await hold(kind === 'cmd' ? 550 : 260);
          const line = addLine(kind === 'live' ? 'is-live' : kind === 'cmd' ? 'is-cmd is-typing' : 'is-run');
          const main = line.querySelector('.hs-text span'), em = line.querySelector('em');
          if (kind === 'live') {
            setStage(-1, 5); status.className = 'hero-status is-live';
            main.textContent = label; em.textContent = detail;
            await hold(4200);
            break;
          }
          setStage(stage, stage);
          if (kind === 'cmd') {
            for (let n = 1; n <= label.length; n++) { main.textContent = label.slice(0, n); await wait(28 + Math.random() * 34); }
            line.classList.remove('is-typing');
            await hold(320);
            line.className = 'hs-line is-run';
          } else {
            main.textContent = label; em.textContent = ' …';
          }
          // Spin while the fake clock runs through the job's duration.
          const t0 = performance.now(), dur = 650 + secs * 18;
          for (let f = 0; f < 1; f = Math.min(1, (performance.now() - t0) / dur)) {
            clock.textContent = fmt(Math.round(elapsed + secs * f));
            await wait(60);
          }
          elapsed += secs; clock.textContent = fmt(elapsed);
          em.textContent = detail;
          line.querySelector('.hs-time').textContent = `${secs}s`;
          line.className = 'hs-line is-ok';
          if (steps[s + 1][4] !== stage) setStage(-1, stage + 1);
        }
      }
    }
    setTimeout(run, 1500);
  }

  function updateHero() {
    const p = progress(hero);
    const a = ease(clamp(p / .34));
    const mob = small.matches;
    const w0 = mob ? Math.min(vw * .64, 340) : Math.min(vw * .26, 400);
    const h0 = Math.min(w0 * 1.25, vh * .58);
    const S = Math.max(vw, vh);
    const k0 = Math.max(w0, h0) / S * 1.04;
    heroA = a;
    heroPin.style.setProperty('--a', a.toFixed(4));
    heroPin.style.setProperty('--cw', `${w0.toFixed(0)}px`);
    heroPin.style.setProperty('--ch', `${h0.toFixed(0)}px`);
    heroPin.style.setProperty('--it', `${((vh - h0) / 2 * (1 - a)).toFixed(1)}px`);
    heroPin.style.setProperty('--il', `${((vw - w0) / 2 * (1 - a)).toFixed(1)}px`);
    heroPin.style.setProperty('--ir', `${(28 * (1 - a)).toFixed(1)}px`);
    // Full-bleed end frame: size the photo to the viewport height and drop it so the top of
    // the hair clears the header, instead of centre-cropping a vmax square (which cut the head).
    const D = Math.min(S * 1.06, vh * (mob ? 1.06 : 1.25));
    const tyEnd = (mob ? 72 : 84) - D * .03 - vh / 2 + D / 2;
    heroPin.style.setProperty('--k', lerp(k0, D / S, a).toFixed(4));
    heroPin.style.setProperty('--ty', `${(tyEnd * a).toFixed(1)}px`);
    // Desktop softens the photo under the giant name; phones keep it sharp because the name sits lower.
    const focus = smooth(clamp(a / .3));
    heroPin.style.setProperty('--blur', `${(mob ? 0 : 6 * (1 - focus)).toFixed(2)}px`);
    heroPin.style.setProperty('--dim', ((mob ? .92 : .78) + (mob ? .08 : .22) * focus).toFixed(3));
    heroPin.style.setProperty('--out', smooth(clamp((p - .9) / .1)).toFixed(4));
    const b = clamp((p - .4) / .46);
    const on = Math.round(b * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < on));
  }

  /* Impact numbers are odometers: every digit is a 0–9 strip that rolls with scroll,
     so the count is visible (and reversible) instead of a timer that finishes off-screen. */
  const odometers = (motion ? impactItems : []).map(item => {
    const num = $('.impact-num', item);
    const target = +num.dataset.count, suffix = num.dataset.suffix || '';
    const digits = String(target).length;
    num.setAttribute('aria-label', `${target}${suffix}`);
    num.textContent = '';
    const odo = document.createElement('span'); odo.className = 'odo'; odo.setAttribute('aria-hidden', 'true');
    const cols = [];
    for (let k = digits - 1; k >= 0; k--) {
      const col = document.createElement('span'); col.className = 'odo-col';
      const strip = document.createElement('span'); strip.className = 'odo-strip';
      strip.innerHTML = '01234567890'.split('').map(d => `<span>${d}</span>`).join('');
      col.append(strip); odo.append(col); cols.push({ k, col, strip });
    }
    if (suffix) { const s = document.createElement('span'); s.className = 'odo-suffix'; s.textContent = suffix; odo.append(s); }
    num.append(odo);
    const meter = document.createElement('span'); meter.className = 'impact-meter'; meter.setAttribute('aria-hidden', 'true');
    num.append(meter);
    return { item, num, target, cols, meter, last: -1 };
  });
  function setOdometer(o, v) {
    if (Math.abs(v - o.last) < .001) return;
    o.last = v;
    o.cols.forEach(({ k, col, strip }) => {
      const unit = 10 ** k;
      // Classic odometer carry: a column only rolls while every column to its right passes 9 → 0.
      const lower = v % unit, frac = k === 0 ? v % 1 : Math.max(0, lower - (unit - 1));
      const pos = Math.floor(v / unit) % 10 + frac;
      strip.style.transform = `translate3d(0, ${(-pos * 100 / 11).toFixed(4)}%, 0)`;
      col.classList.toggle('is-lead', k > 0 && v < unit);
    });
    const t = o.target ? v / o.target : 1;
    o.meter.style.setProperty('--m', t.toFixed(4));
    o.item.classList.toggle('is-counted', t > .999);
  }
  let impactActive = -1;
  function updateImpact() {
    const n = impactItems.length;
    const x = progress(impact) * n;
    const i = Math.min(n - 1, Math.floor(x));
    const frac = x - i;
    const f = i + (i < n - 1 ? smooth(clamp((frac - .62) / .38)) : 0);
    impactItems.forEach((item, j) => {
      item.style.setProperty('--off', (j - f).toFixed(4));
      item.style.setProperty('--o', clamp(1 - Math.abs(j - f) * 1.8).toFixed(3));
    });
    impactBars?.style.setProperty('--f', x.toFixed(4));
    // Each number rolls up during the first half of its own slot, then holds while you read it.
    odometers.forEach((o, j) => {
      const local = clamp((x - j) / .5);
      setOdometer(o, o.target * (1 - Math.pow(1 - local, 2.2)));
    });
    const active = Math.round(f);
    if (active !== impactActive) {
      impactActive = active;
      impactItems.forEach((it, j) => it.setAttribute('aria-hidden', j === active ? 'false' : 'true'));
    }
  }

  function updateWork() {
    if (small.matches || !workDist) return;
    const p = progress(work);
    const x = p * workDist;
    track.style.setProperty('--x', x.toFixed(1));
    work.style.setProperty('--p', p.toFixed(4));
    workCards.forEach(card => {
      const center = card.offsetLeft - x + card.offsetWidth / 2;
      card.style.setProperty('--par', (clamp((center - vw / 2) / vw, -1, 1) * -7).toFixed(2));
    });
  }

  function updateStack() {
    stackCards.forEach((card, i) => {
      const next = stackCards[i + 1];
      if (!next) return;
      const r = card.getBoundingClientRect(), nr = next.getBoundingClientRect();
      const covered = clamp((r.bottom - nr.top) / r.height);
      card.style.setProperty('--s', (1 - covered * .07).toFixed(4));
      card.style.setProperty('--dim', (covered * .45).toFixed(3));
    });
  }

  let pipeCurrent = -1;
  function updatePipe() {
    const p = progress(pipe);
    const e = clamp(p / .86);
    const len = e * pipeLen;
    pathFill.style.strokeDashoffset = (pipeLen - len).toFixed(1);
    let seg = 0;
    while (seg < pipeCum.length - 2 && pipeCum[seg + 1] < len) seg++;
    const segLen = (pipeCum[seg + 1] - pipeCum[seg]) || 1;
    const t = clamp((len - pipeCum[seg]) / segLen);
    const [x1, y1] = pipePoints[seg] || [0, 0], [x2, y2] = pipePoints[seg + 1] || [0, 0];
    commit.style.transform = `translate(${lerp(x1, x2, t).toFixed(1)}px, ${lerp(y1, y2, t).toFixed(1)}px)`;
    let current = 0;
    nodes.forEach((node, i) => { const lit = pipeCum[i] <= len + 2; node.classList.toggle('is-on', lit); if (lit) current = i; });
    if (current !== pipeCurrent) {
      pipeCurrent = current;
      nodes.forEach((n, i) => n.classList.toggle('is-current', i === current));
      const name = $('strong', nodes[current]).textContent;
      stageEl.textContent = `deploy --stage ${name.toLowerCase().replace(/&/g, 'and').replace(/\s+/g, '-')}`;
      descEl.textContent = nodes[current].dataset.desc;
    }
    consoleEl.classList.toggle('is-done', p > .93);
  }

  /* ---------- After hours: thoughts drift in, the brain works them out, apps come out ---------- */
  const mindEls = mind && {
    pin: $('.pin', mind), brain: $('.mind-brain', mind), threads: $('.mind-threads', mind),
    thoughts: $$('.mind-thought', mind), lit: $$('.mind-lit path', mind), ideas: $$('.mind-idea', mind),
    clock: $('.mind-caption time', mind), line: $('.mind-caption span', mind)
  };
  // Where each thought hovers, as a fraction of the viewport.
  const mindHomes = {
    wide: [[.15, .25], [.85, .21], [.12, .5], [.88, .47], [.17, .75], [.84, .73], [.37, .17], [.62, .86]],
    small: [[.27, .155], [.74, .18], [.25, .25], [.75, .275], [.27, .67], [.74, .7], [.27, .77], [.74, .8]]
  };
  const mindLines = [[0, 'Work is done. The brain isn’t.'], [.2, 'Everyday problems move in.'], [.5, 'One by one, it works them out.'], [.8, 'Three of them became real apps.']];
  let mindGeo = null;
  if (mind && motion) {
    const line = cls => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('pathLength', '1'); p.setAttribute('class', cls); mindEls.threads.append(p); return p;
    };
    mindEls.thoughtLines = mindEls.thoughts.map(() => line('is-thought'));
    mindEls.ideaLines = mindEls.ideas.map(() => line('is-idea'));
    // The biggest fold is first in the markup; light it last so the whole brain finishes together.
    mindEls.lit.reverse();
    mindEls.targets = mindEls.lit.map(p => p.getAttribute('d').match(/^M([\d.]+) ([\d.]+)/).slice(1).map(Number));
    new IntersectionObserver(([e]) => mind.classList.toggle('is-live', e.isIntersecting)).observe(mind);
  }
  function measureMind() {
    const mob = small.matches, h = mindEls.pin.offsetHeight, w = mindEls.pin.offsetWidth;
    const size = Math.min(w * (mob ? .8 : .46), h * (mob ? .5 : .76));
    mindEls.brain.style.width = `${size.toFixed(0)}px`;
    mindGeo = {
      w, h, size, mob,
      homes: mindEls.thoughts.map((el, i) => {
        const [fx, fy] = mindHomes[mob ? 'small' : 'wide'][i], half = el.offsetWidth / 2 + 14;
        return [clamp(fx * w, half, w - half), fy * h];
      }),
      ideas: mindEls.ideas.map(el => [el.offsetLeft + el.offsetWidth / 2 + el.parentElement.offsetLeft, el.offsetTop + el.parentElement.offsetTop])
    };
  }
  function updateMind() {
    const r = mind.getBoundingClientRect();
    if (!mindGeo || r.top > vh || r.bottom < 0) return;
    const p = progress(mind), { w, h, size, mob, homes, ideas } = mindGeo;
    const span = (a, b) => smooth(clamp((p - a) / (b - a)));
    const pull = ease(clamp(p / .24)), out = span(.8, .9);
    // Start deep inside the folds, pull back to the whole brain, then lift it to make room for the apps.
    const scale = lerp(mob ? 4.4 : 3.4, 1, pull) * lerp(1, mob ? .84 : .7, out);
    const cx = w / 2, cy = h * lerp(mob ? .46 : .48, mob ? .32 : .34, out);
    mindEls.pin.style.setProperty('--head', (1 - span(.05, .14)).toFixed(3));
    mindEls.pin.style.setProperty('--spark', (span(.76, .82) - .55 * span(.84, .94)).toFixed(3));
    mindEls.pin.style.setProperty('--cy', `${cy.toFixed(1)}px`);
    mindEls.brain.style.opacity = lerp(.2, 1, span(.06, .22)).toFixed(3);
    mindEls.brain.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) translate(-50%, -50%) scale(${scale.toFixed(4)})`;
    const k = size / 400 * scale;
    mindEls.thoughts.forEach((el, i) => {
      const show = span(.2 + i * .03, .25 + i * .03);
      const t = ease(clamp((p - .5 - i * .028) / .1));
      const [x0, y0] = homes[i], [bx, by] = mindEls.targets[i];
      const x2 = cx + (bx - 200) * k, y2 = cy + (by - 160) * k;
      // Bend each thread sideways, alternating direction, so the set reads as a tangle.
      const bend = (i % 2 ? 1 : -1) * .32;
      const x1 = (x0 + x2) / 2 - (y2 - y0) * bend, y1 = (y0 + y2) / 2 + (x2 - x0) * bend;
      const q = (a, b, c) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c;
      const x = q(x0, x1, x2), y = q(y0, y1, y2);
      el.style.opacity = (show * (1 - clamp((t - .6) / .4))).toFixed(3);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${((i % 2 ? 3 : -3) * (1 - t)).toFixed(2)}deg) scale(${(lerp(.7, 1, show) * lerp(1, .25, t)).toFixed(3)})`;
      const thread = mindEls.thoughtLines[i];
      thread.setAttribute('d', `M${x2.toFixed(1)} ${y2.toFixed(1)}Q${lerp(x1, x2, t).toFixed(1)} ${lerp(y1, y2, t).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`);
      thread.style.strokeDashoffset = (1 - show).toFixed(3);
      thread.style.opacity = t > .98 || show < .01 ? 0 : 1;
      mindEls.lit[i].style.opacity = clamp((t - .75) / .25).toFixed(3);
    });
    mindEls.ideas.forEach((el, i) => {
      const s = span(.82 + i * .025, .9 + i * .025), [x, y] = ideas[i];
      el.style.opacity = s.toFixed(3);
      el.style.visibility = s > .02 ? 'visible' : 'hidden';
      el.style.transform = `translate(${((cx - x) * (1 - s) * .8).toFixed(1)}px, ${((cy - y) * (1 - s) * .8).toFixed(1)}px) scale(${lerp(.3, 1, s).toFixed(3)})`;
      const sx = cx + (x - cx) * .12, sy = cy + 82 * k, thread = mindEls.ideaLines[i];
      thread.setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)}C${sx.toFixed(1)} ${lerp(sy, y, .7).toFixed(1)} ${x.toFixed(1)} ${lerp(sy, y, .3).toFixed(1)} ${x.toFixed(1)} ${(y - 8).toFixed(1)}`);
      thread.style.strokeDashoffset = (1 - s).toFixed(3);
      thread.style.opacity = s < .01 ? 0 : 1;
    });
    // 18:04 → 01:40, because that is when side projects happen.
    const mins = (18 * 60 + 4 + Math.round(p * 456)) % 1440;
    mindEls.clock.textContent = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    const text = mindLines.filter(l => p >= l[0]).pop()[1];
    if (mindEls.line.textContent !== text) mindEls.line.textContent = text;
  }

  function updateChrome(y) {
    const docH = document.documentElement.scrollHeight - vh;
    const page = docH > 0 ? clamp(y / docH) : 0;
    root.style.setProperty('--page', page.toFixed(4));
    root.style.setProperty('--scroll', page.toFixed(4));
    let idx = 0;
    chapters.forEach((c, i) => { if (c.getBoundingClientRect().top <= vh * .45) idx = i; });
    const name = chapters[idx]?.dataset.chapter || '';
    if (chapterName && (chapterName.textContent !== name || chapterNum.dataset.i !== String(idx))) {
      chapterNum.dataset.i = String(idx);
      chapterName.textContent = name;
      chapterNum.textContent = String(idx + 1).padStart(2, '0');
    }
    // Some chapters repaint the whole page while they hold the middle of the screen.
    const holds = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.top < vh * .5 && r.bottom > vh * .5; };
    const theme = holds(services) ? 'paper' : holds(afterHours) ? 'mind' : '';
    if ((root.dataset.theme || '') !== theme) {
      if (theme) root.dataset.theme = theme; else delete root.dataset.theme;
    }
    if (giant) {
      const r = giant.getBoundingClientRect();
      giant.style.setProperty('--t', clamp((vh - r.top) / (vh * .6)).toFixed(4));
    }
    if (footer) {
      const r = footer.getBoundingClientRect();
      footer.style.setProperty('--foot', clamp((vh - r.top) / vh).toFixed(4));
    }
    if (dock) {
      const contactTop = contact ? contact.getBoundingClientRect().top : Infinity;
      const show = y > vh * 1.1 && contactTop > vh * .7 && !drawerOpen;
      dock.classList.toggle('is-visible', show);
    }
  }

  /* ---------- Main loop ---------- */
  let lastY = -1, force = true;
  function frame(time) {
    lenis?.raf(time);
    const y = lenis ? lenis.scroll : scrollY;
    if (y !== lastY || force) {
      lastY = y; force = false;
      if (motion) {
        if (hero) updateHero();
        if (impact) updateImpact();
        if (work) updateWork();
        if (pipe && pipeLen) updatePipe();
        if (mind) updateMind();
        updateStack();
      }
      updateChrome(y);
    }
    marquees.forEach(m => m.step());
    cursorStep();
    if (motion) heroAmbience();
    requestAnimationFrame(frame);
  }

  /* ---------- Marquee (speed reacts to scroll velocity) ---------- */
  const marquees = $$('.marquee-row').map(row => {
    const trackEl = $('.marquee-track', row);
    const clone = trackEl.cloneNode(true); clone.setAttribute('aria-hidden', 'true'); row.append(clone);
    const dir = +row.dataset.dir || 1;
    let x = 0, visible = false, w = trackEl.offsetWidth;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; w = trackEl.offsetWidth; }).observe(row);
    return {
      step() {
        if (!visible || !motion) return;
        const v = lenis ? Math.abs(lenis.velocity) : 0;
        x -= (0.6 + Math.min(v, 60) * .25) * dir;
        if (x <= -w) x += w; if (x > 0) x -= w;
        const tx = `translate3d(${x.toFixed(2)}px,0,0)`;
        trackEl.style.transform = tx; clone.style.transform = tx;
      }
    };
  });

  /* ---------- Reveal on view ---------- */
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('[data-reveal]').forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.hasAttribute('data-reveal'));
    el.style.setProperty('--r', sibs.indexOf(el));
    io.observe(el);
  });
  $$('[data-split]').forEach(el => {
    // The work heading lives in a horizontally translated track; reveal it with its scene instead.
    if (el.closest('.scene-work')) { setTimeout(() => io.observe(el), 50); return; }
    io.observe(el);
  });

  /* ---------- Hero intro ---------- */
  const heroName = $('.hero-name');
  if (motion && heroName) {
    heroName.classList.add('is-intro');
    setTimeout(() => heroName.classList.remove('is-intro'), 2400);
  }

  /* ---------- Anchor navigation ---------- */
  function targetY(el) {
    // Cards inside the horizontal reel: map their x position onto the scene's vertical scroll.
    if (work && motion && !small.matches && work.contains(el) && el !== work) {
      const card = el.closest('.work-card, .work-intro, .work-outro') || el;
      const x = clamp(card.offsetLeft - (vw - card.offsetWidth) / 2, 0, workDist);
      return work.offsetTop + x;
    }
    if (pipe && el === pipe) return pipe.offsetTop;
    return el.getBoundingClientRect().top + (lenis ? lenis.scroll : scrollY) - (el.id === 'side-projects' || el.classList.contains('scene') ? 0 : el.classList.contains('side-card') ? 140 : 40);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const el = id ? document.getElementById(id) : null;
    if (!el && id !== 'top') return;
    e.preventDefault();
    closeMenu();
    scrollTo(id === 'top' ? 0 : targetY(el));
    history.replaceState(null, '', `#${id}`);
  });

  /* ---------- Menu ---------- */
  const menu = $('#menu'), menuBtn = $('.nav-menu');
  $$('#menu ol a').forEach((a, i) => a.style.setProperty('--n', i));
  function openMenu() {
    menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
    lenis?.stop();
  }
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false');
    lenis?.start();
    setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 800);
  }
  menuBtn?.addEventListener('click', () => menu.hidden ? openMenu() : closeMenu());

  /* ---------- Brief drawer ---------- */
  const drawer = $('#brief-drawer');
  let drawerOpen = false, lastFocus = null;
  function openBrief(service) {
    closeMenu();
    lastFocus = document.activeElement;
    drawer.hidden = false; drawerOpen = true;
    if (service) $$('input[name="services[]"]', drawer).forEach(c => { if (c.value === service) c.checked = true; });
    requestAnimationFrame(() => requestAnimationFrame(() => drawer.classList.add('is-open')));
    lenis?.stop();
    setTimeout(() => $('textarea', drawer).focus({ preventScroll: true }), 350);
    force = true;
  }
  function closeBrief() {
    if (!drawerOpen) return;
    drawer.classList.remove('is-open'); drawerOpen = false;
    lenis?.start();
    setTimeout(() => { if (!drawerOpen) drawer.hidden = true; }, 700);
    lastFocus?.focus?.({ preventScroll: true });
    force = true;
  }
  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-open-brief]');
    if (opener) { e.preventDefault(); openBrief(opener.dataset.openBrief); return; }
    if (e.target.closest('[data-close-brief]')) closeBrief();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeBrief(); closeMenu(); }
    if (e.key === 'Tab' && drawerOpen) {
      const f = $$('button, input:not(.honeypot):not([type=hidden]), textarea, a[href]', drawer).filter(el => !el.disabled && el.offsetParent);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  // Allow the drawer to scroll itself while Lenis is stopped.
  drawer?.setAttribute('data-lenis-prevent', '');

  // A single gentle nudge once the visitor has spent real time on the page.
  setTimeout(() => {
    if (!dock || drawerOpen || !dock.classList.contains('is-visible')) return;
    dock.classList.add('is-nudge');
    setTimeout(() => dock.classList.remove('is-nudge'), 2200);
  }, 45000);

  /* ---------- Forms ---------- */
  $$('form[data-brief]').forEach(form => {
    const status = $('.brief-status', form);
    const button = $('button[type="submit"]', form);
    const label = button.innerHTML;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (form.getAttribute('aria-busy') === 'true' || !form.reportValidity()) return;
      const data = new FormData(form);
      if (String(data.get('_honey') || '').trim()) return;
      const chosen = data.getAll('services[]');
      data.delete('services[]');
      data.set('services', chosen.length ? chosen.join(', ') : 'Not specified');
      form.setAttribute('aria-busy', 'true');
      status.classList.remove('is-error');
      status.textContent = 'Sending your brief…';
      button.textContent = 'Sending…';
      try {
        const res = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !(json.success === true || json.success === 'true')) throw new Error('not confirmed');
        status.textContent = 'Sent. Thank you!';
        button.textContent = 'Sent ✓';
        setTimeout(() => location.assign(new URL('thank-you.html', document.baseURI).href), motion ? 700 : 0);
      } catch {
        status.classList.add('is-error');
        status.textContent = 'Your brief could not be confirmed. Your message is still here — please try again, or reach me on Upwork or LinkedIn.';
        button.innerHTML = label;
        form.removeAttribute('aria-busy');
      }
    });
  });

  /* ---------- Video facade ---------- */
  $$('.video-facade').forEach(btn => btn.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.className = 'video-frame';
    f.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.video}?autoplay=1&rel=0`;
    f.title = 'Ahsan Nawaz — portfolio overview video';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    f.allowFullscreen = true;
    btn.replaceWith(f);
  }));

  /* ---------- Cursor, magnetic buttons, tilt ---------- */
  const cursor = $('.cursor'), dot = $('.cursor-dot'), ring = $('.cursor-ring'), cursorLabel = $('.cursor-label');
  const useCursor = motion && fine.matches && cursor;
  let mx = -100, my = -100, rx = -100, ry = -100;
  function cursorStep() {
    if (!useCursor) return;
    rx = lerp(rx, mx, .18); ry = lerp(ry, my, .18);
    dot.style.transform = `translate(${mx}px, ${my}px)`;
    ring.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`;
  }
  if (useCursor) {
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    document.addEventListener('pointerover', e => {
      const labelled = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button, label, input, textarea');
      cursor.classList.toggle('has-label', !!labelled);
      cursor.classList.toggle('is-link', !labelled && !!link);
      cursorLabel.textContent = labelled ? labelled.dataset.cursor : '';
    });
    document.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));
    document.addEventListener('pointerenter', () => cursor.classList.remove('is-hidden'));
  }
  if (motion && fine.matches) {
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * .25}px, ${dy * .35}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--rx', `${((e.clientX - r.left) / r.width - .5) * 8}deg`);
        el.style.setProperty('--ry', `${((e.clientY - r.top) / r.height - .5) * -8}deg`);
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------- Boot ---------- */
  // Pinned scenes need height: very short screens (a phone on its side) get the static layout.
  // The choice is made in <head> before first paint, so reload if a rotation flips it.
  const shortScreen = matchMedia('(max-height: 520px)');
  shortScreen.addEventListener?.('change', () => {
    const want = !matchMedia('(prefers-reduced-motion: reduce)').matches && !shortScreen.matches;
    if (want !== motion) location.reload();
  });
  let resizeTimer = 0;
  addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { measure(); lenis?.resize(); }, 120); });
  small.addEventListener?.('change', measure);
  measure();
  document.fonts?.ready.then(measure);
  addEventListener('load', () => {
    measure();
    // Honour a deep link such as /#contact after layout settles.
    if (location.hash.length > 1) {
      const el = document.getElementById(location.hash.slice(1));
      if (el) scrollTo(targetY(el), { immediate: true });
    }
  });
  requestAnimationFrame(frame);
})();
