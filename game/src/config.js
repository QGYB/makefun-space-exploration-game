export const WIDTH = 1280;
export const HEIGHT = 800;
export const MAP = { x: 28, y: 139, w: 892, h: 566 };
export const REQUIRED = 6;
export const LIMIT = 180;
export const HOME = { x: 113, y: 624 };
export const ANOMALY = { x: 485, y: 420, name: 'The Listening Fold' };

export const SITES = [
  { name: 'Lamplock', x: 145, y: 525, kind: 'relay', label: 'SERVICE RELAY', color: '#73f5cc', fuel: 42, safe: true, clue: 1, text: 'The beacon repeats a docking clearance for a ship that never existed.' },
  { name: 'Silt Crown', x: 188, y: 341, kind: 'rings', label: 'RINGED WORLD', color: '#f6af83', fuel: 10, clue: 2, text: 'Its rings hold the missing ship’s silhouette, one particle at a time.' },
  { name: 'Morrow Glass', x: 331, y: 234, kind: 'comet', label: 'ICE COMET', color: '#93dcff', fuel: 20, clue: 3, text: 'A cylinder in the ice calls the silhouette a memory that can be flown.' },
  { name: 'Kite Ossuary', x: 553, y: 237, kind: 'tomb', label: 'ASTEROID TOMB', color: '#d2aafa', fuel: 12, clue: 4, text: 'Nine empty graves. Each is wired to send its silence to the same address.' },
  { name: 'Bell Foundry', x: 771, y: 282, kind: 'factory', label: 'SERVICE FOUNDRY', color: '#73f5cc', fuel: 49, safe: true, clue: 5, text: 'They built a receiver at the center, large enough to hear the dead.' },
  { name: 'Pale Orchard', x: 805, y: 449, kind: 'moon', label: 'HOLLOW MOON', color: '#cbd5a9', fuel: 13, clue: 6, text: 'The receiver answered with weather, birthdays, and the sound of kitchen doors.' },
  { name: 'Ragged Choir', x: 724, y: 596, kind: 'wrecks', label: 'WRECK FIELD', color: '#f78591', fuel: 18, clue: 7, text: 'When the crews heard themselves answer, they cut the receiver’s power.' },
  { name: 'Tern Vault', x: 521, y: 611, kind: 'vault', label: 'SEALED ARCHIVE', color: '#8fb6ff', fuel: 22, clue: 8, text: 'One keeper left a key. Six voices can retune the Fold to receive only.' },
  { name: 'Ember Shoal', x: 313, y: 566, kind: 'shoal', label: 'VOLCANIC SHOAL', color: '#ff9a63', fuel: 14, clue: -1, text: 'The keeper’s last instruction: let their voices through. Leave the door shut.' },
];

export const HAZARDS = [
  { x: 304, y: 413, r: 57, type: 'RADIATION', color: '#ff9272', drain: 3.4, damage: 3.1 },
  { x: 655, y: 395, r: 53, type: 'GRAVITY', color: '#c292ff', drain: 2.1, damage: 2.2 },
  { x: 617, y: 533, r: 40, type: 'DEBRIS', color: '#f4c989', drain: 1, damage: 5 },
];
