(() => {
  'use strict';

  /* =========================================================
     1. STUDIO-STYLE ACOUSTIC SPUMANTE POP, FIZZ & FLUTE CLINK
     ========================================================= */
  let soundEnabled = true;
  let audioCtx = null;
  let masterBus = null;
  let reverbNode = null;

  const soundToggle = document.getElementById('sound-toggle');
  const soundIcon = document.getElementById('sound-icon');
  const soundLabel = document.getElementById('sound-label');

  soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
    soundIcon.textContent = soundEnabled ? '🔊' : '🔇';
    soundLabel.textContent = soundEnabled ? 'Suono' : 'Muto';
  });

  function ensureAudioEngine() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();

      // Master dynamics compressor to keep everything crisp and clip-free
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-10, audioCtx.currentTime);
      comp.knee.setValueAtTime(14, audioCtx.currentTime);
      comp.ratio.setValueAtTime(4, audioCtx.currentTime);
      comp.attack.setValueAtTime(0.002, audioCtx.currentTime);
      comp.release.setValueAtTime(0.18, audioCtx.currentTime);
      comp.connect(audioCtx.destination);
      masterBus = comp;

      // Subtle warm room impulse response for natural acoustic space
      const irLen = Math.floor(audioCtx.sampleRate * 0.48);
      const irBuf = audioCtx.createBuffer(2, irLen, audioCtx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = irBuf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < irLen; i++) {
          const t = i / irLen;
          const env = Math.pow(1 - t, 3.2);
          const white = Math.random() * 2 - 1;
          // Gentle low-pass smoothing for warm room reflections
          lp = lp * 0.68 + white * 0.32;
          d[i] = lp * env * 0.42;
        }
        // Subtle early room reflections
        const tap1 = Math.floor(audioCtx.sampleRate * (ch === 0 ? 0.011 : 0.014));
        const tap2 = Math.floor(audioCtx.sampleRate * (ch === 0 ? 0.027 : 0.031));
        if (tap1 < irLen) d[tap1] += 0.35;
        if (tap2 < irLen) d[tap2] += 0.22;
      }

      reverbNode = audioCtx.createConvolver();
      reverbNode.buffer = irBuf;
      const wetGain = audioCtx.createGain();
      wetGain.gain.setValueAtTime(0.32, audioCtx.currentTime);
      reverbNode.connect(wetGain);
      wetGain.connect(masterBus);
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return true;
  }

  function createCorkPopBuffer(sr) {
    // 130ms realistic cork shockwave + hollow glass bottle Helmholtz resonance
    const len = Math.floor(sr * 0.13);
    const buf = audioCtx.createBuffer(2, len, sr);
    let phase1 = 0;
    let phase2 = 0;
    let lpNoise = 0;

    for (let i = 0; i < len; i++) {
      const t = i / sr;

      // 1) Hollow bottle neck "PLOP" — fast downward pitch drop only (390Hz -> 118Hz)
      const f1 = 118 + 275 * Math.exp(-t * 62);
      const f2 = f1 * 2.18;
      phase1 += (2 * Math.PI * f1) / sr;
      phase2 += (2 * Math.PI * f2) / sr;

      const bodyEnv = t < 0.0025 ? t / 0.0025 : Math.exp(-(t - 0.0025) * 34);
      const bottleBody = (Math.sin(phase1) * 0.85 + Math.sin(phase2) * 0.22) * bodyEnv;

      // 2) Sharp pressurized air crack transient ("PAF!") in the first 18ms
      const crackEnv = t < 0.0012 ? t / 0.0012 : Math.exp(-(t - 0.0012) * 165);
      const rawNoise = Math.random() * 2 - 1;
      lpNoise = lpNoise * 0.45 + rawNoise * 0.55;
      const airCrack = lpNoise * crackEnv * 1.15;

      // 3) Subtle woody cork release snap (5ms-25ms)
      const snapEnv = Math.exp(-t * 110);
      const snap = Math.sin(2 * Math.PI * 640 * t * Math.exp(-t * 18)) * snapEnv * 0.3;

      // Warm analog soft-saturation so the pop feels full & punchy
      const sample = Math.tanh((bottleBody * 1.15 + airCrack + snap) * 1.35) * 0.88;
      buf.getChannelData(0)[i] = sample;
      buf.getChannelData(1)[i] = sample;
    }
    return buf;
  }

  function createChampagneFizzBuffer(sr) {
    // 2.6s stereo pressurized foam hiss + realistic sparkling micro-bubble crackles
    const duration = 2.6;
    const len = Math.floor(sr * duration);
    const buf = audioCtx.createBuffer(2, len, sr);
    const left = buf.getChannelData(0);
    const right = buf.getChannelData(1);

    // Layer A: Soft airy CO2 foam bed (high-passed stereo pink-ish shimmer)
    let prevL = 0;
    let prevR = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // Initial pressurized "PSSSSHH!" rush (0 -> 0.55s) blending into silky fizz tail
      const rush = (t < 0.025 ? t / 0.025 : Math.exp(-(t - 0.025) * 4.4)) * 0.24;
      const tail = (t < 0.08 ? t / 0.08 : Math.exp(-(t - 0.08) * 1.05)) * 0.055;
      const env = rush + tail;

      const wL = Math.random() * 2 - 1;
      const wR = Math.random() * 2 - 1;
      // Simple one-pole high-pass difference for airy mist without harsh rumble
      const hpL = wL - prevL * 0.82;
      const hpR = wR - prevR * 0.82;
      prevL = wL;
      prevR = wR;

      left[i] = hpL * env;
      right[i] = hpR * env;
    }

    // Layer B: ~260 individual sparkling micro-bubbles popping across stereo field
    const bubbleCount = 260;
    for (let b = 0; b < bubbleCount; b++) {
      // Denser right after pop, thinning organically over 2.4s
      const startSec = 0.04 + Math.pow(Math.random(), 1.55) * 2.35;
      const startIdx = Math.floor(startSec * sr);
      const popLen = Math.floor(sr * (0.002 + Math.random() * 0.0038));
      const freq = 3200 + Math.random() * 5800;
      const amp = (0.055 + Math.random() * 0.11) * Math.exp(-startSec * 0.65);
      const pan = Math.random(); // 0 = left, 1 = right
      const gainL = Math.cos(pan * Math.PI * 0.5) * amp;
      const gainR = Math.sin(pan * Math.PI * 0.5) * amp;

      for (let j = 0; j < popLen && startIdx + j < len; j++) {
        const lt = j / sr;
        const env = Math.exp(-lt * 950);
        const sig = Math.sin(2 * Math.PI * freq * lt) * env;
        left[startIdx + j] += sig * gainL;
        right[startIdx + j] += sig * gainR;
      }
    }

    return buf;
  }

  function triggerCrystalFluteClink(startTime, baseFreq, panValue, volume) {
    // Realistic inharmonic crystal glass partials + tiny contact tap
    const partials = [
      { mult: 1.0, amp: 1.0, decay: 1.35 },
      { mult: 1.77, amp: 0.38, decay: 0.92 },
      { mult: 2.74, amp: 0.16, decay: 0.55 },
      { mult: 3.88, amp: 0.07, decay: 0.32 }
    ];

    const panner = typeof audioCtx.createStereoPanner === 'function'
      ? audioCtx.createStereoPanner()
      : null;
    const outNode = panner || masterBus;

    if (panner) {
      panner.pan.setValueAtTime(panValue, startTime);
      panner.connect(masterBus);
      panner.connect(reverbNode);
    }

    partials.forEach((p) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * p.mult, startTime);

      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(volume * p.amp, startTime + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + p.decay);

      osc.connect(g);
      g.connect(outNode);
      if (!panner) g.connect(reverbNode);

      osc.start(startTime);
      osc.stop(startTime + p.decay + 0.03);
    });
  }

  function playSpumantePopSound() {
    if (!soundEnabled) return;
    try {
      if (!ensureAudioEngine()) return;

      const now = audioCtx.currentTime;
      const sr = audioCtx.sampleRate;

      // 1) Crisp acoustic cork POP!
      const popSrc = audioCtx.createBufferSource();
      popSrc.buffer = createCorkPopBuffer(sr);
      const popGain = audioCtx.createGain();
      popGain.gain.setValueAtTime(0.95, now);
      popSrc.connect(popGain);
      popGain.connect(masterBus);
      popGain.connect(reverbNode);
      popSrc.start(now);

      // 2) Pressurized foam rush + sparkling stereo champagne bubbles
      const fizzSrc = audioCtx.createBufferSource();
      fizzSrc.buffer = createChampagneFizzBuffer(sr);

      const fizzFilter = audioCtx.createBiquadFilter();
      fizzFilter.type = 'bandpass';
      fizzFilter.frequency.setValueAtTime(5200, now + 0.015);
      fizzFilter.frequency.exponentialRampToValueAtTime(3400, now + 0.9);
      fizzFilter.Q.setValueAtTime(0.55, now + 0.015);

      const fizzGain = audioCtx.createGain();
      fizzGain.gain.setValueAtTime(0.92, now + 0.015);

      fizzSrc.connect(fizzFilter);
      fizzFilter.connect(fizzGain);
      fizzGain.connect(masterBus);
      fizzGain.connect(reverbNode);
      fizzSrc.start(now + 0.015);

      // 3) Authentic crystal flute double clink ("Cin cin!") right after the pour
      triggerCrystalFluteClink(now + 0.36, 2180, -0.22, 0.068);
      triggerCrystalFluteClink(now + 0.48, 2340, 0.22, 0.052);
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
  const tipsyModal = document.getElementById('tipsy-modal');
  const tipsyTitle = document.getElementById('tipsy-title');
  const tipsyText = document.getElementById('tipsy-text');
  const tipsyWaterBtn = document.getElementById('tipsy-water-btn');
  const tipsyMoreBtn = document.getElementById('tipsy-more-btn');
  const waterBadge = document.getElementById('water-badge');
  const popDots = document.querySelectorAll('.pop-dot');

  let cheersCount = 0;
  let isAnimating = false;
  let fizzInterval = null;
  let toastTimeout = null;
  let waterMode = false;

  const CHEERS_MESSAGES = [
    'POP! 🍾 Cin cin Lucia! Ancora 2 stappature per la sorpresa ✨',
    'Bollicine rosa e lilla! Dai, ne manca solo 1! 🥂',
    'Tre bottiglie! Piano con lo spumante, Lucia! 😅🍾',
    'Quarta bottiglia?! Qui scatta il controllo bollicine! 😂🥂',
    'Cinque bottiglie! Il 2027 parte decisamente forte! 🌸💜',
    'Sei bottiglie!! Lucia, ferma tutto! 😂🍾'
  ];

  function updatePopDots(count) {
    // Fill dots 1..3 for the initial 3-pop goal, and cycle subtly every 3 pops afterwards
    const filled = count === 0 ? 0 : ((count - 1) % 3) + 1;
    popDots.forEach((dot, idx) => {
      dot.classList.toggle('is-filled', idx < filled);
    });
  }

  function openTipsyModal(count) {
    if (!tipsyModal) return;

    if (tipsyTitle && tipsyText) {
      if (count === 3) {
        tipsyTitle.textContent = 'Ehi Lucia, piano con lo spumante!';
        tipsyText.innerHTML =
          'Siamo già a <strong>3 bottiglie</strong> stappate! Va bene un anno pazzerello, ma non bere troppo… altrimenti il 1° gennaio ti svegli direttamente nel <strong>2028</strong>! 😂';
      } else if (count === 6) {
        tipsyTitle.textContent = 'Ancora?! Siamo già a 6 bottiglie!';
        tipsyText.innerHTML =
          'Lucia, <strong>6 bottiglie</strong> stappate! Qui non è più un brindisi, è un’intera cantina… sicura di non voler passare all’acqua? 😂💧';
      } else {
        tipsyTitle.textContent = `Aiuto! ${count} bottiglie stappate!`;
        tipsyText.innerHTML =
          `Siamo a quota <strong>${count} bottiglie</strong>! Di questo passo entri direttamente nel <strong>2029</strong>… un bicchierino d’acqua ora ci sta proprio! 😅🥂`;
      }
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
    waterMode = true;
    clearInterval(fizzInterval);

    bottleStage.classList.remove('is-popped', 'is-recoil', 'is-bursting', 'is-shaking');
    bottleStage.classList.add('is-water-mode');

    bottleTrigger.disabled = true;
    bottleTrigger.setAttribute('aria-disabled', 'true');
    bottleTrigger.setAttribute('aria-label', 'Spumante chiuso: modalità acqua attivata');

    stappaBtn.disabled = true;
    stappaBtn.classList.add('is-water-locked');
    stappaLabel.textContent = '💧 Modalità acqua attivata';

    if (waterBadge) {
      waterBadge.setAttribute('aria-hidden', 'false');
    }

    cheersCounter.textContent = `Brava Lucia! ${cheersCount} bottiglie bastano e avanzano — ora solo acqua 💧✨`;
    closeTipsyModal('Scelta saggia! Ora solo acqua 💧💜');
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
    if (isAnimating || waterMode) return;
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
          cheersCounter.innerHTML = '<strong>1/3</strong> — ancora 2 stappature per la sorpresa! ✨';
        } else if (cheersCount === 2) {
          cheersCounter.innerHTML = '<strong>2/3</strong> — dai, ancora 1 stappatura! 🥂';
        } else if (cheersCount % 3 === 0) {
          cheersCounter.textContent = `${cheersCount} bottiglie stappate… ehi Lucia, piano con lo spumante! 😉🥂`;
        } else {
          cheersCounter.textContent = `${cheersCount} bottiglie stappate per il 2027 di Lucia 🥂`;
        }

        const shouldPromptChoice = cheersCount % 3 === 0;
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
