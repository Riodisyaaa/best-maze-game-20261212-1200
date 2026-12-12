// Eight hand-tuned depths: each adds size, sentries, thorns or a second key for a reason.
export const LEVELS = [
  { name: "1 · First Wick", cols: 15, rows: 11, loops: 3, sentries: 0, thorns: 0, keys: 1, stars: 3, picks: 1, pulses: 2, par: 55, seed: 1103 },
  { name: "2 · Chalk Garden", cols: 17, rows: 12, loops: 5, sentries: 1, thorns: 3, keys: 1, stars: 4, picks: 1, pulses: 2, par: 75, seed: 2207 },
  { name: "3 · Thorn Gallery", cols: 19, rows: 13, loops: 6, sentries: 2, thorns: 6, keys: 1, stars: 5, picks: 2, pulses: 3, par: 95, seed: 3313 },
  { name: "4 · Twin Locks", cols: 21, rows: 14, loops: 8, sentries: 2, thorns: 8, keys: 2, stars: 6, picks: 2, pulses: 3, par: 120, seed: 4421 },
  { name: "5 · Sentry Rows", cols: 23, rows: 15, loops: 10, sentries: 3, thorns: 10, keys: 2, stars: 7, picks: 2, pulses: 3, par: 145, seed: 5531 },
  { name: "6 · The Dim Archive", cols: 25, rows: 16, loops: 12, sentries: 4, thorns: 12, keys: 2, stars: 8, picks: 3, pulses: 4, par: 175, seed: 6641 },
  { name: "7 · Ember Vault", cols: 27, rows: 17, loops: 14, sentries: 5, thorns: 15, keys: 3, stars: 9, picks: 3, pulses: 4, par: 210, seed: 7753 },
  { name: "8 · Cartographer's Crown", cols: 29, rows: 18, loops: 18, sentries: 6, thorns: 18, keys: 3, stars: 10, picks: 4, pulses: 5, par: 250, seed: 8867 },
];
export function levelAt(index) { return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))]; }
export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}
