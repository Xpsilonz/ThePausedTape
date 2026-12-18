// "Retrieve a memory": the clue mechanic, in the style of the Unlock! board game.
// The player spots a number (on a label, in a tape, on an artifact), types it in,
// and if it matches a code in content/memories.json the evidence for it appears.
// A wrong number just gets a "can't remember" line.

// Thai keyboards can type Thai digits (๐–๙); treat them the same as 0–9.
const toArabicDigits = (s) => s.replace(/[๐-๙]/g, (c) => String(c.charCodeAt(0) - 0x0e50));

export function createMemoryRetrieval({ text, memories, onFound = () => {} }) {
  const found = new Set(); // codes already retrieved (for a log/backlog later)

  // Button that is always on screen
  const openBtn = document.createElement('button');
  openBtn.className = 'memory-open';
  openBtn.textContent = text.button;

  // Modal = a window on top of everything that blocks clicks to the game behind it
  const modal = document.createElement('div');
  modal.className = 'memory-modal';
  modal.innerHTML = `
    <form class="memory-card memory-ask">
      <label class="memory-prompt"></label>
      <input class="memory-input" inputmode="numeric" autocomplete="off" maxlength="6" />
      <div class="memory-wrong"></div>
      <div class="memory-actions">
        <button type="submit" class="memory-submit"></button>
        <button type="button" class="memory-close"></button>
      </div>
    </form>
    <div class="memory-card memory-evidence">
      <div class="memory-code"></div>
      <h2 class="memory-title"></h2>
      <img class="memory-image" alt="" />
      <p class="memory-text"></p>
      <div class="memory-actions"><button type="button" class="memory-close"></button></div>
    </div>`;
  document.body.append(openBtn, modal);

  const $ = (sel) => modal.querySelector(sel);
  const ask = $('.memory-ask');
  const evidence = $('.memory-evidence');
  const input = $('.memory-input');
  const wrong = $('.memory-wrong');
  $('.memory-prompt').textContent = text.prompt;
  $('.memory-submit').textContent = text.submit;
  modal.querySelectorAll('.memory-close').forEach((b) => {
    b.textContent = text.close;
    b.addEventListener('click', close);
  });

  function open() {
    input.value = '';
    wrong.textContent = '';
    ask.hidden = false;
    evidence.hidden = true;
    modal.classList.add('show');
    document.body.classList.add('modal-open'); // other code checks this to ignore keys
    input.focus();
  }

  function close() {
    modal.classList.remove('show');
    document.body.classList.remove('modal-open');
  }

  function showEvidence(code, memory) {
    $('.memory-code').textContent = `#${code}`;
    $('.memory-title').textContent = memory.title;
    $('.memory-text').textContent = memory.text;
    const img = $('.memory-image');
    img.hidden = !memory.image;
    if (memory.image) img.src = memory.image;
    ask.hidden = true;
    evidence.hidden = false;
  }

  ask.addEventListener('submit', (e) => {
    e.preventDefault(); // stop the browser reloading the page on form submit
    const code = toArabicDigits(input.value.trim());
    const memory = memories[code];
    if (!memory) {
      wrong.textContent = text.wrong;
      ask.classList.remove('shake');
      void ask.offsetWidth; // restart the shake animation
      ask.classList.add('shake');
      input.select();
      return;
    }
    found.add(code);
    showEvidence(code, memory);
    onFound(code, memory);
  });

  openBtn.addEventListener('click', open);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('show')) close();
  });

  return { open, close, found };
}
