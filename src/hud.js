// HUD = "heads-up display": flat 2D text drawn on top of the 3D view, made with plain HTML.
const el = document.createElement('div');
el.id = 'hud';
document.body.appendChild(el);

const hidden = document.createElement('div');
hidden.className = 'hud-hidden';
const toast = document.createElement('div');
toast.className = 'hud-toast';
el.append(hidden, toast);

// Hidden message: shown only while its condition holds (e.g. during fast forward).
export function setHiddenMessage(text) {
  if (hidden.textContent !== (text ?? '')) hidden.textContent = text ?? '';
  hidden.classList.toggle('show', Boolean(text));
}

// Short notice that fades out by itself.
let toastTimer;
export function showToast(text) {
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
}

// Buttons shown while holding the cassette. main.js/inspect.js fill in the onX handlers.
export function createInspectPanel(text) {
  const box = document.createElement('div');
  box.className = 'hud-inspect';
  const hint = document.createElement('div');
  hint.className = 'hud-hint';
  hint.textContent = text.hint;
  const row = document.createElement('div');
  row.className = 'hud-buttons';
  box.append(hint, row);
  el.appendChild(box);

  const panel = { onFlip() {}, onInsert() {}, onPutDown() {} };
  for (const [key, handler] of [['flip', 'onFlip'], ['insert', 'onInsert'], ['putDown', 'onPutDown']]) {
    const btn = document.createElement('button');
    btn.textContent = text[key];
    btn.addEventListener('click', () => panel[handler]());
    row.appendChild(btn);
  }
  panel.show = () => box.classList.add('show');
  panel.hide = () => box.classList.remove('show');
  return panel;
}

// Fade out the loading screen from index.html.
export function hideLoading() {
  const loading = document.getElementById('loading');
  loading?.classList.add('done');
  setTimeout(() => loading?.remove(), 800);
}
