/* Interaction sounds, the same three as Sprinter, synthesized live by Cuelume
   (MIT, vendor/cuelume; no audio files). Loaded by main.js.
   Keep the voices in step with Sprinter's own sound.js. */
import { play, setTheme, unlock } from './vendor/cuelume/audio/engine.js';
import { THEMES } from './vendor/cuelume/sounds/themes.js';

const note = (frequency, offset, decay, peak, attack) => (
  { kind: 'tone', waveform: 'sine', frequency, offset, attack, decay, peak });
// The slots are names Cuelume knows
const SLOT = { pop: 'select', view: 'navigate', done: 'success' };
const VOICE = {
  // Any tap, and each project passing by: a single tiny pop, always the same
  select: { masterGain: 0.45, layers: [note(494, 0, 0.045, 0.026, 0.003)] },
  // Opening or leaving a page: one round note that swells in and fades fast
  navigate: { masterGain: 0.5, layers: [note(330, 0, 0.245, 0.027, 0.03)] },
  // Something completed: a breath of air, then three notes climbing.
  // Nothing on the site completes yet; ready for e.g. "e-mail copied"
  success: {
    masterGain: 0.9,
    layers: [
      { kind: 'noise', filterType: 'lowpass', filterFrequency: 500, glideTo: 1100, glideTime: 0.14, filterQ: -3, attack: 0.09, decay: 0.1, peak: 0.018 },
      note(329.63, 0.06, 0.34, 0.028, 0.006),
      note(493.88, 0.15, 0.36, 0.025, 0.006),
      note(830.61, 0.24, 0.44, 0.02, 0.006),
      note(1661.22, 0.24, 0.2, 0.003, 0.006),
    ],
    room: 2,
  },
};
THEMES.portfolio = { ...THEMES.default, ...VOICE };
setTheme('portfolio');

// iOS: play along with music instead of pausing it, and stay quiet in silent mode
try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* ignore */ }

export const sound = (name) => play(SLOT[name]);
export { unlock };
