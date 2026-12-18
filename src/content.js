// Loads JSON content (tapes, UI text) from public/content/.
async function loadJSON(path) {
  const res = await fetch(`/content/${path}`);
  if (!res.ok) throw new Error(`Could not load content/${path} (${res.status})`);
  return res.json();
}

export const loadTape = (id) => loadJSON(`tapes/${id}.json`);
export const loadUIText = (lang = 'th') => loadJSON(`ui.${lang}.json`);
export const loadMemories = () => loadJSON('memories.json');
