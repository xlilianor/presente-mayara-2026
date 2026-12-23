// Comportamento da página do presente.

// ===== EDITE AQUI: texto da carta (cada item vira um parágrafo digitado) =====
const LETTER = [
  "Considere isso um buff temporário contra boletos, reuniões e qualquer dragão que tenha que enfrentar no dia a dia.",
  "Feliz Natal, com todo o meu amor.",
  "Lilian"
];

// ===== EDITE AQUI: WhatsApp para agendar (somente números, com 55 + DDD) =====
const WHATS_NUMBER = "554933235370";
const WHATS_MSG = "Oi! Quero agendar o Amorasi Ozônio Relax que ganhei de presente. Segue o Voucher:";
const VOUCHER_FILE = "img/voucher-mayara.jpg";
const PDF_URL = "doc/presente-mayara.pdf";
const GIFT_AUDIO_SRC = "audio/presente_abrir.mp3";

// Ajustes de tempo (em milissegundos)
const TYPE_SPEED = 35;        // velocidade da digitação por letra
const TYPE_PUNCT_PAUSE = 250; // pausa após pontuação (., ,, ! ou ?)
const SCROLL_INTERVAL = 500;  // intervalo mínimo entre rolagens
const LOAD_MS = 2500;         // tempo de fallback da barra (só se o áudio não tocar)
const OPEN_ANIM_MS = 1050;    // duração da animação de abertura da caixa

const $ = (id) => document.getElementById(id);
const button = $('openGift');
const panel = $('panel');
const hint = $('hint');
const loader = $('loader');
const letterEl = $('letter');
const buffCard = $('buffCard');
const extras = $('extras');
const pdfArea = $('pdfArea');
const waBtn = $('waBtn');
const dlBtn = $('dlBtn');
const shareBtn = $('shareBtn');
const soundToggle = $('soundToggle');

// ===== Controle de som (Web Audio API + MP3 para Safari/iOS) =====
const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let soundEnabled = !prefersReducedMotion;
let audioCtx = null;

// Instância reutilizada para manter o buffer quente no Safari/iOS
const giftAudio = new Audio(GIFT_AUDIO_SRC);
giftAudio.preload = 'auto';
giftAudio.playsInline = true;
giftAudio.muted = !soundEnabled;

function updateSoundButton() {
  if (!soundToggle) return;
  soundToggle.textContent = soundEnabled ? '🔊 Som' : '🔇 Mudo';
  soundToggle.setAttribute('aria-label', soundEnabled ? 'Som ligado. Clique para silenciar' : 'Som desligado. Clique para ativar');
}
updateSoundButton();

if (soundToggle) {
  soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    giftAudio.muted = !soundEnabled;
    if (!soundEnabled) giftAudio.pause();
    updateSoundButton();
    if (soundEnabled) unlockAudio();
  });
}

function unlockAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}

// Som de conquista estilo 8-bit (onda quadrada, arpejo curto)
function playAchievementChime() {
  if (!soundEnabled || prefersReducedMotion) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    // Dó, Mi, Sol, Dó, Sol, Dó: arpejo de "level up"
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.08;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.setValueAtTime(0.0001, t + 0.07);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.08);
    });
  } catch (e) {
    // Silencioso caso o navegador bloqueie áudio
  }
}

// Dispara o MP3 no gesto do clique; se falhar, cai no som sintético
function playWrapSound() {
  if (!soundEnabled || prefersReducedMotion) return Promise.resolve(false);

  giftAudio.muted = false;
  giftAudio.currentTime = 0;

  try {
    const playPromise = giftAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      return playPromise
        .then(() => true)
        .catch((err) => {
          console.warn('MP3 não tocou, usando som sintético:', err);
          playWrapSynthFallback();
          return false;
        });
    }
    return Promise.resolve(true);
  } catch (e) {
    playWrapSynthFallback();
    return Promise.resolve(false);
  }
}

function playWrapSynthFallback() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});

    const start = audioCtx.currentTime + 0.02;
    const duration = 1.2;
    const bufferSize = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 0.6;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    for (let k = 0; k < 6; k++) {
      const t = start + k * 0.15;
      gain.gain.exponentialRampToValueAtTime(0.5, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.05, t + 0.12);
    }
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(start);
    noise.stop(start + duration);
  } catch (e) {
    // Silencioso caso o navegador bloqueie áudio
  }
}

// ===== WhatsApp =====
const whatsUrl = "https://wa.me/" + WHATS_NUMBER + "?text=" + encodeURIComponent(WHATS_MSG);
waBtn.href = whatsUrl;
waBtn.addEventListener('click', () => {
  waBtn.href = "https://wa.me/" + WHATS_NUMBER + "?text=" + encodeURIComponent(WHATS_MSG);
});

// ===== Compartilhar voucher no celular =====
if (shareBtn) {
  shareBtn.addEventListener('click', async () => {
    try {
      if (navigator.share) {
        const res = await fetch(VOUCHER_FILE);
        if (res.ok) {
          const blob = await res.blob();
          const fileName = VOUCHER_FILE.split('/').pop();
          const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'Voucher Amorasi Ozônio Relax',
              text: WHATS_MSG,
              files: [file]
            });
            return;
          }
        }
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    if (dlBtn) dlBtn.click();
  });
}

let skipRequested = false;

// Rola a página para mostrar o elemento, sem exagerar (no máximo a cada ~500 ms)
let lastFollow = 0;
function followScroll(el, force = false) {
  const now = performance.now();
  if (!force && now - lastFollow < SCROLL_INTERVAL) return;
  lastFollow = now;
  el.scrollIntoView({
    behavior: prefersReducedMotion ? 'auto' : 'smooth',
    block: 'center'
  });
}

// ===== Abertura do presente: caixa, fotos e barra seguem o relógio do som =====
const giftWrap = document.querySelector('.gift-wrap');
const OPEN_S = OPEN_ANIM_MS / 1000;

function setOpen(v) {
  giftWrap.style.setProperty('--open', Math.min(1, Math.max(0, v)).toFixed(3));
}

button.addEventListener('click', () => {
  if (button.dataset.opened) return;
  button.dataset.opened = 'yes';
  button.disabled = true;

  if (soundEnabled) unlockAudio();

  // 1) O som dispara no gesto do clique (exigência do Safari)
  const mp3Promise = playWrapSound();
  hint.style.display = 'none';
  panel.classList.add('opening');

  // 2) A abertura avança com o tempo real do áudio
  mp3Promise.then((mp3Started) => {
    const t0 = performance.now();
    const tick = () => {
      const elapsedMs = performance.now() - t0;
      let v;
      if (mp3Started && giftAudio.currentTime > 0) {
        v = giftAudio.currentTime / OPEN_S;
        if (giftAudio.paused && !giftAudio.ended) v = 1; // som silenciado no meio
      } else {
        v = elapsedMs / OPEN_ANIM_MS; // plano B: sem som, usa o relógio
      }
      setOpen(v);
      if (v < 1) return requestAnimationFrame(tick);
      finishOpen(mp3Started);
    };
    requestAnimationFrame(tick);
  });
});

// Caixa totalmente aberta: mostra a barra e começa a acompanhar o som
function finishOpen(mp3Started) {
  setOpen(1);
  panel.classList.remove('opening');
  panel.classList.add('revealed');
  button.style.display = 'none';
  loader.style.display = 'block';
  loader.scrollIntoView({ behavior: 'smooth', block: 'center' });

  if (mp3Started) followAudio();
  else runFallbackLoad(LOAD_MS);
}

// A barra começa quando a caixa some e termina junto com o fim do som.
// Os primeiros OPEN_ANIM_MS do áudio tocam durante a animação da caixa,
// então a barra cobre só o restante do áudio.
function followAudio() {
  const offset = OPEN_ANIM_MS / 1000;
  const tick = () => {
    const d = giftAudio.duration;

    // Som pausado no meio (ex.: usuário silenciou): completa a barra
    if (giftAudio.paused && !giftAudio.ended) return finishLoad();

    if (!Number.isFinite(d) || d <= offset) return runFallbackLoad(LOAD_MS);

    const p = giftAudio.ended
      ? 1
      : Math.min(1, Math.max(0, (giftAudio.currentTime - offset) / (d - offset)));
    setBar(p);
    if (p < 1) requestAnimationFrame(tick);
    else finishLoad();
  };
  requestAnimationFrame(tick);
}

// Plano B: barra com tempo fixo, usada só se o áudio não tocar
function runFallbackLoad(durationMs) {
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min(1, (now - start) / durationMs);
    setBar(p);
    if (p < 1) requestAnimationFrame(tick);
    else finishLoad();
  };
  requestAnimationFrame(tick);
}

function setBar(p) {
  const v = Math.round(p * 100);
  $('loadBar').style.width = v + '%';
  $('loadPct').textContent = v + '%';
}

function finishLoad() {
  setBar(1);
  setTimeout(afterLoading, 400);
}

function afterLoading() {
  loader.style.display = 'none';
  typeLetter();
}

function showAchievement() {
  const a = $('achievement');
  if (!a) return;
  a.classList.remove('show');
  void a.offsetWidth;
  a.classList.add('show');
  playAchievementChime();
  setTimeout(() => a.classList.remove('show'), 2000);
}

// Digita a carta como diálogo de RPG
function typeLetter() {
  letterEl.style.display = 'block';
  letterEl.addEventListener('click', () => { skipRequested = true; }, { once: true });

  let index = 0;
  (function nextParagraph() {
    if (index >= LETTER.length) return finishLetter();
    const p = document.createElement('p');
    const isSign = index === LETTER.length - 1;
    if (isSign) p.classList.add('sign');
    p.classList.add('cursor');
    letterEl.appendChild(p);
    followScroll(p, true);
    typeLine(p, LETTER[index], () => {
      p.classList.remove('cursor');
      index++;
      setTimeout(nextParagraph, 350);
    });
  })();
}

function typeLine(el, text, done) {
  let i = 0;
  (function tick() {
    if (skipRequested || i >= text.length) {
      el.textContent = text;
      return done();
    }
    i++;
    el.textContent = text.slice(0, i);
    followScroll(el);

    const char = text[i - 1];
    const isMidPunctuation = i < text.length && /[.,!?]/.test(char);
    const delay = isMidPunctuation ? TYPE_PUNCT_PAUSE : TYPE_SPEED;
    setTimeout(tick, delay);
  })();
}

function finishLetter() {
  letterEl.querySelectorAll('.cursor').forEach((c) => c.classList.remove('cursor'));

  // 1) Ficha do presente entra na tela
  if (buffCard) buffCard.style.display = 'block';
  setTimeout(() => {
    const target = buffCard || pdfArea;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 300);

  // 2) Depois, PDF e botões aparecem e a tela desce até o PDF
  setTimeout(() => {
    pdfArea.style.display = 'block';
    extras.style.display = 'block';
    renderPdfInline();
    pdfArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 1600);

  // A conquista só aparece quando o PDF (Spa Day) entra na tela
  watchPdfForAchievement();
}

function watchPdfForAchievement() {
  if (!('IntersectionObserver' in window)) {
    showAchievement();
    return;
  }
  const obs = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      obs.disconnect();
      showAchievement();
    }
  }, { threshold: 0.2, rootMargin: '0px 0px -40% 0px' });
  obs.observe(pdfArea);
}

let pdfRendered = false;

async function renderPdfInline() {
  const viewer = $('pdfViewer');
  const status = $('pdfStatus');
  if (!viewer || pdfRendered) return;
  pdfRendered = true;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  if (!isIOS) {
    viewer.innerHTML = `<iframe src="${PDF_URL}" title="Apresentação do presente Ozônio Relax para Mayara"></iframe>`;
    if (status) status.style.display = 'none';
    return;
  }

  try {
    const pdfjsLib = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.min.mjs');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.worker.min.mjs';

    const doc = await pdfjsLib.getDocument(PDF_URL).promise;
    if (status) status.textContent = `0 / ${doc.numPages} páginas carregadas`;

    const containerWidth = Math.min(viewer.clientWidth || 360, 900);
    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const unscaled = page.getViewport({ scale: 1 });
      const scale = Math.min(Math.max((containerWidth - 16) / unscaled.width, 0.7), 1.6) * Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = '100%';
      canvas.style.height = 'auto';
      canvas.className = 'pdf-page-canvas';

      viewer.appendChild(canvas);
      followScroll(canvas, true);
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      if (status) status.textContent = `${pageNum} / ${doc.numPages} páginas carregadas`;
    }
    if (status) status.style.display = 'none';
  } catch (e) {
    viewer.innerHTML = `<iframe src="${PDF_URL}" title="Apresentação do presente Ozônio Relax para Mayara"></iframe>`;
    if (status) status.textContent = 'Se não aparecer no iPhone, use "Abrir PDF em tela cheia" acima.';
  }
}
