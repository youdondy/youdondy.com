/* 소리: 백색소음류, 찢는 소리, 효과음. 모두 브라우저에서 직접 합성한다(음원 파일 없음).
   기본은 Web Audio로 바로 재생하고, Web Audio가 막혀 있으면 같은 소리를 미리 녹음(오프라인 합성)해서
   일반 <audio>로 재생한다. 소리 장치는 '클릭/터치가 끝난 순간/키 입력'처럼 브라우저가 허락하는 순간에만 깨운다. */
const Sound = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const SR = 44100;
  let ac = null, master = null, vol = 0.6, nodes = [], timers = [], playing = null, fbAudio = null, lastError = '';
  let songEl = null, songMeta = null, songListeners = new Set();
  const emitSong = () => songListeners.forEach(fn => { try { fn(); } catch {} });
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
  const unlock = () => { const a = ctx(); if (a && a.state !== 'running') a.resume().catch(() => {}); };
  ['click', 'touchend', 'keydown'].forEach(ev => document.addEventListener(ev, unlock, { capture: true, passive: true }));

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

  /* ---------- 효과음 정의: (소리 장치, 출력, 시작 시각) ---------- */
  const SFX = {
    tap: (a, o, t) => beep(a, o, t, 880, 0, 0.04, 'sine', 0.05),
    open: (a, o, t) => beep(a, o, t, 520, 780, 0.07, 'sine', 0.04),
    jump: (a, o, t) => beep(a, o, t, 380, 760, 0.09, 'square', 0.04),
    coin: (a, o, t) => { beep(a, o, t, 988, 0, 0.06, 'square', 0.04); beep(a, o, t + 0.06, 1319, 0, 0.12, 'square', 0.04); },
    perfect: (a, o, t) => { beep(a, o, t, 1047, 0, 0.06, 'square', 0.04); beep(a, o, t + 0.06, 1568, 0, 0.14, 'square', 0.04); },
    pop: (a, o, t) => beep(a, o, t, 600, 200, 0.08, 'triangle', 0.08),
    flip: (a, o, t) => beep(a, o, t, 300, 900, 0.12, 'sawtooth', 0.025),
    thud: (a, o, t) => { beep(a, o, t, 140, 60, 0.12, 'sine', 0.12); burst(a, o, t, 0.05, 400, 0.15); },
    hit: (a, o, t) => { beep(a, o, t, 220, 70, 0.25, 'square', 0.06); burst(a, o, t, 0.12, 700, 0.2); },
    bomb: (a, o, t) => { burst(a, o, t, 0.3, 300, 0.4); beep(a, o, t, 120, 40, 0.3, 'sawtooth', 0.06); },
    win: (a, o, t) => [523, 659, 784, 1047].forEach((f, i) => beep(a, o, t + i * 0.09, f, 0, i === 3 ? 0.3 : 0.1, 'square', 0.045)),
    dart: (a, o, t) => { for (let k = 0; k < 6; k++) burst(a, o, t + k * 0.03, 0.04, 800 + k * 500, 0.06); },
    notify: (a, o, t) => { beep(a, o, t, 1175, 0, 0.12, 'sine', 0.06); beep(a, o, t + 0.12, 1568, 0, 0.2, 'sine', 0.06); },
    grab: (a, o, t) => beep(a, o, t, 500, 300, 0.1, 'square', 0.04),
    // 종이 찢는 소리: 잡음 조각을 빠르게 이어 붙이면서 음높이를 올린다
    tear: (a, o, t) => { for (let k = 0; k < 18; k++) burst(a, o, t + k * 0.022 + Math.random() * 0.01, 0.025 + Math.random() * 0.02, 900 + k * 220 + Math.random() * 500, 0.3 + Math.random() * 0.35); },
  };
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
  function stopSong() {
    if (songEl) {
      songEl.onended = songEl.ontimeupdate = songEl.onerror = null;
      songEl.pause();
      songEl.src = '';
      songEl = null;
    }
    songMeta = null;
  }
  function stopNoise() {
    timers.forEach(clearInterval); timers = [];
    nodes.forEach(n => { try { n.stop(); } catch {} }); nodes = [];
    if (fbAudio) { fbAudio.pause(); fbAudio = null; }
    stopSong();
    playing = null;
    emitSong();
  }
  function playSong(meta, onEnd) {
    if (!meta || !meta.previewUrl) return false;
    // 같은 곡을 다시 누르면 일시정지/재개 토글
    if (songEl && songMeta && songMeta.id === meta.id) {
      if (songEl.paused) { songEl.play().catch(e => { lastError = String(e); }); }
      else { songEl.pause(); }
      emitSong();
      return true;
    }
    stopNoise();
    playing = 'song:' + meta.id;
    songMeta = meta;
    const el = new Audio(meta.previewUrl);
    el.volume = vol;
    el.preload = 'auto';
    el.ontimeupdate = () => emitSong();
    el.onplay = () => emitSong();
    el.onpause = () => emitSong();
    el.onended = () => {
      if (songEl !== el) return;
      if (onEnd) onEnd();
      else { stopNoise(); }
    };
    el.onerror = () => {
      if (songEl !== el) return;
      lastError = 'audio_error';
      stopNoise();
    };
    songEl = el;
    el.play().catch(e => { lastError = String(e); emitSong(); });
    emitSong();
    return true;
  }
  function seekSong(ratio) {
    if (songEl && songEl.duration && isFinite(songEl.duration)) {
      songEl.currentTime = Math.max(0, Math.min(1, ratio)) * songEl.duration;
      emitSong();
    }
  }
  function songState() {
    if (!songEl || !songMeta) return null;
    return {
      meta: songMeta,
      paused: songEl.paused,
      cur: songEl.currentTime || 0,
      dur: isFinite(songEl.duration) ? songEl.duration : 30,
    };
  }
  function onSongChange(fn) {
    songListeners.add(fn);
    return () => songListeners.delete(fn);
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

  /* ---------- 효과음 ---------- */
  let sfxOn = true;
  try { sfxOn = localStorage.getItem('yd.sfx') !== 'off'; } catch {}
  function play(name) {
    const def = SFX[name]; if (!def) return;
    whenReady(a => def(a, master, a.currentTime), () => playFallback('sfx-' + name, SFX_LEN[name] || 0.3, (oc, dest) => def(oc, dest, 0)));
  }
  function sfx(name) { if (sfxOn) play(name); }
  // 순서 기억 게임의 패드 소리
  function tone(f, d) { whenReady(a => beep(a, master, a.currentTime, f, 0, d, 'square', 0.07), () => playFallback('tone-' + f + '-' + d, d + 0.05, (oc, dest) => beep(oc, dest, 0, f, 0, d, 'square', 0.07))); }

  // 설정 화면에 보여 줄 소리 상태
  function status() {
    if (!AC) return '이 브라우저는 소리 합성을 지원하지 않아요 (보조 재생으로 시도)';
    if (!ac) return '아직 꺼져 있어요. 화면을 한 번 누르면 켜져요';
    return { running: '정상 작동 중', suspended: '브라우저가 막고 있어요. 화면을 한 번 눌러 주세요', interrupted: '다른 앱이 소리를 쓰는 중이에요', closed: '꺼졌어요. 새로고침해 주세요' }[ac.state] || ac.state;
  }

  return {
    KINDS, noise, stopNoise, playSong, seekSong, songState, onSongChange, track, tone, sfx, status,
    tear: () => play('tear'),            // 메모 찢기는 효과음 설정과 관계없이 난다
    test: () => play('coin'),
    get sfxOn() { return sfxOn; }, setSfx(v) { sfxOn = v; try { localStorage.setItem('yd.sfx', v ? 'on' : 'off'); } catch {} },
    setVolume(v) { vol = v; if (master) master.gain.value = v; if (fbAudio) fbAudio.volume = v; if (songEl) songEl.volume = v; },
    get playing() { return playing; }, get volume() { return vol; }, get lastError() { return lastError; },
  };
})();
