// Waits for the Thai fonts before anything draws text onto a canvas.
// Why: a <canvas> draws with whatever font is ready *right now*. If the Thai font
// hasn't arrived yet, it silently uses a fallback and vowels/tone marks come out wrong,
// and the texture stays wrong because it isn't redrawn.

// Read font names from the CSS variables, so style.css stays the single place to change fonts.
function cssFont(varName) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(varName);
  return value.split(',')[0].trim().replace(/['"]/g, ''); // first family in the list
}

export const FONTS = {
  body: cssFont('--font-body'), // e.g. IBM Plex Sans Thai
  hand: cssFont('--font-hand'), // e.g. Mali
};

const SAMPLE = 'กุ้งน้ำปู่ Aa'; // Thai with stacked marks, plus Latin
const TIMEOUT_MS = 5000;

export async function loadFonts() {
  const requests = [];
  for (const family of Object.values(FONTS)) {
    for (const weight of [400, 600]) {
      // .catch: a failed download must not crash the game; we just fall back.
      requests.push(
        document.fonts.load(`${weight} 32px "${family}"`, SAMPLE)
          .catch((err) => console.warn(`Font "${family}" ${weight} failed:`, err))
      );
    }
  }

  // Don't let a slow or offline connection freeze the game: give up after a few seconds.
  const timeout = new Promise((resolve) => setTimeout(resolve, TIMEOUT_MS, 'timeout'));
  const result = await Promise.race([Promise.all(requests), timeout]);

  for (const family of Object.values(FONTS)) {
    if (!document.fonts.check(`400 32px "${family}"`, SAMPLE)) {
      console.warn(`Font "${family}" did not load${result === 'timeout' ? ' (timed out)' : ''}; using fallback.`);
    }
  }
}
