
const SCORES = {
  buy: [494, 660], sell: [880, 1320, 1760], discovery: [392, 587, 784, 1175],
  dock: [220, 330], scan: [330], win: [523, 659, 784, 1047, 1568], loss: [392, 293, 196],
};

export function createAudio() {
  let context;
  let muted = false;
  return {
    toggle() {
      muted = !muted;
      return muted;
    },
    unlock() {
      if (!window.AudioContext) return;
      context ??= new AudioContext();
      if (context.state === 'suspended') context.resume().catch(() => {});
    },
    play(cue) {
      const score = SCORES[cue];
      if (!score || !context || muted) return;
      score.forEach((frequency, index) => {
        const tone = context.createOscillator();
        const gain = context.createGain();
        const start = context.currentTime + index * .08;
        tone.type = cue === 'sell' ? 'triangle' : 'sine';
        tone.frequency.value = frequency;
        gain.gain.setValueAtTime(.001, start);
        gain.gain.exponentialRampToValueAtTime(.12, start + .015);
        gain.gain.exponentialRampToValueAtTime(.001, start + .24);
        tone.connect(gain).connect(context.destination);
        tone.start(start);
        tone.stop(start + .25);
      });
    },
  };
}
