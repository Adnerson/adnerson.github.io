// Background music and sound effects.
//
// The music is the MP3 named in content.js. The button, card and chip sounds are the
// recordings in sounds/. The other effects are short notes and bursts of noise
// made with the Web Audio API, which also stand in for a recording that can't load.

const EFFECTS_VOLUME = 0.35;

const music = new Audio();
music.loop = true;
music.preload = settings.music ? "auto" : "none"; // download it early, so it can start at once
music.volume = CONTENT.music.volume;
music.src = CONTENT.music.file;

// Skip any silence at the start of the track
music.addEventListener("loadedmetadata", () => (music.currentTime = CONTENT.music.start ?? 0), {
  once: true,
});

let audio = null; // the AudioContext, created on the visitor's first click
let effectsOutput = null; // every effect plays through this volume control
let noiseBuffer = null; // half a second of static, used for clicks and swishes

// Effects need a click or key press first, and most browsers block the music
// until then too, so main.js calls this from those events.
function startAudio() {
  if (audio) {
    if (audio.state === "suspended" && !document.hidden) audio.resume();
    return;
  }

  audio = new AudioContext();

  // The compressor keeps overlapping sounds from distorting
  const compressor = audio.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.connect(audio.destination);

  effectsOutput = audio.createGain();
  effectsOutput.gain.value = settings.effects ? EFFECTS_VOLUME : 0;
  effectsOutput.connect(compressor);

  noiseBuffer = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = Math.random() * 2 - 1;
  }

  updateSound();
}

// Makes the music and effects match the current settings.
function updateSound() {
  if (audio) {
    const volume = settings.effects ? EFFECTS_VOLUME : 0;
    effectsOutput.gain.setTargetAtTime(volume, audio.currentTime, 0.02);
  }

  if (settings.music && !document.hidden) {
    music.play().catch(() => {}); // stay silent if the browser blocks it or the file is missing
  } else {
    music.pause();
  }
}

// Pause everything while the tab is in the background
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    audio?.suspend();
  } else {
    audio?.resume();
  }
  updateSound();
});

// --- Building blocks ---

// Notes are MIDI numbers: 60 is middle C, and each step is one semitone.
function noteToFrequency(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

// Plays one note.
//   slide: how many semitones the pitch moves by the end
//   cutoff: softens the sound by removing frequencies above this
function playNote(shape, note, start, length, volume, { slide = 0, cutoff = 0 } = {}) {
  const oscillator = audio.createOscillator();
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(noteToFrequency(note), start);
  if (slide) {
    oscillator.frequency.exponentialRampToValueAtTime(noteToFrequency(note + slide), start + length);
  }

  // Rise quickly, then fade out. The fade can't reach exactly zero.
  const fade = audio.createGain();
  fade.gain.setValueAtTime(0.0001, start);
  fade.gain.linearRampToValueAtTime(volume, start + 0.005);
  fade.gain.exponentialRampToValueAtTime(0.0001, start + length);

  if (cutoff) {
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    filter.Q.value = 2;
    oscillator.connect(filter).connect(fade);
  } else {
    oscillator.connect(fade);
  }

  fade.connect(effectsOutput);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

// Plays a burst of static that sweeps from one frequency to another.
function playNoise(start, length, volume, fromFrequency, toFrequency) {
  const source = audio.createBufferSource();
  source.buffer = noiseBuffer;

  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(fromFrequency, start);
  filter.frequency.exponentialRampToValueAtTime(toFrequency, start + length);

  const fade = audio.createGain();
  fade.gain.setValueAtTime(volume, start);
  fade.gain.exponentialRampToValueAtTime(0.0001, start + length);

  source.connect(filter).connect(fade).connect(effectsOutput);
  source.start(start, Math.random() * 0.2, length);
}

// --- Recordings ---
// Which file each effect plays. Volume is relative to the other effects.
// A speed below 1 makes the sound lower and slower.

const RECORDINGS = {
  buttonClick: { file: "sounds/button.mp3", volume: 0.6 },
  cancel: { file: "sounds/cancel.mp3", volume: 0.3 },
  pickCard: { file: "sounds/card1.mp3", volume: 0.4 },
  unpickCard: { file: "sounds/card1.mp3", volume: 0.35, speed: 0.7 },
  discardCard: { file: "sounds/card1.mp3", volume: 0.35, speed: 0.7 },
  dealCard: { file: "sounds/card1.mp3", volume: 0.4 },
  changeDeck: { file: "sounds/cardSlide1.mp3", volume: 0.6 },
  throwCard: { file: "sounds/cardSlide2.mp3", volume: 0.6 },
  shuffleCards: { file: "sounds/cardFan2.mp3", volume: 1 },
  scoreCard: { file: "sounds/chips1.mp3", volume: 0.8 },
  handTotal: { file: "sounds/chips2.mp3", volume: 0.33 },
};

// Loads the recordings as the page opens, so they are ready for the first click
async function loadRecording(recording) {
  try {
    const response = await fetch(recording.file);
    const decoder = new OfflineAudioContext(1, 1, 44100);
    recording.sound = await decoder.decodeAudioData(await response.arrayBuffer());
  } catch {
    // Browsers block this when index.html is opened as a file. EFFECTS covers for it.
  }
}

Object.values(RECORDINGS).forEach(loadRecording);

function playRecording({ sound, volume, speed = 1 }, start, pitch) {
  const source = audio.createBufferSource();
  source.buffer = sound;
  source.playbackRate.value = speed * pitch;
  const gain = audio.createGain();
  gain.gain.value = volume;
  source.connect(gain).connect(effectsOutput);
  source.start(start);
}

// --- The effects made in code ---

// Each scoring card plays a step higher than the one before it
const SCORE_STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19];

const EFFECTS = {
  buttonClick(start) {
    playNote("square", 64, start, 0.07, 0.13, { slide: -12, cutoff: 1800 });
    playNoise(start, 0.02, 0.2, 3200, 1800);
  },

  cancel(start) {
    playNote("square", 57, start, 0.09, 0.13, { slide: -12, cutoff: 1400 });
  },

  pickCard(start) {
    playNote("triangle", 74, start, 0.09, 0.3, { slide: 5 });
    playNoise(start, 0.025, 0.12, 4200, 3000);
  },

  discardCard(start) {
    playNote("triangle", 66, start, 0.12, 0.2, { slide: -5 });
  },

  unpickCard(start) {
    playNote("triangle", 72, start, 0.09, 0.26, { slide: -6 });
  },

  moveCard(start) {
    playNoise(start, 0.03, 0.22, 2400, 1500);
  },

  dealCard(start) {
    playNoise(start, 0.13, 0.26, 900, 3800);
    playNote("sine", 50, start + 0.1, 0.06, 0.22, { slide: -8 });
  },

  shuffleCards(start) {
    for (let i = 0; i < 5; i++) EFFECTS.moveCard(start + i * 0.045);
  },

  changeDeck(start) {
    EFFECTS.dealCard(start);
  },

  throwCard(start) {
    playNoise(start, 0.2, 0.3, 3600, 600);
  },

  scoreCard(start, position) {
    const step = SCORE_STEPS[Math.min(position, SCORE_STEPS.length - 1)];
    const note = 72 + step;
    playNote("triangle", note, start, 0.24, 0.34);
    playNote("square", note + 12, start, 0.1, 0.06, { cutoff: 4000 });
    playNote("sine", note + 19, start + 0.02, 0.3, 0.07);
  },

  handTotal(start) {
    [60, 67, 72, 76, 79].forEach((note, i) => {
      playNote("triangle", note, start + i * 0.045, 0.55, 0.2);
    });
    playNoise(start, 0.3, 0.12, 1200, 7000);
  },

  unlock(start) {
    [67, 74, 79, 86].forEach((note, i) => {
      playNote("triangle", note, start + i * 0.09, 0.6, 0.2);
      playNote("sine", note + 12, start + i * 0.09, 0.4, 0.06);
    });
  },

  newBest(start) {
    [72, 76, 79, 84, 88, 91].forEach((note, i) => {
      const noteStart = start + i * 0.075;
      playNote("triangle", note, noteStart, 0.5, 0.2);
      playNote("square", note, noteStart, 0.12, 0.04, { cutoff: 3500 });
    });
  },
};

// Plays an effect by name, after an optional delay in seconds.
// position is only used by scoreCard.
function playEffect(name, { delay = 0, position = 0 } = {}) {
  if (!audio || audio.state !== "running" || !settings.effects) return;
  const start = audio.currentTime + 0.005 + delay;
  const recording = RECORDINGS[name];
  if (recording?.sound) {
    playRecording(recording, start, 1 + position * 0.08); // each scoring card sounds a little higher
  } else {
    EFFECTS[name](start, position);
  }
}
