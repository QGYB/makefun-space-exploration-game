export function seededRandom(seed) {
  let state = (seed >>> 0) || 0xacd263ed;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
