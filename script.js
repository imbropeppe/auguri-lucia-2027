(() => {
  'use strict';

  /* =========================================================
     1. WEB AUDIO SYNTHESIZED SPUMANTE POP + FIZZ (OPTIONAL)
     ========================================================= */
  let soundEnabled = true;
  let audioCtx = null;

  const soundToggle = document.getElementById('sound-toggle');
  const soundIcon = document.getElementById('sound-icon');
  const soundLabel = document.getElementById('sound-label');

  soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
    soundIcon.textContent = soundEnabled ? '🔊' : '🔇';
    soundLabel.textContent = soundEnabled ? 'Suono' : 'Muto';
  });

  function playSpumantePopSound() {
    if (!soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;

      // 1) Cork "POP!" — pitch-dropping resonant thump
      const popOsc = audioCtx.createOscillator();
      const popGain = audioCtx.createGain();
      popOsc.type = 'sine';
      popOsc.frequency.setValueAtTime(160, now);
      popOsc.frequency.exponentialRampToValueAtTime(520, now + 0.032);
      popOsc.frequency.exponentialRampToValueAtTime(95, now + 0.12);

      popGain.gain.setValueAtTime(0.001, now);
      popGain.gain.linearRampToValueAtTime(0.36, now + 0.014);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      popOsc.connect(popGain);
      popGain.connect(audioCtx.destination);
      popOsc.start(now);
      popOsc.stop(now + 0.15);

      // 2) Effervescent fizz — soft high-passed filtered noise
      const fizzDuration = 1.45;
      const sampleCount = Math.floor(audioCtx.sampleRate * fizzDuration);
      const buffer = audioCtx.createBuffer(1, sampleCount, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 1.4);
      }

      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(4200, now + 0.04);
      filter.Q.setValueAtTime(0.9, now + 0.04);

      const fizzGain = audioCtx.createGain();
      fizzGain.gain.setValueAtTime(0.001, now + 0.03);
      fizzGain.gain.linearRampToValueAtTime(0.11, now + 0.08);
      fizzGain.gain.exponentialRampToValueAtTime(0.001, now + fizzDuration);

      noise.connect(filter);
      filter.connect(fizzGain);
      fizzGain.connect(audioCtx.destination);
      noise.start(now + 0.03);

      // 3) Soft sparkling pastel chime arpeggio
      const notes = [587.33, 739.99, 880.0, 1174.66]; // D5, F#5, A5, D6
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const start = now + 0.07 + idx * 0.065;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.055, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.65);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + 0.68);
      });
    } catch (_) {
      // Ignore audio errors if blocked by browser policy
    }
  }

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

  let cheersCount = 0;
  let isAnimating = false;
  let fizzInterval = null;
  let toastTimeout = null;

  const CHEERS_MESSAGES = [
    'POP! 🍾 Cin cin Lucia, buon 2027 pazzerello! ✨',
    'Bollicine rosa e lilla tutte per te! 🥂',
    'Un altro tappo che vola verso il 2027! 🌸',
    'Brindisi dopo brindisi: che anno incredibile ti aspetta! 💜',
    'Pioggia di spumante e scintille per Lucia! 🎉'
  ];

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
    if (isAnimating) return;
    isAnimating = true;
    stappaBtn.disabled = true;
    clearInterval(fizzInterval);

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
        showToast(CHEERS_MESSAGES[(cheersCount - 1) % CHEERS_MESSAGES.length]);
        cheersCounter.textContent =
          cheersCount === 1
            ? '1 bottiglia stappata per il 2027 di Lucia 🥂'
            : `${cheersCount} bottiglie stappate per il 2027 di Lucia 🥂`;

        stappaLabel.textContent = '🥂 Stappa un’altra bottiglia';
        stappaBtn.disabled = false;
        isAnimating = false;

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
     4. SUBTLE LIVE MINI-COUNTDOWN IN TOP PILL
     ========================================================= */
  const miniCountdownEl = document.getElementById('mini-countdown');
  const targetDate = new Date(2027, 0, 1, 0, 0, 0);

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function updateMiniCountdown() {
    const diff = targetDate.getTime() - Date.now();
    if (diff <= 0) {
      miniCountdownEl.textContent = 'È arrivato il 2027 ✦';
      return;
    }
    const s = Math.floor(diff / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    miniCountdownEl.textContent =
      d > 0
        ? `2027 tra ${d}g ${pad(h)}:${pad(m)}:${pad(sec)}`
        : `2027 tra ${pad(h)}:${pad(m)}:${pad(sec)}`;
  }

  updateMiniCountdown();
  setInterval(updateMiniCountdown, 1000);
})();
