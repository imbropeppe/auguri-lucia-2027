(() => {
  'use strict';

  /* =========================================================
     1. SOFT PASTEL CONFETTI & FIREWORKS CANVAS
     ========================================================= */
  const canvas = document.getElementById('celebration-canvas');
  const ctx = canvas.getContext('2d');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PASTEL_PALETTE = [
    '#E8A8C6', // petal rose
    '#F4C8DD', // blush pink
    '#D58AB2', // dusty rose
    '#C4ACE6', // soft lavender
    '#DFCCF7', // whisper lilac
    '#A486CF', // muted violet
    '#F7DCE9', // rose pearl
    '#FFFFFF'  // luminous sparkle
  ];

  let width = 0;
  let height = 0;
  const particles = [];
  const ambientStars = [];

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initAmbientStars() {
    ambientStars.length = 0;
    const count = prefersReducedMotion ? 10 : Math.min(32, Math.floor(width / 42));
    for (let i = 0; i < count; i++) {
      ambientStars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.4 + Math.random() * 2.2,
        vy: -0.15 - Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
        color: PASTEL_PALETTE[Math.floor(Math.random() * (PASTEL_PALETTE.length - 1))]
      });
    }
  }

  function spawnBurst(originX, originY, count = 65, power = 1) {
    if (prefersReducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = (2.6 + Math.random() * 6.8) * power;
      const shapes = ['circle', 'ribbon', 'star'];
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2 * power,
        size: 3.5 + Math.random() * 5.5,
        color: PASTEL_PALETTE[Math.floor(Math.random() * PASTEL_PALETTE.length)],
        alpha: 1,
        decay: 0.01 + Math.random() * 0.011,
        gravity: 0.11 + Math.random() * 0.05,
        drag: 0.985,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.18,
        shape: shapes[Math.floor(Math.random() * shapes.length)]
      });
    }
  }

  function drawStar(x, y, radius, rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * (radius * 0.34), Math.sin(a + Math.PI / 4) * (radius * 0.34));
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function animateCanvas(timestamp) {
    ctx.clearRect(0, 0, width, height);

    // Subtle drifting ambient sparkles
    for (const star of ambientStars) {
      if (!prefersReducedMotion) {
        star.y += star.vy;
        if (star.y < -12) {
          star.y = height + 12;
          star.x = Math.random() * width;
        }
      }
      const twinkle = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(timestamp * 0.002 + star.phase));
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = star.color;
      drawStar(star.x, star.y, star.r * 2.1, star.phase);
    }

    // Active celebratory particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vr;
      p.alpha -= p.decay;

      if (p.alpha <= 0.01) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'ribbon') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillRect(-p.size * 0.7, -p.size * 0.3, p.size * 1.4, p.size * 0.6);
        ctx.restore();
      } else {
        drawStar(p.x, p.y, p.size, p.rotation);
      }
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(animateCanvas);
  }

  resizeCanvas();
  initAmbientStars();
  window.addEventListener('resize', () => {
    resizeCanvas();
    initAmbientStars();
  });
  requestAnimationFrame(animateCanvas);

  /* =========================================================
     2. TOAST HELPER & CELEBRATION TRIGGERS
     ========================================================= */
  const toastEl = document.getElementById('toast');
  let toastTimeout = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove('visible');
    }, 2800);
  }

  const celebrateBtn = document.getElementById('celebrate-btn');
  const headerSparkleBtn = document.getElementById('header-sparkle-btn');
  const finaleBtn = document.getElementById('finale-btn');
  const cheersCounter = document.getElementById('cheers-counter');

  let cheersCount = 0;
  const CHEERS_MESSAGES = [
    'Cin cin Lucia! Che il 2027 inizi col botto ✨',
    'Un altro brindisi per un anno pazzerello! 🥂',
    'Pioggia di scintille rosa e lilla tutta per te 🌸',
    'Così si festeggia il 2027! Avanti tutta! 💜',
    'Modalità anno pazzerello ufficialmente attivata! 🎉'
  ];

  function launchFireworksSequence(bursts = 4) {
    for (let i = 0; i < bursts; i++) {
      setTimeout(() => {
        const x = width * (0.2 + Math.random() * 0.6);
        const y = height * (0.22 + Math.random() * 0.36);
        spawnBurst(x, y, 72, 1.15);
      }, i * 280);
    }
  }

  celebrateBtn.addEventListener('click', (e) => {
    cheersCount += 1;
    const rect = celebrateBtn.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 75, 1.1);
    setTimeout(() => {
      spawnBurst(width * 0.25, height * 0.34, 48, 0.95);
      spawnBurst(width * 0.75, height * 0.34, 48, 0.95);
    }, 180);

    const msg = CHEERS_MESSAGES[(cheersCount - 1) % CHEERS_MESSAGES.length];
    showToast(msg);
    cheersCounter.textContent =
      cheersCount === 1
        ? '1 brindisi lanciato per il 2027 di Lucia ✨'
        : `${cheersCount} brindisi lanciati per il 2027 di Lucia ✨`;
  });

  headerSparkleBtn.addEventListener('click', () => {
    spawnBurst(width * 0.5, height * 0.28, 60, 1);
    showToast('Scintille di buon 2027 per Lucia ✦');
  });

  finaleBtn.addEventListener('click', () => {
    launchFireworksSequence(6);
    showToast('🎆 Gran finale 2027 acceso per te, Lucia!');
  });

  // Gentle welcome sparkle right after load
  window.addEventListener('load', () => {
    setTimeout(() => {
      spawnBurst(width * 0.5, height * 0.26, 42, 0.85);
    }, 550);
  });

  /* =========================================================
     3. LIVE COUNTDOWN TO 2027
     ========================================================= */
  const targetDate = new Date(2027, 0, 1, 0, 0, 0); // Local midnight Jan 1, 2027
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMinutes = document.getElementById('cd-minutes');
  const cdSeconds = document.getElementById('cd-seconds');
  const cdGrid = document.getElementById('countdown-grid');
  const cdLabel = document.getElementById('countdown-label');
  const cdArrived = document.getElementById('countdown-arrived');

  let midnightCelebrated = false;

  function pad(num) {
    return String(num).padStart(2, '0');
  }

  function updateCountdown() {
    const now = new Date();
    const diff = targetDate.getTime() - now.getTime();

    if (diff <= 0) {
      cdGrid.classList.add('hidden');
      cdLabel.textContent = 'È ufficialmente il tuo anno';
      cdArrived.classList.remove('hidden');
      if (!midnightCelebrated) {
        midnightCelebrated = true;
        launchFireworksSequence(6);
      }
      return;
    }

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    cdDays.textContent = pad(days);
    cdHours.textContent = pad(hours);
    cdMinutes.textContent = pad(minutes);
    cdSeconds.textContent = pad(seconds);
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* =========================================================
     4. INTERACTIVE "PROFEZIE PAZZERELLE" ORACLE
     ========================================================= */
  const PROPHECIES = [
    {
      emoji: '🌸',
      text: 'Un viaggio deciso all’ultimo minuto, con la valigia chiusa in dieci minuti e la colonna sonora perfetta.',
      level: 'Livello di pazzia: deliziosamente imprevedibile'
    },
    {
      emoji: '🪩',
      text: 'Una serata nata “solo per un aperitivo veloce” che diventa una delle storie più divertenti dell’anno.',
      level: 'Livello di pazzia: brillantini nell’aria'
    },
    {
      emoji: '✨',
      text: 'Un colpo di fortuna totalmente inaspettato in un mercoledì qualunque che ti strappa un sorriso enorme.',
      level: 'Livello di pazzia: magia pura'
    },
    {
      emoji: '🦋',
      text: 'Il coraggio di dire “sì, proviamoci!” a un’idea folle che si rivela la scelta più bella del 2027.',
      level: 'Livello di pazzia: ali leggere'
    },
    {
      emoji: '🥂',
      text: 'Un brindisi sotto le stelle con le persone giuste e risate fino alle lacrime senza guardare l’orologio.',
      level: 'Livello di pazzia: felicità contagiosa'
    },
    {
      emoji: '🎀',
      text: 'Un desiderio che tenevi nel cassetto da un po’ e che quest’anno decide finalmente di bussare alla porta.',
      level: 'Livello di pazzia: tempismo perfetto'
    },
    {
      emoji: '🌙',
      text: 'Una chiacchierata notturna piena di progetti strampalati… e almeno due che diventano realtà.',
      level: 'Livello di pazzia: sogni ad occhi aperti'
    },
    {
      emoji: '💜',
      text: 'Dodici mesi di energia buona, zero rimpianti e tanta voglia di sorprenderti ancora.',
      level: 'Livello di pazzia: 100% Lucia'
    }
  ];

  const oracleCard = document.getElementById('oracle-card');
  const oracleBadge = document.getElementById('oracle-badge');
  const oracleEmoji = document.getElementById('oracle-emoji');
  const oracleQuote = document.getElementById('oracle-quote');
  const oracleSub = document.getElementById('oracle-sub');
  const nextWishBtn = document.getElementById('next-wish-btn');

  let currentProphecy = 0;

  nextWishBtn.addEventListener('click', () => {
    currentProphecy = (currentProphecy + 1) % PROPHECIES.length;
    const item = PROPHECIES[currentProphecy];

    oracleCard.classList.add('is-switching');
    const rect = nextWishBtn.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top, 36, 0.8);

    setTimeout(() => {
      oracleBadge.textContent = `Profezia #${pad(currentProphecy + 1)}`;
      oracleEmoji.textContent = item.emoji;
      oracleQuote.textContent = item.text;
      oracleSub.textContent = item.level;
      oracleCard.classList.remove('is-switching');
    }, 220);
  });

  /* =========================================================
     5. WISH CONSTELLATION (LOCAL STORAGE)
     ========================================================= */
  const STORAGE_KEY = 'lucia_2027_wishes_v1';
  const DEFAULT_WISHES = [
    'Tante risate fuori programma',
    'Un viaggio indimenticabile',
    'Giorni leggeri e pieni di colori'
  ];

  const wishForm = document.getElementById('wish-form');
  const wishInput = document.getElementById('wish-input');
  const wishSky = document.getElementById('wish-sky');

  function loadWishes() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (Array.isArray(saved) && saved.length > 0) {
        return saved;
      }
    } catch (_) {
      // ignore storage errors
    }
    return [...DEFAULT_WISHES];
  }

  function saveWishes(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 12)));
    } catch (_) {
      // ignore storage errors
    }
  }

  let wishes = loadWishes();

  function renderWishes() {
    wishSky.innerHTML = '';
    wishes.forEach((text) => {
      const pill = document.createElement('span');
      pill.className = 'wish-star';

      const glyph = document.createElement('span');
      glyph.className = 'star-glyph';
      glyph.setAttribute('aria-hidden', 'true');
      glyph.textContent = '✦';

      const label = document.createElement('span');
      label.textContent = text;

      pill.appendChild(glyph);
      pill.appendChild(label);
      wishSky.appendChild(pill);
    });
  }

  renderWishes();

  wishForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = wishInput.value.trim();
    if (!value) return;

    wishes.unshift(value);
    if (wishes.length > 12) wishes.pop();
    saveWishes(wishes);
    renderWishes();

    wishInput.value = '';
    const rect = wishForm.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top, 45, 0.9);
    showToast('Desiderio lanciato tra le stelle del 2027 ✨');
  });
})();
