// Subtitles synced to the tape position, typed in word by word.
//
// Thai has no spaces between words, so the browser can't tell where words are.
// Intl.Segmenter splits Thai text into words. Each word becomes an unbreakable
// <span>, so lines only ever wrap between whole words, and the typewriter reveals
// whole words instead of cutting through a vowel or tone mark.

const segmenter = new Intl.Segmenter('th', { granularity: 'word' });
const REVEAL_MAX = 1.5;      // seconds to type out a line, at most
const REVEAL_FRACTION = 0.4; // ...or this share of the line's duration, if shorter

export function createSubtitles() {
  const el = document.createElement('div');
  el.className = 'subtitles';
  document.body.appendChild(el);

  let line = null;   // the subtitle entry currently shown
  let words = [];    // its <span>s
  let shown = 0;     // how many are visible

  function setLine(next) {
    line = next;
    el.replaceChildren();
    words = [];
    shown = 0;
    if (!next) return;
    for (const { segment } of segmenter.segment(next.text)) {
      if (!segment.trim()) { // a space: keep it as plain text, so lines can break there too
        el.append(segment);
        continue;
      }
      const span = document.createElement('span');
      span.textContent = segment;
      span.style.visibility = 'hidden'; // takes up space already, so the line doesn't jump around
      el.appendChild(span);
      words.push(span);
    }
  }

  // Call every frame. Subtitles show while the tape is in play mode (also when paused).
  function update(deck) {
    const side = deck.tape && deck.mode === 'play' ? deck.tape.data.sides[deck.tape.side] : null;
    const pos = deck.position;
    const next = side?.subtitles?.find((s) => pos >= s.start && pos < s.end) ?? null;
    if (next !== line) setLine(next);
    if (!line) return;

    const revealTime = Math.min(REVEAL_MAX, (line.end - line.start) * REVEAL_FRACTION);
    const k = Math.min(1, (pos - line.start) / revealTime);
    const count = Math.ceil(k * words.length);
    while (shown < count) words[shown++].style.visibility = 'visible';
  }

  return { update };
}
