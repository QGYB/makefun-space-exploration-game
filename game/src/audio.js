const motifs = {
  scan: [[480, 0, .28], [720, .12, .27]],
  find: [[330, 0, .29], [495, .09, .32], [660, .19, .46]],
  alarm: [[175, 0, .21], [139, .23, .35]],
  win: [[262, 0, .8], [392, .15, .72], [524, .31, .68], [659, .49, .8], [784, .67, 1.15]],
};

export class FlightAudio {
  enabled = true;
  context = null;

  wake() {
    if (!this.enabled || !window.AudioContext) return;
    if (!this.context) {
      this.context = new AudioContext();
      this.hum = this.context.createOscillator();
      this.volume = this.context.createGain();
      this.hum.type = 'triangle';
      this.hum.frequency.value = 45;
      this.volume.gain.value = 0;
      this.hum.connect(this.volume).connect(this.context.destination);
      this.hum.start();
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => {});
  }

  thrust(active) {
    if (!this.context) return;
    this.volume.gain.setTargetAtTime(this.enabled && active ? .032 : 0, this.context.currentTime, .065);
  }

  play(event) {
    if (!this.context || !this.enabled) return;
    for (const [frequency, offset, duration] of motifs[event]) {
      const time = this.context.currentTime + offset;
      const tone = this.context.createOscillator(), gain = this.context.createGain();
      tone.type = event === 'alarm' ? 'triangle' : 'sine';
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, time);
      gain.gain.exponentialRampToValueAtTime(.068, time + .028);
      gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
      tone.connect(gain).connect(this.context.destination);
      tone.start(time); tone.stop(time + duration + .02);
    }
  }
}
