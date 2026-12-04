export function createAudio() {
  let audio;
  function unlock() {
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  }

  function chime(event) {
    if (audio?.state !== 'running') return;
    const melody = {
      scan: [440, 660], dock: [392, 523, 659], anomaly: [330, 494, 659, 988],
      atlas: [392, 494, 587, 784], charter: [392, 494, 587, 784],
      adrift: [260, 194], timeout: [260, 194],
    }[event];
    if (!melody) return;
    melody.forEach((frequency, index) => {
      const start = audio.currentTime + index * 0.095;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = 'sine';
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(0.08, start + 0.03);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.44);
      tone.connect(volume).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 0.45);
    });
  }
  return { unlock, chime };
}
