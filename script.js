(() => {
  'use strict';

  /* =========================================================
     1. REAL RECORDED CHAMPAGNE AUDIO (CORK POP + FIZZ + CLINK)
        CC0 studio recordings from BigSoundBank
     ========================================================= */
  let soundEnabled = true;
  let audioCtx = null;

  const AUDIO_URLS = {
    pop: 'audio/cork-pop.mp3?v=7',
    fizz: 'audio/fizz.mp3?v=7',
    cheers: 'audio/cheers.mp3?v=7'
  };

  const rawAudioData = { pop: null, fizz: null, cheers: null };
  const decodedBuffers = { pop: null, fizz: null, cheers: null };
  let preloadStarted = false;
  let decodePromise = null;

  // Lightweight HTML5 Audio fallback (used if opened via file:// or while decoding)
  const fallbackAudio = typeof Audio === 'function'
    ? {
        pop: new Audio(AUDIO_URLS.pop),
        cheers: new Audio(AUDIO_URLS.cheers)
      }
    : null;

  if (fallbackAudio) {
    fallbackAudio.pop.preload = 'auto';
    fallbackAudio.cheers.preload = 'auto';
  }

  const soundToggle = document.getElementById('sound-toggle');
  const soundIcon = document.getElementById('sound-icon');
  const soundLabel = document.getElementById('sound-label');

  soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
    soundIcon.textContent = soundEnabled ? '🔊' : '🔇';
    soundLabel.textContent = soundEnabled ? 'Suono' : 'Muto';
  });

  function preloadRawAudio() {
    if (preloadStarted || typeof fetch !== 'function') return;
    preloadStarted = true;
    Object.entries(AUDIO_URLS).forEach(([key, url]) => {
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((arr) => {
          if (arr) rawAudioData[key] = arr;
        })
        .catch(() => {
          // Fallback HTML5 Audio will handle playback
        });
    });
  }

  function decodeAllBuffers() {
    if (!audioCtx || decodePromise) return decodePromise;
    if (typeof fetch !== 'function') return null;

    decodePromise = Promise.all(
      Object.entries(AUDIO_URLS).map(async ([key, url]) => {
        if (decodedBuffers[key]) return;
        try {
          let raw = rawAudioData[key];
          if (!raw) {
            const res = await fetch(url);
            if (!res.ok) return;
            raw = await res.arrayBuffer();
            rawAudioData[key] = raw;
          }
          // Slice so the cached ArrayBuffer stays reusable
          decodedBuffers[key] = await audioCtx.decodeAudioData(raw.slice(0));
        } catch (_) {
          // Ignore and rely on fallback if a buffer fails
        }
      })
    );
    return decodePromise;
  }

  function ensureAudioEngine() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    // Play a 1-sample silent buffer synchronously to guarantee iOS Safari unlock
    try {
      const silent = audioCtx.createBuffer(1, 1, 22050);
      const src = audioCtx.createBufferSource();
      src.buffer = silent;
      src.connect(audioCtx.destination);
      src.start(0);
    } catch (_) {
      // ignore
    }
    decodeAllBuffers();
    return true;
  }

  function playHtmlFallback() {
    if (!fallbackAudio) return;
    try {
      const pop = fallbackAudio.pop.cloneNode();
      pop.volume = 0.95;
      pop.play().catch(() => {});

      setTimeout(() => {
        if (!soundEnabled) return;
        const cheers = fallbackAudio.cheers.cloneNode();
        cheers.volume = 0.55;
        cheers.play().catch(() => {});
      }, 420);
    } catch (_) {
      // Ignore playback restriction errors
    }
  }

  function playSpumantePopSound() {
    if (!soundEnabled) return;
    try {
      if (!ensureAudioEngine() || !decodedBuffers.pop) {
        playHtmlFallback();
        return;
      }

      const now = audioCtx.currentTime;

      // 1) Real studio-recorded champagne cork POP!
      const popSrc = audioCtx.createBufferSource();
      popSrc.buffer = decodedBuffers.pop;
      const popGain = audioCtx.createGain();
      popGain.gain.setValueAtTime(1.0, now);
      popSrc.connect(popGain);
      popGain.connect(audioCtx.destination);
      popSrc.start(now);

      // 2) Real recorded sparkling effervescence (trimmed cleanly to pure fizz tail)
      if (decodedBuffers.fizz) {
        const fizzSrc = audioCtx.createBufferSource();
        fizzSrc.buffer = decodedBuffers.fizz;
        const fizzGain = audioCtx.createGain();
        const fizzStart = now + 0.06;
        const fizzDur = 1.85;

        fizzGain.gain.setValueAtTime(0.001, fizzStart);
        fizzGain.gain.linearRampToValueAtTime(0.36, fizzStart + 0.1);
        fizzGain.gain.setValueAtTime(0.32, fizzStart + 0.95);
        fizzGain.gain.exponentialRampToValueAtTime(0.001, fizzStart + fizzDur);

        fizzSrc.connect(fizzGain);
        fizzGain.connect(audioCtx.destination);
        // Start at 2.25s offset (pure crisp bubbles fizzing, no pouring splash)
        const offset = Math.min(2.25, Math.max(0, decodedBuffers.fizz.duration - fizzDur));
        fizzSrc.start(fizzStart, offset, fizzDur);
      }

      // 3) Real recorded crystal champagne flute clink ("Cin cin!")
      if (decodedBuffers.cheers) {
        const cheersSrc = audioCtx.createBufferSource();
        cheersSrc.buffer = decodedBuffers.cheers;
        const cheersGain = audioCtx.createGain();
        cheersGain.gain.setValueAtTime(0.56, now + 0.42);
        cheersSrc.connect(cheersGain);
        cheersGain.connect(audioCtx.destination);
        cheersSrc.start(now + 0.42);
      }
    } catch (_) {
      playHtmlFallback();
    }
  }

  // Start preloading the 3 small real MP3 recordings immediately
  preloadRawAudio();

  /* =========================================================
     2. CANVAS: FLYING CORK, FOAM JET, BUBBLES & PASTEL CONFETTI
     ========================================================= */
  const canvas = document.getElementById('celebration-canvas');
  const ctx = canvas.getContext('2d');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PASTEL_PALETTE = [
    '#F5C9DF', // soft blush
    '#E8A8C6', // petal rose
    '#D58AB2', // dusty rose
    '#DFCCF7', // whisper lilac
    '#C4ACE6', // soft lavender
    '#A486CF', // muted violet
    '#FFF5FA', // pearl foam
    '#FFFFFF'  // sparkle white
  ];

  let width = 0;
  let height = 0;
  const particles = [];
  const bubbles = [];
  const flyingCorks = [];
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
    const count = prefersReducedMotion ? 10 : Math.min(30, Math.floor(width / 46));
    for (let i = 0; i < count; i++) {
      ambientStars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.4 + Math.random() * 2.1,
        vy: -0.14 - Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        color: PASTEL_PALETTE[Math.floor(Math.random() * 6)]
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

  function drawGlossyBubble(b) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, b.alpha);

    const grad = ctx.createRadialGradient(
      b.x - b.r * 0.3,
      b.y - b.r * 0.3,
      b.r * 0.1,
      b.x,
      b.y,
      b.r
    );
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.55, b.tint);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.18)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle iridescent rim
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Specular highlight dot
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.34, Math.max(1.1, b.r * 0.24), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFlyingCork(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rotation);
    ctx.globalAlpha = Math.max(0, c.alpha);

    // Mushroom champagne cork shape
    ctx.fillStyle = '#E5C3AF';
    ctx.strokeStyle = '#BE937E';
    ctx.lineWidth = 1.4;

    // Stem
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(-7, -2, 14, 15, 3);
    } else {
      ctx.rect(-7, -2, 14, 15);
    }
    ctx.fill();
    ctx.stroke();

    // Rounded cap
    ctx.fillStyle = '#F2D6C6';
    ctx.beginPath();
    ctx.ellipse(0, -6, 11, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft blush foil top
    ctx.fillStyle = '#F0BDD7';
    ctx.beginPath();
    ctx.ellipse(0, -9, 9.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function launchCork(x, y) {
    // Bottle leans slightly left (-14deg), so mouth points up-and-left
    flyingCorks.push({
      x,
      y,
      vx: -3.2 - Math.random() * 2.2,
      vy: -13.5 - Math.random() * 2.5,
      gravity: 0.36,
      rotation: -0.25,
      vr: -0.24 - Math.random() * 0.12,
      alpha: 1,
      life: 0
    });
  }

  function spawnFoamJet(originX, originY) {
    // Directional spray jet out of the bottle neck (pointing up-left ~ -106deg)
    const baseAngle = (-106 * Math.PI) / 180;

    // 0) Creamy expanding foam puffs directly at the bottle lip
    for (let i = 0; i < 14; i++) {
      const spread = (Math.random() - 0.5) * 0.9;
      const angle = baseAngle + spread;
      const speed = 1.4 + Math.random() * 3.4;
      bubbles.push({
        x: originX + (Math.random() - 0.5) * 8,
        y: originY + (Math.random() - 0.5) * 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 7 + Math.random() * 11,
        gravity: 0.04,
        drag: 0.95,
        wobble: Math.random() * Math.PI * 2,
        tint: 'rgba(255, 248, 252, 0.92)',
        alpha: 0.92,
        decay: 0.022 + Math.random() * 0.012
      });
    }

    // 1) Lush glossy champagne bubbles spraying up and arching gracefully
    const bubbleTints = [
      'rgba(248, 207, 228, 0.8)',
      'rgba(227, 209, 248, 0.78)',
      'rgba(255, 244, 250, 0.9)',
      'rgba(237, 185, 215, 0.74)'
    ];
    for (let i = 0; i < 58; i++) {
      const spread = (Math.random() - 0.5) * 0.68;
      const angle = baseAngle + spread;
      const speed = 4.6 + Math.random() * 10.6;
      bubbles.push({
        x: originX + (Math.random() - 0.5) * 10,
        y: originY + (Math.random() - 0.5) * 8,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 3.2 + Math.random() * 8.5,
        gravity: 0.12 + Math.random() * 0.08,
        drag: 0.978,
        wobble: Math.random() * Math.PI * 2,
        tint: bubbleTints[Math.floor(Math.random() * bubbleTints.length)],
        alpha: 0.96,
        decay: 0.007 + Math.random() * 0.009
      });
    }

    // 2) Pastel confetti ribbons & sparkling stars erupting in a wider celebratory fan
    const shapes = ['ribbon', 'star', 'circle'];
    for (let i = 0; i < 82; i++) {
      const spread = (Math.random() - 0.5) * 1.45;
      const angle = baseAngle + spread;
      const speed = 3.8 + Math.random() * 10.2;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 4 + Math.random() * 6,
        color: PASTEL_PALETTE[Math.floor(Math.random() * PASTEL_PALETTE.length)],
        alpha: 1,
        decay: 0.0075 + Math.random() * 0.0085,
        gravity: 0.13 + Math.random() * 0.05,
        drag: 0.984,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        shape: shapes[Math.floor(Math.random() * shapes.length)]
      });
    }
  }

  function spawnSecondaryStream(originX, originY) {
    const baseAngle = (-106 * Math.PI) / 180;
    for (let i = 0; i < 18; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * 0.45;
      const speed = 3.8 + Math.random() * 6.8;
      bubbles.push({
        x: originX + (Math.random() - 0.5) * 6,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 2.8 + Math.random() * 6.2,
        gravity: 0.1,
        drag: 0.98,
        wobble: Math.random() * Math.PI * 2,
        tint: Math.random() > 0.5 ? 'rgba(255, 244, 250, 0.88)' : 'rgba(244, 204, 226, 0.78)',
        alpha: 0.92,
        decay: 0.009 + Math.random() * 0.008
      });
    }
  }

  function spawnSkyBurst(x, y, count = 48) {
    const shapes = ['star', 'ribbon', 'circle'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 2.4 + Math.random() * 5.8;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 3.6 + Math.random() * 5.2,
        color: PASTEL_PALETTE[Math.floor(Math.random() * PASTEL_PALETTE.length)],
        alpha: 1,
        decay: 0.011 + Math.random() * 0.009,
        gravity: 0.09,
        drag: 0.982,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.18,
        shape: shapes[Math.floor(Math.random() * shapes.length)]
      });
    }
  }

  function spawnGentleFizzBubble(originX, originY) {
    const baseAngle = (-104 * Math.PI) / 180 + (Math.random() - 0.5) * 0.45;
    const speed = 1.6 + Math.random() * 2.4;
    bubbles.push({
      x: originX + (Math.random() - 0.5) * 8,
      y: originY,
      vx: Math.cos(baseAngle) * speed,
      vy: Math.sin(baseAngle) * speed,
      r: 2.4 + Math.random() * 5.2,
      gravity: -0.02, // gentle buoyant rise
      drag: 0.99,
      wobble: Math.random() * Math.PI * 2,
      tint: Math.random() > 0.5 ? 'rgba(248, 210, 230, 0.72)' : 'rgba(226, 208, 248, 0.72)',
      alpha: 0.88,
      decay: 0.009 + Math.random() * 0.006
    });
  }

  function animateCanvas(timestamp) {
    ctx.clearRect(0, 0, width, height);

    // Ambient floating pastel sparkles
    for (const star of ambientStars) {
      if (!prefersReducedMotion) {
        star.y += star.vy;
        if (star.y < -12) {
          star.y = height + 12;
          star.x = Math.random() * width;
        }
      }
      const twinkle = 0.24 + 0.46 * (0.5 + 0.5 * Math.sin(timestamp * 0.002 + star.phase));
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = star.color;
      drawStar(star.x, star.y, star.r * 2.1, star.phase);
    }

    // Confetti & sparkles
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
        ctx.arc(p.x, p.y, p.size * 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'ribbon') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillRect(-p.size * 0.78, -p.size * 0.28, p.size * 1.56, p.size * 0.56);
        ctx.restore();
      } else {
        drawStar(p.x, p.y, p.size, p.rotation);
      }
    }

    // Champagne bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.vx *= b.drag;
      b.vy = b.vy * b.drag + b.gravity;
      b.wobble += 0.08;
      b.x += b.vx + Math.sin(b.wobble) * 0.32;
      b.y += b.vy;
      b.alpha -= b.decay;

      if (b.alpha <= 0.01 || b.y < -40 || b.y > height + 40) {
        bubbles.splice(i, 1);
        continue;
      }
      drawGlossyBubble(b);
    }

    // Flying corks
    for (let i = flyingCorks.length - 1; i >= 0; i--) {
      const c = flyingCorks[i];
      c.vy += c.gravity;
      c.x += c.vx;
      c.y += c.vy;
      c.rotation += c.vr;
      c.life += 1;
      if (c.life > 58) c.alpha -= 0.035;

      if (c.alpha <= 0.01 || c.y > height + 80) {
        flyingCorks.splice(i, 1);
        continue;
      }
      drawFlyingCork(c);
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
     3. INTERACTIVE SPUMANTE UNCORKING SEQUENCE
     ========================================================= */
  const bottleStage = document.getElementById('bottle-stage');
  const bottleTrigger = document.getElementById('bottle-trigger');
  const mouthAnchor = document.getElementById('bottle-mouth-anchor');
  const stappaBtn = document.getElementById('stappa-btn');
  const stappaLabel = document.getElementById('stappa-label');
  const cheersCounter = document.getElementById('cheers-counter');
  const toastEl = document.getElementById('toast');
  const tipsyModal = document.getElementById('tipsy-modal');
  const tipsyTag = document.getElementById('tipsy-tag');
  const tipsyEmoji = document.getElementById('tipsy-emoji');
  const tipsyTitle = document.getElementById('tipsy-title');
  const tipsyText = document.getElementById('tipsy-text');
  const tipsyChoicePrompt = document.getElementById('tipsy-choice-prompt');
  const tipsyWaterBtn = document.getElementById('tipsy-water-btn');
  const tipsyWaterLabel = document.getElementById('tipsy-water-label');
  const choiceDivider = document.getElementById('choice-divider');
  const tipsyMoreBtn = document.getElementById('tipsy-more-btn');
  const waterBadge = document.getElementById('water-badge');
  const popDots = document.querySelectorAll('.pop-dot');

  const MAX_BOTTLES = 6;
  let cheersCount = 0;
  let isAnimating = false;
  let fizzInterval = null;
  let toastTimeout = null;
  let waterMode = false;
  let isGateLocked = true;

  const CHEERS_MESSAGES = [
    'POP! 🍾 Cin cin Lucia! Dai, stappane almeno un’altra! 🥂',
    'Due bottiglie! Piano con lo spumante, Lucia! 😅🍾',
    'Terza bottiglia! Il 2027 parte decisamente forte! 🌸💜',
    'Quarta bottiglia?! Qui scatta il controllo bollicine! 😂🥂',
    'Quinta bottiglia! Attenzione: è rimasta solo l’ultima! 🍾👀',
    'Sesta bottiglia!! Bottiglia finita, non ne restano più! 🍾😱'
  ];

  function updatePopDots(count) {
    // Fill 2 pastel dots per cycle (2, 4, 6)
    const filled = count === 0 ? 0 : ((count - 1) % 2) + 1;
    popDots.forEach((dot, idx) => {
      dot.classList.toggle('is-filled', idx < filled);
    });
  }

  function openTipsyModal(count) {
    if (!tipsyModal) return;

    const isCellarEmpty = count >= MAX_BOTTLES;

    if (count === 2) {
      if (tipsyTag) tipsyTag.textContent = '🥂 Avviso Bollicine';
      if (tipsyEmoji) tipsyEmoji.textContent = '🍾😅';
      if (tipsyTitle) tipsyTitle.textContent = 'Ehi Lucia, piano con lo spumante!';
      if (tipsyText) {
        tipsyText.innerHTML =
          'Siamo già a <strong>2 bottiglie</strong> stappate! Va bene un anno pazzerello, ma non bere troppo… altrimenti il 1° gennaio ti svegli direttamente nel <strong>2028</strong>! 😂';
      }
    } else if (count === 4) {
      if (tipsyTag) tipsyTag.textContent = '🥂 Allarme Bollicine';
      if (tipsyEmoji) tipsyEmoji.textContent = '🥂😂';
      if (tipsyTitle) tipsyTitle.textContent = 'Ancora?! Siamo già a 4 bottiglie!';
      if (tipsyText) {
        tipsyText.innerHTML =
          'Lucia, <strong>4 bottiglie</strong> stappate! Di questo passo entri direttamente nel <strong>2029</strong>… sicura di non voler passare all’acqua? 😂💧';
      }
    } else {
      if (tipsyTag) tipsyTag.textContent = '🍾 Fine delle bollicine';
      if (tipsyEmoji) tipsyEmoji.textContent = '🍾😱';
      if (tipsyTitle) tipsyTitle.textContent = 'Bottiglia finita!';
      if (tipsyText) {
        tipsyText.innerHTML =
          `<strong>${count} bottiglie su ${MAX_BOTTLES}</strong> stappate, Lucia! Non c’è rimasta nemmeno una goccia di spumante… adesso si passa davvero all’acqua! 😂💧🥂`;
      }
    }

    if (tipsyChoicePrompt) tipsyChoicePrompt.style.display = isCellarEmpty ? 'none' : '';
    if (choiceDivider) choiceDivider.style.display = isCellarEmpty ? 'none' : '';
    if (tipsyMoreBtn) tipsyMoreBtn.style.display = isCellarEmpty ? 'none' : '';
    if (tipsyWaterLabel) {
      tipsyWaterLabel.textContent = isCellarEmpty
        ? 'Ok, bottiglia finita… passo all’acqua!'
        : 'Promesso, passo all’acqua';
    }

    tipsyModal.classList.add('is-open');
    tipsyModal.setAttribute('aria-hidden', 'false');
    if (tipsyWaterBtn) tipsyWaterBtn.focus();
  }

  function closeTipsyModal(toastMessage) {
    if (!tipsyModal) return;
    tipsyModal.classList.remove('is-open');
    tipsyModal.setAttribute('aria-hidden', 'true');
    if (toastMessage) showToast(toastMessage);
  }

  function activateWaterMode() {
    const cellarEmpty = cheersCount >= MAX_BOTTLES;
    waterMode = true;
    clearInterval(fizzInterval);

    bottleStage.classList.remove('is-popped', 'is-recoil', 'is-bursting', 'is-shaking');
    bottleStage.classList.add('is-water-mode');

    bottleTrigger.disabled = true;
    bottleTrigger.setAttribute('aria-disabled', 'true');
    bottleTrigger.setAttribute(
      'aria-label',
      cellarEmpty ? 'Bottiglia finita: spumante terminato' : 'Spumante chiuso: modalità acqua attivata'
    );

    stappaBtn.disabled = true;
    stappaBtn.classList.add('is-water-locked');
    stappaLabel.textContent = cellarEmpty
      ? '🍾 Bottiglia finita — ora solo acqua 💧'
      : '💧 Modalità acqua attivata';

    if (waterBadge) {
      waterBadge.textContent = cellarEmpty
        ? '🍾 Bottiglia finita! Ora solo acqua 💧'
        : '💧 Pausa acqua — stop bollicine!';
      waterBadge.setAttribute('aria-hidden', 'false');
    }

    cheersCounter.textContent = cellarEmpty
      ? 'Missione compiuta Lucia: 6 bottiglie su 6, bottiglia finita! Buon 2027! 😂💜'
      : `Brava Lucia! ${cheersCount} bottiglie bastano e avanzano — ora solo acqua 💧✨`;
    closeTipsyModal(
      cellarEmpty
        ? 'Bottiglia finita! Ora solo acqua 💧💜'
        : 'Scelta saggia! Ora solo acqua 💧💜'
    );
  }

  if (tipsyWaterBtn) {
    tipsyWaterBtn.addEventListener('click', activateWaterMode);
  }
  if (tipsyMoreBtn) {
    tipsyMoreBtn.addEventListener('click', () => {
      stappaBtn.disabled = false;
      bottleTrigger.disabled = false;
      closeTipsyModal('Modalità Capodanno senza freni: puoi stappare ancora! 😜🍾');
    });
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove('visible');
    }, 2800);
  }

  function getMouthScreenPosition() {
    const rect = mouthAnchor.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    };
  }

  function startOngoingFizz() {
    clearInterval(fizzInterval);
    let ticks = 0;
    fizzInterval = setInterval(() => {
      ticks += 1;
      const pos = getMouthScreenPosition();
      spawnGentleFizzBubble(pos.x, pos.y);
      if (ticks > 38) {
        clearInterval(fizzInterval);
      }
    }, 115);
  }

  function triggerSpumantePop() {
    if (isAnimating || waterMode || isGateLocked) return;
    isAnimating = true;
    stappaBtn.disabled = true;
    clearInterval(fizzInterval);

    // Unlock Web Audio synchronously inside user gesture (required on iOS Safari)
    if (soundEnabled) {
      try {
        ensureAudioEngine();
      } catch (_) {
        // ignore
      }
    }

    // If already popped, briefly re-cork before shaking again for a crisp replay
    const wasPopped = bottleStage.classList.contains('is-popped');
    bottleStage.classList.remove('is-popped', 'is-recoil', 'is-bursting', 'is-shaking');
    void bottleStage.offsetWidth; // force reflow for CSS animations

    const startShake = () => {
      bottleStage.classList.add('is-shaking');
      stappaLabel.textContent = '✨ Agita lo spumante...';

      setTimeout(() => {
        bottleStage.classList.remove('is-shaking');
        bottleStage.classList.add('is-popped', 'is-recoil', 'is-bursting');

        const mouth = getMouthScreenPosition();
        const stageRect = bottleStage.getBoundingClientRect();
        const foamHalo = document.getElementById('foam-halo');
        if (foamHalo) {
          foamHalo.style.left = `${mouth.x - stageRect.left}px`;
          foamHalo.style.top = `${mouth.y - stageRect.top}px`;
        }

        playSpumantePopSound();

        if (!prefersReducedMotion) {
          launchCork(mouth.x, mouth.y);
          spawnFoamJet(mouth.x, mouth.y);

          // Pressurized follow-up foam waves streaming right out of the bottle neck
          setTimeout(() => {
            const p = getMouthScreenPosition();
            spawnSecondaryStream(p.x, p.y);
          }, 95);
          setTimeout(() => {
            const p = getMouthScreenPosition();
            spawnSecondaryStream(p.x, p.y);
          }, 190);

          // Secondary pastel sparkle bursts up in the sky
          setTimeout(() => {
            spawnSkyBurst(width * 0.28, height * 0.26, 44);
          }, 240);
          setTimeout(() => {
            spawnSkyBurst(width * 0.72, height * 0.24, 44);
          }, 400);

          startOngoingFizz();
        }

        cheersCount += 1;
        updatePopDots(cheersCount);
        const msgIndex = Math.min(cheersCount - 1, CHEERS_MESSAGES.length - 1);
        showToast(CHEERS_MESSAGES[msgIndex]);

        if (cheersCount === 1) {
          cheersCounter.innerHTML = '<strong>1/2</strong> — dai, almeno un’altra stappatura! 🥂';
        } else if (cheersCount === 2) {
          cheersCounter.textContent = '2 bottiglie stappate… ehi Lucia, piano con lo spumante! 😉🥂';
        } else if (cheersCount === 4) {
          cheersCounter.textContent = '4 bottiglie stappate… ma quante ne stappi?! 😂🥂';
        } else if (cheersCount === 5) {
          cheersCounter.textContent = '5 bottiglie stappate — ne resta solo una! 🍾';
        } else if (cheersCount >= MAX_BOTTLES) {
          cheersCounter.textContent = '6 bottiglie stappate — bottiglia finita! 🍾😂';
        } else {
          cheersCounter.textContent = `${cheersCount} bottiglie stappate per il 2027 di Lucia 🥂`;
        }

        const shouldPromptChoice = cheersCount % 2 === 0;
        stappaLabel.textContent = '🥂 Stappa un’altra bottiglia';
        isAnimating = false;

        if (shouldPromptChoice) {
          stappaBtn.disabled = true;
          bottleTrigger.disabled = true;
          const currentCount = cheersCount;
          setTimeout(() => openTipsyModal(currentCount), 720);
        } else {
          stappaBtn.disabled = false;
        }

        setTimeout(() => {
          bottleStage.classList.remove('is-recoil', 'is-bursting');
        }, 720);
      }, prefersReducedMotion ? 80 : 440);
    };

    if (wasPopped) {
      setTimeout(startShake, 180);
    } else {
      startShake();
    }
  }

  stappaBtn.addEventListener('click', triggerSpumantePop);
  bottleTrigger.addEventListener('click', triggerSpumantePop);

  /* =========================================================
     4. MIDNIGHT 2027 COUNTDOWN GATE & TOP PILL
     ========================================================= */
  const miniCountdownEl = document.getElementById('mini-countdown');
  const midnightGateEl = document.getElementById('midnight-gate');
  const gateDaysWrap = document.getElementById('gate-days-wrap');
  const gateDaysSep = document.getElementById('gate-days-sep');
  const gateDaysEl = document.getElementById('gate-days');
  const gateHoursEl = document.getElementById('gate-hours');
  const gateMinutesEl = document.getElementById('gate-minutes');
  const gateSecondsEl = document.getElementById('gate-seconds');

  // Locked through 23:59:59 on Dec 31, 2026; unlocks right at 00:00:00 on Jan 1, 2027
  const targetDate = new Date(2027, 0, 1, 0, 0, 0);
  const previewBypass =
    typeof window !== 'undefined' &&
    window.location &&
    typeof window.location.search === 'string' &&
    /(?:^\?|&)preview=2027(?:&|$)/.test(window.location.search);

  let unlockedOnce = false;
  let hasTickedWhileLocked = false;
  let gateTimer = null;

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function unlockFor2027(celebrateTransition) {
    isGateLocked = false;
    if (gateTimer) {
      clearInterval(gateTimer);
      gateTimer = null;
    }
    if (document.body) {
      document.body.classList.remove('is-gate-locked');
    }
    if (midnightGateEl) {
      midnightGateEl.classList.add('is-unlocked');
      midnightGateEl.setAttribute('aria-hidden', 'true');
      if (!celebrateTransition) {
        // Already 2027 on load: hide immediately with zero fade flash
        midnightGateEl.style.display = 'none';
      } else {
        setTimeout(() => {
          midnightGateEl.style.display = 'none';
        }, 720);
      }
    }
    if (miniCountdownEl) {
      miniCountdownEl.textContent = previewBypass ? 'Anteprima 2027 ✦' : 'Buon 2027 ✦';
    }
    if (!waterMode) {
      stappaBtn.disabled = false;
      bottleTrigger.disabled = false;
    }

    if (celebrateTransition) {
      showToast('🎆 È il 2027! Ora puoi stappare, Lucia! 🍾✨');
      if (!prefersReducedMotion) {
        spawnSkyBurst(width * 0.3, height * 0.28, 52);
        setTimeout(() => spawnSkyBurst(width * 0.7, height * 0.26, 52), 220);
        setTimeout(() => spawnSkyBurst(width * 0.5, height * 0.22, 60), 440);
      }
    }
  }

  function syncMidnightGate() {
    const diff = targetDate.getTime() - Date.now();

    if (previewBypass || diff <= 0) {
      const wasLocked = !unlockedOnce && diff <= 0 && !previewBypass && document.body && document.body.classList.contains('is-gate-locked');
      if (!unlockedOnce) {
        unlockedOnce = true;
        // Only animate celebration if the user watched it cross 00:00 live
        unlockFor2027(wasLocked && hasTickedWhileLocked);
      }
      return;
    }

    hasTickedWhileLocked = true;
    isGateLocked = true;
    if (document.body) {
      document.body.classList.add('is-gate-locked');
    }
    stappaBtn.disabled = true;
    bottleTrigger.disabled = true;

    const totalSec = Math.ceil(diff / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const sec = totalSec % 60;

    if (gateDaysWrap && gateDaysSep) {
      const showDays = d > 0;
      gateDaysWrap.style.display = showDays ? '' : 'none';
      gateDaysSep.style.display = showDays ? '' : 'none';
    }
    if (gateDaysEl) gateDaysEl.textContent = pad(d);
    if (gateHoursEl) gateHoursEl.textContent = pad(h);
    if (gateMinutesEl) gateMinutesEl.textContent = pad(m);
    if (gateSecondsEl) gateSecondsEl.textContent = pad(sec);

    if (miniCountdownEl) {
      miniCountdownEl.textContent =
        d > 0
          ? `2027 tra ${d}g ${pad(h)}:${pad(m)}:${pad(sec)}`
          : `2027 tra ${pad(h)}:${pad(m)}:${pad(sec)}`;
    }
  }

  syncMidnightGate();
  if (!unlockedOnce) {
    gateTimer = setInterval(syncMidnightGate, 250);
  }
  document.addEventListener('visibilitychange', syncMidnightGate);
  window.addEventListener('focus', syncMidnightGate);
  window.addEventListener('pageshow', syncMidnightGate);
})();
