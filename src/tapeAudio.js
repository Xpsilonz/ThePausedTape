// Tape sound: plays the inserted side's audio file in step with the deck,
// plus small sound effects made in code (no files): key clicks and the winding whirr.
//
// Two browser audio tools are used:
//  - <audio> element (HTMLAudioElement): plays a sound file. Good for long recordings.
//  - Web Audio (AudioContext): builds sounds from code, e.g. filtered noise. Good for effects.
// Browsers only allow sound after the player has clicked or pressed a key, so unlock()
// must be called from inside a click.

export function createTapeAudio() {
  const voice = new Audio();
  voice.preload = 'auto';
  let currentSrc = null;
  let blocked = false;  // the browser refused to play (no click yet); wait for unlock()

  let ctx = null;       // Web Audio context, created on the first click
  let noise = null;     // 2 seconds of random noise, reused for every effect
  let whirrGain = null; // volume knob for the winding sound

  function unlock() {
    blocked = false;
    if (ctx) return ctx.resume();
    ctx = new AudioContext();

    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // Whirr: looping noise through a band-pass filter (keeps a narrow band of pitches),
    // silent until the tape winds.
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900;
    band.Q.value = 0.8;
    whirrGain = ctx.createGain();
    whirrGain.gain.value = 0;
    src.connect(band).connect(whirrGain).connect(ctx.destination);
    src.start();
  }

  // A short mechanical "clack" for key presses.
  function click() {
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 2500;
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05); // very fast fade = a click
    src.connect(low).connect(gain).connect(ctx.destination);
    src.start(t, Math.random()); // random spot in the noise so clicks vary a little
    src.stop(t + 0.06);
  }

  // Where the audio file is right now, if it's actually playing; otherwise null.
  // While playing, the deck follows this clock so subtitles match the sound exactly.
  function time() {
    return !voice.paused && !voice.ended && voice.readyState >= 2 ? voice.currentTime : null;
  }

  // Call every frame: start/stop/seek the audio to match the deck.
  function sync(deck) {
    const side = deck.tape ? deck.tape.data.sides[deck.tape.side] : null;
    const src = side?.audio ?? null;
    if (src !== currentSrc) { // a different tape/side went in (or out)
      currentSrc = src;
      voice.pause();
      if (src) voice.src = src;
      else voice.removeAttribute('src');
    }

    const pastEnd = voice.duration && deck.position >= voice.duration - 0.05;
    const shouldPlay = src && deck.mode === 'play' && !deck.paused && !pastEnd;
    if (shouldPlay && voice.paused && !blocked) {
      voice.currentTime = deck.position; // pick up exactly where the tape is
      voice.play().catch((err) => {
        blocked = true;
        console.warn('Audio could not play:', err);
      });
    } else if (!shouldPlay && !voice.paused) {
      voice.pause();
    }

    if (whirrGain) {
      const winding = deck.mode === 'fastForward' || deck.mode === 'rewind';
      // setTargetAtTime glides to the new volume instead of jumping (no pops)
      whirrGain.gain.setTargetAtTime(winding ? 0.05 : 0, ctx.currentTime, 0.05);
    }
  }

  return { unlock, click, time, sync };
}
