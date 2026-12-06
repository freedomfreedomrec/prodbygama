document.documentElement.classList.add('js');

/* Laufende Namenszeile: genug Kopien für zwei lückenlose Hälften */
(function () {
  const tracks = document.querySelectorAll('[data-line]');
  const word = 'prodbygama';
  function build() {
    tracks.forEach(t => {
      t._half = 0;
      t.innerHTML = '';
      const half = document.createElement('div');
      half.style.display = 'flex';
      do {
        const s = document.createElement('span');
        s.textContent = word;
        half.appendChild(s);
        t.appendChild(half);
      } while (half.offsetWidth < window.innerWidth * 1.2);
      t.appendChild(half.cloneNode(true));
      t.style.setProperty('--dur', (half.offsetWidth / 60) + 's'); // ~60px pro Sekunde
    });
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(build);
  let w = window.innerWidth;
  window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - w) > 40) { w = window.innerWidth; build(); } });
})();

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Weiches Scrollen (Lenis) und Anker-Links */
const lenis = (!reduce && window.Lenis) ? new Lenis({ duration: 1.2, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true }) : null;
if (lenis) {
  const raf = time => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? document.body : document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(id === '#top' ? 0 : target, { duration: 1.6 });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', id);
  });
});

/* Überschriften in Wörter teilen */
document.querySelectorAll('.split').forEach(h => {
  const words = h.textContent.trim().split(/\s+/);
  h.setAttribute('aria-label', h.textContent.trim());
  h.innerHTML = words.map((w, i) => '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></span>').join(' ');
});

/* Zeilen in Listen durchzählen */
document.querySelectorAll('.stagger').forEach(list => {
  [...list.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 10)));
});

/* Auftritt der Abschnitte, gestaffelt */
(function () {
  const items = document.querySelectorAll('.reveal, .reveal-img, .stagger');
  if (!('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  items.forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.matches('.reveal, .reveal-img'));
    if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', Math.max(0, Math.min(sibs.indexOf(el), 4)) * 110 + 'ms');
    io.observe(el);
  });
  // Sicherheitsnetz: nichts bleibt unsichtbar
  setTimeout(() => items.forEach(el => {
    if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in');
  }), 2500);
})();

/* Alles, was direkt am Scrollen hängt */
(function () {
  if (reduce) return;
  const bar = document.querySelector('.progress');
  const hero = document.querySelector('.hero');
  const fade = hero ? hero.querySelectorAll('.hero__text, .hero__bottom, .hero__top') : [];
  const tracks = document.querySelectorAll('[data-line]');
  const names = [...document.querySelectorAll('.work__para .work__name')];
  const para = document.querySelector('.work__para');
  const pars = [...document.querySelectorAll('[data-parallax]')];
  const foot = document.querySelector('[data-footer-name]');
  let letters = [];
  if (foot) {
    foot.innerHTML = [...foot.textContent].map(c => '<span>' + (c === ' ' ? '&nbsp;' : c) + '</span>').join('');
    letters = [...foot.children];
  }

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  // Maße nur bei Größenänderung messen, nicht in jedem Bild
  let heroH = 0, vh = 0, max = 0;
  const measure = () => {
    vh = window.innerHeight;
    heroH = hero ? hero.offsetHeight : 0;
    max = document.documentElement.scrollHeight - vh;
  };
  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);

  let last = window.scrollY, shift = 0, vel = 0, running = false, lastN = -1, lastFoot = -1;
  const heroDone = { v: false };

  function frame() {
    const y = window.scrollY;
    const dy = y - last;
    last = y;

    // Erst alles lesen ...
    const paraR = para ? para.getBoundingClientRect() : null;
    const parR = pars.map(el => el.getBoundingClientRect());
    const footR = foot ? foot.getBoundingClientRect() : null;

    // ... dann schreiben
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

    // Hero: Foto wächst, Text gleitet weg, Laufschrift zieht mit dem Scrollen an
    vel += (dy - vel) * 0.12;
    if (hero && y < heroH) {
      const p = clamp(y / heroH);
      hero.style.setProperty('--grow', (1 + p * 0.6).toFixed(3));
      fade.forEach((el, i) => {
        el.style.opacity = 1 - clamp(p * 1.8);
        el.style.translate = '0 ' + (-p * (i === 2 ? 40 : 120)).toFixed(1) + 'px';
      });
      heroDone.v = false;
      shift -= vel * 0.6;
      tracks.forEach(t => {
        const half = t._half || (t._half = t.scrollWidth / 2);
        const x = half ? ((shift % half) - half) % half : 0;
        t.style.translate = x.toFixed(1) + 'px 0';
      });
    } else if (hero && !heroDone.v) {
      hero.style.setProperty('--grow', '1.6');
      fade.forEach(el => { el.style.opacity = 0; });
      heroDone.v = true;
    }

    // Projektnamen leuchten nacheinander auf
    if (paraR) {
      const n = Math.round(clamp((vh * 0.85 - paraR.top) / (paraR.height + vh * 0.35)) * names.length);
      if (n !== lastN) { names.forEach((el, i) => el.classList.toggle('lit', i < n)); lastN = n; }
    }

    // Parallaxe in Fotos, nur wenn sichtbar
    pars.forEach((el, i) => {
      const r = parR[i];
      if (r.bottom < 0 || r.top > vh) return;
      const p = clamp((vh - r.top) / (vh + r.height));
      el.style.setProperty('--py', ((0.5 - p) * r.height * 0.14).toFixed(1) + 'px');
    });

    // Footer-Name: Buchstaben steigen gestaffelt auf
    if (footR && footR.top < vh) {
      const p = clamp((vh - footR.top) / (footR.height * 0.9));
      const q = Math.round(p * 200);
      if (q !== lastFoot) {
        lastFoot = q;
        letters.forEach((l, i) => l.style.setProperty('--fy', ((1 - clamp(p * 1.4 - i * 0.04)) * 90).toFixed(1) + '%'));
      }
    }

    // Nur weiterlaufen, solange sich etwas bewegt
    if (dy !== 0 || Math.abs(vel) > 0.05) requestAnimationFrame(frame);
    else running = false;
  }
  const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
  kick();
})();

/* Leistungen: Beschreibung beim Überfahren */
(function () {
  const out = document.querySelector('[data-desc-out]');
  if (!out) return;
  const base = out.textContent;
  document.querySelectorAll('.services li[data-desc]').forEach(li => {
    const on = () => { out.textContent = li.dataset.desc; };
    const off = () => { out.textContent = base; };
    li.addEventListener('mouseenter', on);
    li.addEventListener('focus', on);
    li.addEventListener('mouseleave', off);
    li.addEventListener('blur', off);
  });
})();

/* Hörprobe mit Wellenform aus der echten Aufnahme */
(function () {
  const root = document.querySelector('[data-player]');
  if (!root) return;
  const peaks = [0,0.02,0.03,0.06,0.06,0.06,0.13,0.36,0.25,0.19,0.13,0.12,0.54,0.41,0.31,0.31,0.4,0.32,0.46,0.3,0.28,0.28,0.23,0.03,0.01,0.03,0.13,0.06,0.01,0.97,1,0.49,0.5,0.79,0.43,0.5,0.44,0.38,0.46,0.55,0.58,0.52,0.44,0.51,0.6,0.34,0.47,0.37,0.35,0.41,0.38,0.51,0.47,0.31,0.53,0.65,0.39,0.43,0.27,0.48,0.54,0.69,0.47,0.58,0.16,0.94,0.64,0.58,0.53,0.52,0.45,0.61,0.48,0.27,0.54,0.43,0.44,0.51,0.52,0.45,0.43,0.5,0.47,0.68,0.33,0.59,0.57,0.66,0.41,0.47,0.46,0.61,0.83,0.62,0.62,0.18,0.61,0.85,0.52,0.38,0.18,0.78,0.57,0.22,0.39,0.43,0.57,0.66,0.61,0.49,0.66,0.71,0.48,0.61,0.53,0.3,0.19,0.27,0.07,0.04];
  const audio = root.querySelector('[data-audio]');
  const btn = root.querySelector('[data-play]');
  const wave = root.querySelector('[data-wave]');
  const time = root.querySelector('[data-time]');
  const narrow = window.matchMedia('(max-width: 640px)').matches;
  const list = narrow ? peaks.filter((_, i) => i % 2 === 0) : peaks;
  const bars = list.map(p => {
    const b = document.createElement('i');
    b.style.height = Math.max(4, p * 100) + '%';
    wave.appendChild(b);
    return b;
  });
  root.classList.add('is-ready');
  const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); // Uhrzeit-Format, taste-skill-ignore
  const dur = () => audio.duration || 45;
  function paint() {
    const r = audio.currentTime / dur();
    const n = Math.round(r * bars.length);
    bars.forEach((b, i) => b.classList.toggle('on', i < n));
    time.textContent = fmt(audio.currentTime) + ' / ' + fmt(dur()); // taste-skill-ignore
    wave.setAttribute('aria-valuenow', Math.round(audio.currentTime));
  }
  btn.addEventListener('click', () => { audio.paused ? audio.play() : audio.pause(); });
  audio.addEventListener('play', () => { root.classList.add('is-playing'); btn.setAttribute('aria-label', 'Hörprobe pausieren'); });
  audio.addEventListener('pause', () => { root.classList.remove('is-playing'); btn.setAttribute('aria-label', 'Hörprobe abspielen'); });
  audio.addEventListener('timeupdate', paint);
  audio.addEventListener('loadedmetadata', paint);
  wave.addEventListener('click', e => {
    const r = wave.getBoundingClientRect();
    audio.currentTime = ((e.clientX - r.left) / r.width) * dur();
    paint();
  });
  wave.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') audio.currentTime = Math.min(dur(), audio.currentTime + 5);
    else if (e.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 5);
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); btn.click(); }
    else return;
    paint();
  });
})();

/* Credits: Trackliste mit einem gemeinsamen Player */
(function () {
  const list = document.querySelector('[data-tracks]');
  const audio = document.querySelector('[data-track-audio]');
  if (!list || !audio) return;
  const narrow = window.matchMedia('(max-width: 640px)').matches;
  const rows = [...list.querySelectorAll('.track')].map(li => {
    const wave = li.querySelector('.track__wave');
    let peaks = li.dataset.peaks.split(',').map(Number);
    if (narrow) peaks = peaks.filter((_, i) => i % 2 === 0);
    const bars = peaks.map(p => {
      const b = document.createElement('i');
      b.style.height = Math.max(6, p * 100) + '%';
      wave.appendChild(b);
      return b;
    });
    return { li, wave, bars, btn: li.querySelector('.track__play'), title: li.querySelector('.track__title').textContent };
  });
  let cur = null;
  const dur = () => audio.duration || 30;

  function paint() {
    if (!cur) return;
    const n = Math.round(audio.currentTime / dur() * cur.bars.length);
    cur.bars.forEach((b, i) => b.classList.toggle('on', i < n));
    cur.wave.setAttribute('aria-valuenow', Math.round(audio.currentTime));
  }
  function select(row, at) {
    if (cur !== row) {
      if (cur) {
        cur.li.classList.remove('is-active', 'is-playing');
        cur.bars.forEach(b => b.classList.remove('on'));
        cur.btn.setAttribute('aria-label', cur.title + ' abspielen');
        cur.wave.tabIndex = -1;
      }
      cur = row;
      row.li.classList.add('is-active');
      row.wave.tabIndex = 0;
      audio.src = row.li.dataset.src;
    }
    if (at != null) {
      const go = () => { audio.currentTime = at * dur(); paint(); };
      audio.readyState > 0 ? go() : audio.addEventListener('loadedmetadata', go, { once: true });
    }
    audio.play();
  }
  rows.forEach(row => {
    row.btn.addEventListener('click', () => {
      if (cur === row && !audio.paused) audio.pause(); else select(row);
    });
    row.wave.addEventListener('click', e => {
      const r = row.wave.getBoundingClientRect();
      select(row, (e.clientX - r.left) / r.width);
    });
    row.wave.addEventListener('keydown', e => {
      if (cur !== row) return;
      if (e.key === 'ArrowRight') audio.currentTime = Math.min(dur(), audio.currentTime + 3);
      else if (e.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 3);
      else return;
      e.preventDefault(); paint();
    });
  });
  audio.addEventListener('play', () => { if (cur) { cur.li.classList.add('is-playing'); cur.btn.setAttribute('aria-label', cur.title + ' pausieren'); } });
  audio.addEventListener('pause', () => { if (cur) { cur.li.classList.remove('is-playing'); cur.btn.setAttribute('aria-label', cur.title + ' abspielen'); } });
  audio.addEventListener('timeupdate', paint);
  // Am Ende automatisch den nächsten Song
  audio.addEventListener('ended', () => {
    const i = rows.indexOf(cur);
    if (i > -1 && i < rows.length - 1) select(rows[i + 1]);
  });
})();

/* Immer nur eine Aufnahme gleichzeitig */
document.addEventListener('play', e => {
  document.querySelectorAll('audio').forEach(a => { if (a !== e.target) a.pause(); });
}, true);

/* Kontaktformular: öffnet das Mailprogramm mit fertig ausgefüllter Nachricht */
(function () {
  const form = document.querySelector('[data-form]');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    const subject = 'Anfrage: ' + d.get('thema') + ' – ' + d.get('name');
    const body = d.get('nachricht') + '\n\n' + d.get('name') + '\n' + d.get('email');
    window.location.href = 'mailto:prodbygamaa@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });
})();

/* E-Mail-Adresse auf volle Breite einpassen */
(function () {
  const el = document.querySelector('[data-fit]');
  if (!el) return;
  function fit() {
    if (window.innerWidth <= 640) { el.style.fontSize = ''; return; }
    el.style.fontSize = '100px';
    const pad = parseFloat(getComputedStyle(el).paddingLeft) * 2;
    const avail = el.clientWidth - pad;
    const r = document.createRange(); r.selectNodeContents(el);
    el.style.fontSize = Math.floor(100 * avail / r.getBoundingClientRect().width * 0.98) + 'px';
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
  window.addEventListener('resize', fit);
})();
