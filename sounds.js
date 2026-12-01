/* 소리: 백색소음류, 찢는 소리, 효과음. 모두 브라우저에서 직접 합성한다(음원 파일 없음).
   기본은 Web Audio로 바로 재생하고, Web Audio가 막혀 있으면 같은 소리를 미리 녹음(오프라인 합성)해서
   일반 <audio>로 재생한다. 소리 장치는 '클릭/터치가 끝난 순간/키 입력'처럼 브라우저가 허락하는 순간에만 깨운다. */
const Sound = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const SR = 44100;
  let ac = null, master = null, vol = 0.6, nodes = [], timers = [], playing = null, fbAudio = null, lastError = '';
  const noiseBufs = {};

  function ctx() {
    if (!AC) return null;
    if (!ac) {
      try { ac = new AC(); master = ac.createGain(); master.gain.value = vol; master.connect(ac.destination); }
      catch (e) { lastError = String(e); ac = null; return null; }
    }
    return ac;
  }
  // 소리 장치가 켜져 있으면 바로, 꺼져 있으면 켠 뒤에 실행. 끝내 못 켜면 fallback 실행
  function whenReady(fn, fallback) {
    const a = ctx();
    if (!a) return fallback && fallback();
    if (a.state === 'running') return fn(a);
    a.resume().then(() => { if (a.state === 'running') fn(a); else if (fallback) fallback(); })
      .catch(e => { lastError = String(e); if (fallback) fallback(); });
  }
  const unlock = () => {
    const a = ctx();
    if (!a) return;
    if (a.state !== 'running') {
      a.resume().then(() => { if (bgmWanted && !bgmTheme && !bgmBlocked()) bgmStart(bgmWanted); }).catch(() => {});
    } else if (bgmWanted && !bgmTheme && !bgmBlocked()) {
      bgmStart(bgmWanted);
    }
  };
  ['pointerdown', 'click', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, unlock, { capture: true, passive: true }));

  /* ---------- 재료: 잡음 버퍼, 삐 소리, 짧은 잡음 조각 (어느 소리 장치에서든 쓸 수 있게 a, out을 받는다) ---------- */
  function noiseBuf(a, type) {
    const key = type + a.sampleRate;
    if (noiseBufs[key]) return noiseBufs[key];
    const n = a.sampleRate * 4, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'white') d[i] = w * 0.4;
      else if (type === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.08; b6 = w * 0.115926;
      } else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3; }
    }
    return (noiseBufs[key] = b);
  }
  function beep(a, out, t, f1, f2, d, type, v) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f1, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02);
  }
  function burst(a, out, t, dur, f, v) {
    const s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf(a, 'white'); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.5;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(bp).connect(g).connect(out); s.start(t, Math.random() * 3, dur + 0.02);
  }

  /* ---------- 효과음 정의: (소리 장치, 출력, 시작 시각, 미세 피치 배율) ---------- */
  const SFX = {
    tap: (a, o, t, j = 1) => beep(a, o, t, 880 * j, 0, 0.04, 'sine', 0.055),
    open: (a, o, t) => beep(a, o, t, 520, 780, 0.07, 'sine', 0.045),
    jump: (a, o, t, j = 1) => beep(a, o, t, 370 * j, 740 * j, 0.085, 'triangle', 0.065),
    coin: (a, o, t) => { beep(a, o, t, 988, 0, 0.06, 'triangle', 0.06); beep(a, o, t + 0.06, 1319, 0, 0.13, 'triangle', 0.06); },
    perfect: (a, o, t) => { beep(a, o, t, 1047, 0, 0.06, 'triangle', 0.065); beep(a, o, t + 0.06, 1568, 0, 0.15, 'sine', 0.07); },
    pop: (a, o, t, j = 1) => beep(a, o, t, 600 * j, 210 * j, 0.08, 'triangle', 0.085),
    flip: (a, o, t, j = 1) => beep(a, o, t, 300 * j, 900 * j, 0.11, 'triangle', 0.045),
    thud: (a, o, t, j = 1) => { beep(a, o, t, 145 * j, 58 * j, 0.12, 'sine', 0.13); burst(a, o, t, 0.05, 420 * j, 0.15); },
    hit: (a, o, t) => { beep(a, o, t, 210, 62, 0.25, 'sawtooth', 0.065); burst(a, o, t, 0.13, 680, 0.22); },
    bomb: (a, o, t) => { burst(a, o, t, 0.3, 300, 0.4); beep(a, o, t, 120, 40, 0.3, 'sawtooth', 0.065); },
    win: (a, o, t) => [523, 659, 784, 1047].forEach((f, i) => beep(a, o, t + i * 0.085, f, 0, i === 3 ? 0.32 : 0.11, 'triangle', 0.07)),
    dart: (a, o, t, j = 1) => { for (let k = 0; k < 6; k++) burst(a, o, t + k * 0.03, 0.04, (800 + k * 500) * j, 0.06); },
    notify: (a, o, t) => { beep(a, o, t, 1175, 0, 0.12, 'sine', 0.06); beep(a, o, t + 0.12, 1568, 0, 0.2, 'sine', 0.06); },
    grab: (a, o, t, j = 1) => beep(a, o, t, 500 * j, 300 * j, 0.095, 'triangle', 0.055),
    // 종이 찢는 소리: 잡음 조각을 빠르게 이어 붙이면서 음높이를 올린다
    tear: (a, o, t) => { for (let k = 0; k < 18; k++) burst(a, o, t + k * 0.022 + Math.random() * 0.01, 0.025 + Math.random() * 0.02, 900 + k * 220 + Math.random() * 500, 0.3 + Math.random() * 0.35); },
  };
  const JITTER_SFX = new Set(['tap', 'jump', 'pop', 'flip', 'thud', 'dart', 'grab']);
  const SFX_LEN = { win: 0.7, tear: 0.6, notify: 0.45, bomb: 0.45, hit: 0.4, dart: 0.3, coin: 0.25, perfect: 0.25 };

  /* ---------- 보조 경로: 오프라인으로 합성해서 WAV로 만든 뒤 <audio>로 재생 ---------- */
  const wavCache = {};
  function toWav(buffer) {
    const d = buffer.getChannelData(0), n = d.length, ab = new ArrayBuffer(44 + n * 2), v = new DataView(ab);
    const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, buffer.sampleRate, true); v.setUint32(28, buffer.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 0x7fff, true);
    return URL.createObjectURL(new Blob([ab], { type: 'audio/wav' }));
  }
  function render(key, sec, build) {
    if (wavCache[key]) return Promise.resolve(wavCache[key]);
    if (!OAC) return Promise.reject(new Error('no offline audio'));
    const oc = new OAC(1, Math.ceil(SR * sec), SR);
    build(oc, oc.destination);
    return oc.startRendering().then(buf => (wavCache[key] = toWav(buf)));
  }
  function playFallback(key, sec, build, loop) {
    return render(key, sec, build).then(url => {
      const el = new Audio(url); el.loop = !!loop; el.volume = vol; el.play().catch(e => { lastError = String(e); });
      return el;
    }).catch(e => { lastError = String(e); });
  }

  /* ---------- 백색소음류 ---------- */
  const KINDS = {
    white: { name: '백색소음', desc: '쏴아 하는 고른 소리' },
    pink: { name: '핑크 노이즈', desc: '백색소음보다 부드러움' },
    brown: { name: '브라운 노이즈', desc: '낮고 묵직한 소리' },
    rain: { name: '빗소리', desc: '창밖에 비 오는 소리' },
    waves: { name: '파도', desc: '밀려왔다 빠지는 소리' },
    wind: { name: '바람', desc: '휘이잉 부는 소리' },
    fire: { name: '모닥불', desc: '탁탁 장작 타는 소리' },
  };
  // 소리 그래프 만들기. live면 빗방울·장작을 타이머로 계속, 아니면 sec초 분량을 미리 깔아 둔다
  function buildNoise(a, out, kind, live, sec) {
    const made = [];
    const loopSrc = (type) => { const s = a.createBufferSource(); s.buffer = noiseBuf(a, type); s.loop = true; s.start(); made.push(s); return s; };
    const filt = (type, f, q) => { const x = a.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; return x; };
    const gain = (v) => { const g = a.createGain(); g.gain.value = v; return g; };
    const lfo = (rate, depth, target) => { const o = a.createOscillator(), g = gain(depth); o.frequency.value = rate; o.connect(g).connect(target); o.start(); made.push(o); };
    const sprinkle = (every, chance, fn) => {
      if (live) timers.push(setInterval(() => { if (Math.random() < chance) fn(a.currentTime + Math.random() * every); }, every * 1000));
      else for (let t = 0; t < sec; t += every) if (Math.random() < chance) fn(t + Math.random() * every);
    };
    if (kind === 'white' || kind === 'pink' || kind === 'brown') loopSrc(kind).connect(out);
    else if (kind === 'rain') {
      loopSrc('pink').connect(filt('highpass', 700)).connect(gain(0.7)).connect(out);
      sprinkle(0.015, 0.7, t => burst(a, out, t, 0.02 + Math.random() * 0.03, 2000 + Math.random() * 5000, 0.08 + Math.random() * 0.15));
    } else if (kind === 'waves') {
      const g = gain(0.5); loopSrc('brown').connect(filt('lowpass', 800)).connect(g).connect(out); lfo(0.09, 0.45, g.gain);
    } else if (kind === 'wind') {
      const bp = filt('bandpass', 500, 0.9), g = gain(0.6); loopSrc('white').connect(bp).connect(g).connect(out);
      lfo(0.13, 300, bp.frequency); lfo(0.07, 0.35, g.gain);
    } else if (kind === 'fire') {
      loopSrc('brown').connect(filt('lowpass', 450)).connect(gain(0.8)).connect(out);
      sprinkle(0.06, 0.3, t => burst(a, out, t, 0.006 + Math.random() * 0.01, 1500 + Math.random() * 3000, 0.3 + Math.random() * 0.4));
    }
    return made;
  }
  function stopNoise() {
    timers.forEach(clearInterval); timers = [];
    nodes.forEach(n => { try { n.stop(); } catch {} }); nodes = [];
    if (fbAudio) { fbAudio.pause(); fbAudio = null; }
    playing = null;
  }
  function noise(kind) {
    stopNoise();
    playing = kind;
    whenReady(a => {
      if (playing !== kind) return;
      const out = a.createGain();
      out.gain.setValueAtTime(0, a.currentTime); out.gain.linearRampToValueAtTime(1, a.currentTime + 1.2);   // 천천히 커진다
      out.connect(master);
      nodes = buildNoise(a, out, kind, true);
    }, () => {
      // 보조 경로: 12초 분량(파도 한 주기 정도)을 만들어 반복 재생
      playFallback('noise-' + kind, 12, (oc, dest) => buildNoise(oc, dest, kind, false, 12), true).then(el => { if (playing === kind) fbAudio = el; else if (el) el.pause(); });
    });
  }

  /* ---------- 8비트 음악: "E5:2 G5 -" 같은 악보 문자열을 반복 재생 ---------- */
  function noteFreq(n) {
    const m = /^([A-G])(#?)(\d)$/.exec(n);
    return 440 * Math.pow(2, ({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] ? 1 : 0) + (Number(m[3]) - 4) * 12) / 12);
  }
  const trackLen = (notes, bpm) => notes.split(' ').reduce((s, tok) => s + 60 / bpm / 2 * Number(tok.split(':')[1] || 1), 0);
  function buildTrack(a, out, t0, notes, bpm) {
    const beat = 60 / bpm / 2; let t = t0;
    notes.split(' ').forEach(tok => {
      const [n, len] = tok.split(':'), d = beat * Number(len || 1);
      if (n !== '-') beep(a, out, t, noteFreq(n), 0, d * 0.95, 'square', 0.05);
      t += d;
    });
  }
  function track(key, notes, bpm) {
    stopNoise();
    playing = key;
    const len = trackLen(notes, bpm);
    whenReady(a => {
      const out = a.createGain(); out.connect(master);
      nodes.push({ stop: () => out.disconnect() });   // 정지하면 즉시 끊는다
      const once = () => { if (playing !== key) return; buildTrack(a, out, a.currentTime + 0.05, notes, bpm); timers.push(setTimeout(once, len * 1000)); };
      once();
    }, () => {
      playFallback('track-' + key, len, (oc, dest) => buildTrack(oc, dest, 0, notes, bpm), true).then(el => { if (playing === key) fbAudio = el; else if (el) el.pause(); });
    });
  }

  /* ---------- 동적(적응형) 4채널 게임 BGM 엔진 (천국 · 액션 · 퍼즐) ----------
     - 시작 직후부터 리드미컬한 그루브 + 멜로디 재생, 콤보·진행도(intensity: 0~1)에 따라 코드 스탭·아르페지오·필인·BPM 가속
     - Web Audio 하드웨어 시계(lookahead) + 컴프레서로 폰 스피커에서도 또렷하고 풍성한 음량 유지
     - 휴식 소리·실제 재생 중인 유튜브가 있거나 탭 비활성 시 자동 양보, 복귀 시 자동 재개 */
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  let bgmOn = true;
  try { bgmOn = localStorage.getItem('yd.bgm') !== 'off'; } catch {}
  let bgmTheme = null, bgmWanted = null, bgmInt = 0, bgmStep = 0, bgmNext = 0, bgmTick = null;
  let bgmGain = null, bgmFilt = null, bgmComp = null;
  const bgmListeners = new Set();
  const emitBgm = () => bgmListeners.forEach(fn => { try { fn(); } catch {} });

  // 3개 카테고리 테마 (각 4마디 = 64스텝, 16분음표 기준 · 흥겹고 바운스감 있는 리듬)
  const BGM_THEMES = {
    // 천국·아케이드: 138→156 BPM, 경쾌한 퓨처펑크 신스팝 (Fmaj7 - G6 - Em7 - Am7)
    heaven: {
      bpm: 138, maxBpm: 156, bassWave: 'triangle', leadWave: 'triangle',
      chords: [[65, 69, 72, 76], [67, 71, 74, 76], [64, 67, 71, 74], [69, 72, 76, 79]],
      bass: [41, 43, 40, 45],
      kick:  [1,0,0,0, 0,0,1,0, 1,0,1,0, 0,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
      hat:   [1,0,1,1, 1,0,1,0, 1,0,1,1, 1,0,1,1],
      stab:  [0,0,1,0, 0,0,0,1, 0,0,1,0, 0,1,0,0],
      melody: [
        76,0,79,81, 0,79,76,0, 72,0,74,76, 0,0,79,0,
        74,0,76,79, 0,76,74,0, 71,0,72,74, 0,0,76,0,
        76,0,79,83, 0,81,79,0, 76,0,74,72, 0,74,76,0,
        81,0,79,76, 0,74,72,0, 76,0,79,0,  81,0,0,0,
      ],
    },
    // 액션·총알피하기: 148→168 BPM, 에너지 넘치는 아케이드 신스웨이브 (Am - F - C - G)
    action: {
      bpm: 148, maxBpm: 168, bassWave: 'sawtooth', leadWave: 'square',
      chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]],
      bass: [45, 41, 36, 43],
      kick:  [1,0,0,0, 1,0,0,0, 1,0,1,0, 1,0,0,0],
      snare: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,1,0],
      hat:   [1,1,1,0, 1,1,1,0, 1,1,1,0, 1,1,1,1],
      stab:  [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
      melody: [
        69,0,72,76, 0,72,79,0, 76,0,72,76, 0,79,76,0,
        69,0,72,77, 0,76,72,0, 74,0,72,69, 0,0,72,0,
        72,0,76,79, 0,84,79,0, 76,0,79,84, 0,83,79,0,
        74,0,79,83, 0,79,76,0, 74,0,76,79, 81,0,0,0,
      ],
    },
    // 퍼즐·인형뽑기: 118→132 BPM, 통통 튀는 마림바·시부야케이 그루브 (Cmaj9 - Am9 - Fmaj7 - G9)
    puzzle: {
      bpm: 118, maxBpm: 132, bassWave: 'triangle', leadWave: 'triangle',
      chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]],
      bass: [48, 45, 41, 43],
      kick:  [1,0,0,0, 0,0,1,0, 0,0,1,0, 0,0,0,0],
      snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      hat:   [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,1],
      stab:  [0,0,1,0, 0,0,0,1, 0,0,1,0, 0,0,1,0],
      melody: [
        72,0,76,0, 79,0,76,79, 84,0,79,0, 76,0,74,0,
        76,0,79,0, 81,0,79,76, 79,0,76,0, 72,0,0,0,
        77,0,76,0, 72,0,74,76, 79,0,76,0, 72,0,69,0,
        71,0,74,0, 76,0,79,0,  76,0,74,0, 72,0,0,0,
      ],
    },
  };

  const BGM_VOL = 0.62;
  function ensureBgmBus(a) {
    if (bgmGain && bgmFilt) return;
    bgmFilt = a.createBiquadFilter();
    bgmFilt.type = 'lowpass';
    bgmFilt.frequency.value = 5200;
    bgmFilt.Q.value = 0.6;
    bgmGain = a.createGain();
    bgmGain.gain.value = BGM_VOL;
    if (a.createDynamicsCompressor) {
      bgmComp = a.createDynamicsCompressor();
      bgmComp.threshold.value = -14;
      bgmComp.knee.value = 12;
      bgmComp.ratio.value = 6;
      bgmComp.attack.value = 0.005;
      bgmComp.release.value = 0.12;
      bgmFilt.connect(bgmGain).connect(bgmComp).connect(master);
    } else {
      bgmFilt.connect(bgmGain).connect(master);
    }
  }
  function bgmKick(a, t, soft) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(soft ? 138 : 168, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.1);
    g.gain.setValueAtTime(soft ? 0.36 : 0.48, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    o.connect(g).connect(bgmFilt); o.start(t); o.stop(t + 0.14);
  }
  function bgmSnare(a, t, soft) {
    burst(a, bgmFilt, t, soft ? 0.06 : 0.09, soft ? 2600 : 1900, soft ? 0.18 : 0.3);
    beep(a, bgmFilt, t, soft ? 240 : 210, 115, 0.055, 'triangle', soft ? 0.1 : 0.16);
  }
  function bgmHat(a, t, accent) {
    burst(a, bgmFilt, t, accent ? 0.055 : 0.025, 8200, accent ? 0.11 : 0.06);
  }
  function bgmNote(a, t, midi, dur, wave, volNote) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(mtof(midi), t);
    g.gain.setValueAtTime(0.0005, t);
    g.gain.linearRampToValueAtTime(volNote, t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(bgmFilt); o.start(t); o.stop(t + dur + 0.02);
  }
  function bgmBlocked() {
    const ytActive = typeof window !== 'undefined' && !!window.ytIsPlaying;
    return !bgmOn || document.hidden || !!playing || ytActive;
  }
  function bgmStepPlay(a, t) {
    const th = BGM_THEMES[bgmTheme];
    if (!th) return;
    const s = bgmStep % 64, beat = s % 16, bar = Math.floor(s / 16);
    const stepDur = 60 / (th.bpm + (th.maxBpm - th.bpm) * bgmInt) / 4;
    const isPuzzle = bgmTheme === 'puzzle';
    const isAction = bgmTheme === 'action';

    // Layer 0 (0초부터 즉시!): 펀치 킥 + 스네어 + 리듬 하이햇 + 바운스 베이스 + 메인 리드 멜로디
    if (th.kick[beat]) bgmKick(a, t, isPuzzle);
    if (th.snare[beat]) bgmSnare(a, t, isPuzzle);
    if (th.hat[beat]) bgmHat(a, t, beat === 15 || beat === 7);

    // 4마디 끝 드럼 필인 (흥겨운 전환감)
    if (bar === 3 && (beat === 13 || beat === 14 || beat === 15) && bgmInt >= 0.25) {
      bgmSnare(a, t, true);
    }

    const root = th.bass[bar];
    if (isAction) {
      if (beat % 2 === 0) bgmNote(a, t, root + (beat % 4 === 2 ? 12 : 0), stepDur * 1.35, th.bassWave, 0.16);
    } else if (bgmTheme === 'heaven') {
      if (beat === 0 || beat === 3 || beat === 6 || beat === 8 || beat === 11 || beat === 14) {
        const oct = (beat === 6 || beat === 14) ? 12 : 0;
        bgmNote(a, t, root + oct, stepDur * 1.7, th.bassWave, 0.26);
      }
    } else {
      if (beat === 0 || beat === 6 || beat === 10 || beat === 14) {
        bgmNote(a, t, root + (beat === 14 ? 7 : 0), stepDur * 2.1, th.bassWave, 0.24);
      }
    }

    // 리드 멜로디: 시작부터 바로 신나게 재생 (플럭 + 하모닉 레이어)
    const m = th.melody[s];
    if (m) {
      const leadVol = isAction ? 0.11 : (isPuzzle ? 0.17 : 0.16);
      bgmNote(a, t, m, stepDur * (isPuzzle ? 1.8 : 1.55), th.leadWave, leadVol);
      // 살짝 반짝이는 배음(1옥타브 위 사인)으로 폰 스피커에서도 멜로디가 또렷하게 들림
      bgmNote(a, t, m + 12, stepDur * 0.9, 'sine', leadVol * 0.38);
    }

    // Layer 1 (초반 4초 이후 · intensity >= 0.12): 경쾌한 업비트 코드 스탭(짝! 짝! 리듬감)
    if (bgmInt >= 0.12 || s >= 16) {
      if (th.stab[beat]) {
        const ch = th.chords[bar];
        ch.forEach(n => bgmNote(a, t, n, stepDur * 1.4, 'triangle', isPuzzle ? 0.058 : 0.052));
      }
    }

    // Layer 2 (고콤보·후반 · intensity >= 0.45): 16분음표 반짝이는 신스 아르페지오
    if (bgmInt >= 0.45 && beat % 2 === 1) {
      const ch = th.chords[bar];
      const arp = ch[(beat >> 1) % ch.length] + 12;
      bgmNote(a, t, arp, stepDur * 1.1, 'sine', 0.075);
    }
    bgmStep = (bgmStep + 1) % 64;
  }
  function bgmScheduler() {
    if (!bgmTheme) return;
    if (bgmBlocked()) {
      // 재생 중 유튜브·백색소음 등이 켜지면 즉시 일시 양보
      clearInterval(bgmTick); bgmTick = null; bgmTheme = null;
      if (ac && bgmGain) bgmGain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.05);
      emitBgm();
      return;
    }
    const a = ctx();
    if (!a || a.state !== 'running') return;
    ensureBgmBus(a);
    const targetFreq = 4600 + bgmInt * 3200;
    bgmFilt.frequency.setTargetAtTime(targetFreq, a.currentTime, 0.12);
    bgmGain.gain.setTargetAtTime(BGM_VOL, a.currentTime, 0.08);
    if (bgmNext < a.currentTime - 0.15) bgmNext = a.currentTime + 0.04;
    const th = BGM_THEMES[bgmTheme];
    while (bgmNext < a.currentTime + 0.11) {
      bgmStepPlay(a, bgmNext);
      const curBpm = th.bpm + (th.maxBpm - th.bpm) * bgmInt;
      bgmNext += 60 / curBpm / 4;
    }
  }
  function bgmStart(theme) {
    bgmWanted = theme || 'heaven';
    if (!BGM_THEMES[bgmWanted]) bgmWanted = 'heaven';
    if (bgmBlocked()) { bgmTheme = null; emitBgm(); return; }
    bgmTheme = bgmWanted;
    bgmInt = 0.08;
    bgmStep = 0;
    whenReady(a => {
      if (!bgmTheme || bgmBlocked()) return;
      ensureBgmBus(a);
      bgmFilt.frequency.cancelScheduledValues(a.currentTime);
      bgmFilt.frequency.setValueAtTime(5000, a.currentTime);
      bgmGain.gain.cancelScheduledValues(a.currentTime);
      bgmGain.gain.setValueAtTime(0.02, a.currentTime);
      bgmGain.gain.linearRampToValueAtTime(BGM_VOL, a.currentTime + 0.18);
      bgmNext = a.currentTime + 0.04;
      clearInterval(bgmTick);
      bgmTick = setInterval(bgmScheduler, 25);
    });
    emitBgm();
  }
  function bgmIntensity(v) { bgmInt = Math.max(0, Math.min(1, Number(v) || 0)); }
  function bgmStop(dramatic) {
    const prevTheme = bgmTheme;
    clearInterval(bgmTick); bgmTick = null;
    bgmTheme = null;
    bgmWanted = null;
    if (ac && bgmGain && bgmFilt) {
      const t = ac.currentTime;
      const curG = Math.max(0.001, bgmGain.gain.value);
      const curF = Math.max(260, bgmFilt.frequency.value);
      // 게임 종료 시엔 현재 테마의 부드러운 마무리 코드 여운 + 지수(exponential) 페이드아웃으로 자연스럽게 사그라듦
      if (dramatic && prevTheme && BGM_THEMES[prevTheme] && ac.state === 'running') {
        const th = BGM_THEMES[prevTheme];
        const tailChord = th.chords[Math.floor((bgmStep % 64) / 16)] || th.chords[0];
        tailChord.forEach(n => bgmNote(ac, t + 0.01, n, 0.78, 'triangle', 0.055));
        bgmNote(ac, t + 0.01, th.bass[0], 0.82, 'sine', 0.14);
      }
      const fade = dramatic ? 0.85 : 0.28;
      bgmGain.gain.cancelScheduledValues(t);
      bgmGain.gain.setValueAtTime(curG, t);
      bgmGain.gain.exponentialRampToValueAtTime(0.0001, t + fade);
      bgmFilt.frequency.cancelScheduledValues(t);
      bgmFilt.frequency.setValueAtTime(curF, t);
      bgmFilt.frequency.exponentialRampToValueAtTime(dramatic ? 380 : 900, t + fade);
    }
    emitBgm();
  }
  function syncBgm() {
    if (bgmBlocked()) {
      if (bgmTheme) {
        const keep = bgmWanted;
        bgmStop(false);
        bgmWanted = keep;
      }
    } else if (bgmWanted && !bgmTheme) {
      bgmStart(bgmWanted);
    }
  }
  function setBgm(v) {
    bgmOn = !!v;
    try { localStorage.setItem('yd.bgm', bgmOn ? 'on' : 'off'); } catch {}
    if (!bgmOn) {
      const keep = bgmWanted;
      bgmStop(false);
      bgmWanted = keep;
    } else if (bgmWanted) bgmStart(bgmWanted);
    emitBgm();
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && bgmTheme) {
        const keep = bgmWanted;
        bgmStop(true);
        bgmWanted = keep;
      } else if (!document.hidden && bgmWanted && !bgmTheme && !bgmBlocked()) {
        bgmStart(bgmWanted);
      }
    });
  }

  /* ---------- 효과음 ---------- */
  let sfxOn = true;
  try { sfxOn = localStorage.getItem('yd.sfx') !== 'off'; } catch {}
  function play(name) {
    const def = SFX[name]; if (!def) return;
    const j = JITTER_SFX.has(name) ? (0.96 + Math.random() * 0.08) : 1;
    whenReady(a => def(a, master, a.currentTime, j), () => playFallback('sfx-' + name, SFX_LEN[name] || 0.3, (oc, dest) => def(oc, dest, 0, 1)));
  }
  function sfx(name) { if (sfxOn) play(name); }
  // 순서 기억 게임의 패드 소리
  function tone(f, d) { whenReady(a => beep(a, master, a.currentTime, f, 0, d, 'triangle', 0.075), () => playFallback('tone-' + f + '-' + d, d + 0.05, (oc, dest) => beep(oc, dest, 0, f, 0, d, 'triangle', 0.075))); }
  // 절대음감용 맑은 피아노/벨 합성음 (기본음 + 2·3배음으로 폰 스피커에서도 음정이 또렷하게 들림)
  function buildPiano(a, out, t, f, dur) {
    const d = dur || 0.72;
    const layers = [[1, 'triangle', 0.24, d], [2, 'sine', 0.11, d * 0.75], [3, 'sine', 0.045, d * 0.45]];
    layers.forEach(([mul, wave, peak, len]) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = wave;
      o.frequency.setValueAtTime(f * mul, t);
      g.gain.setValueAtTime(0.0005, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0006, t + len);
      o.connect(g).connect(out);
      o.start(t); o.stop(t + len + 0.03);
    });
  }
  function piano(f, d) {
    const dur = d || 0.72;
    whenReady(a => buildPiano(a, master, a.currentTime, f, dur), () => playFallback('piano-' + Math.round(f), dur + 0.06, (oc, dest) => buildPiano(oc, dest, 0, f, dur)));
  }

  // 설정 화면에 보여 줄 소리 상태
  function status() {
    if (!AC) return '이 브라우저는 소리 합성을 지원하지 않아요 (보조 재생으로 시도)';
    if (!ac) return '아직 꺼져 있어요. 화면을 한 번 누르면 켜져요';
    return { running: '정상 작동 중', suspended: '브라우저가 막고 있어요. 화면을 한 번 눌러 주세요', interrupted: '다른 앱이 소리를 쓰는 중이에요', closed: '꺼졌어요. 새로고침해 주세요' }[ac.state] || ac.state;
  }

  return {
    KINDS, noise, stopNoise, track, tone, piano, sfx, status,
    bgmStart, bgmIntensity, bgmStop, setBgm, syncBgm,
    onBgmChange: (fn) => { bgmListeners.add(fn); return () => bgmListeners.delete(fn); },
    get bgmOn() { return bgmOn; }, get bgmActive() { return !!bgmTheme; },
    tear: () => play('tear'),            // 메모 찢기는 효과음 설정과 관계없이 난다
    test: () => play('coin'),
    get sfxOn() { return sfxOn; }, setSfx(v) { sfxOn = v; try { localStorage.setItem('yd.sfx', v ? 'on' : 'off'); } catch {} },
    setVolume(v) { vol = v; if (master) master.gain.value = v; if (fbAudio) fbAudio.volume = v; },
    get playing() { return playing; }, get volume() { return vol; }, get lastError() { return lastError; },
  };
})();
