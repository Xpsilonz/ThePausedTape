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
