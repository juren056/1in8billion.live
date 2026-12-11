// Pure deterministic director math, shared without an engine/event import cycle.
export function makeRng(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TRACK_IDS = ['academic', 'hustle', 'craft', 'family', 'wander', 'risk'];

export function getDominantTrack(life) {
  const tr = life?.tracks;
  if (!tr) return null;
  let best = null;
  let bestVal = 1; // 至少达到 2 分才算形成主导路线
  for (const id of TRACK_IDS) {
    const v = Number(tr[id] || 0);
    if (v > bestVal) { bestVal = v; best = id; }
  }
  return best;
}

export function evalCheckChance(check, life) {
  if (!check) return 1;
  let p = Number(check.base ?? 0.5);
  if (check.stat && check.statWeight) {
    p += ((life.stats?.[check.stat] ?? 50) - 50) * Number(check.statWeight);
  }
  if (check.stat2 && check.stat2Weight) {
    p += ((life.stats?.[check.stat2] ?? 50) - 50) * Number(check.stat2Weight);
  }
  if (check.track && check.trackWeight) {
    p += (life.tracks?.[check.track] ?? 0) * Number(check.trackWeight);
  }
  if (check.quintileWeight) {
    p += ((life.quintile ?? 3) - 3) * Number(check.quintileWeight);
  }
  if (check.hobbyWeight) {
    p += ((life.hobby?.level ?? 1) - 1) * Number(check.hobbyWeight);
  }
  return Math.max(0.1, Math.min(0.95, Number(p.toFixed(2))));
}
