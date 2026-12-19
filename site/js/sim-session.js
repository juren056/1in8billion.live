// A checkpoint and its active/parked swap are committed in a single storage write.
import { readArchive, saveArchive } from './sim-shared.js';
import { buildBigDecisions, buildMilestonePause } from './sim-events.js';

// Restore the card from the trusted story pack: JSON cannot preserve option callbacks.
export function restorePrompt(life, home, locale) {
  const state = life.checkpoint;
  const legacy = !state && life.age > 0 && !life.decisions?.some(d => d.age === life.age);
  const decision = (state?.decision || legacy)
    ? buildBigDecisions(life, locale, null, state?.decision) : null;
  if (state?.decision && !decision) throw Error('Saved story card unavailable');
  const pause = !decision && (state?.pause || (legacy && !life.options.skipPauses))
    ? buildMilestonePause(life, home, locale) : null;
  return {decision, pause};
}

export function sameRevision(a, b) {
  return a?.id === b?.id && a?.runId === b?.runId && a?.revision === b?.revision;
}

export function switchRun(archive, next, parkedIndex = -1, storage) {
  const current = readArchive(storage);
  if (archive.readFailed || current.readFailed || !next || next.died ||
      !sameRevision(archive.activeLife, current.activeLife) ||
      (parkedIndex >= 0 && !sameRevision(next, current.parkedLives?.[parkedIndex]))) return false;
  archive = current;
  const parked = [...(archive.parkedLives || [])];
  if (parkedIndex >= 0) parked.splice(parkedIndex, 1);
  if (archive.activeLife && !archive.activeLife.died) parked.push(archive.activeLife);
  return saveArchive({...archive, parkedLives:parked, activeLife:next}, storage);
}

export function checkpoint(life, state, storage) {
  const archive = readArchive(storage);
  if (!life || life.died || !sameRevision(archive.activeLife, life)) return false;
  const revision = (life.revision || 0) + 1;
  const {decision, pause} = state;
  state = {...state, decision:decision ? {id:decision.id, cardId:decision.cardId} : null,
    pause:pause ? {age:pause.age} : null};
  archive.activeLife = {...life, checkpoint:state, revision};
  if (!saveArchive(archive, storage)) return false;
  Object.assign(life, {checkpoint:state, revision});
  return true;
}

export function recordDailyResult(archive, life) {
  if (!life.isDaily || !life.died || life.dailyAutoUsed || life.dailyPractice) return false;
  archive.dailyRecords ||= {};
  if (archive.dailyRecords[life.dailyDate]) return false;
  archive.dailyRecords[life.dailyDate] = {
    age:life.age, netAssets:life.stats.netAssets, happy:life.stats.happy,
    grain:life.grain?.code, completedAt:Date.now()
  };
  return true;
}

// The bar uses the middle of the tied interval. The label exposes both bounds.
export function benchmarkRank(samples, value, descending = false) {
  const finite = samples.filter(Number.isFinite);
  if (!finite.length || !Number.isFinite(value)) return null;
  const count = finite.filter(n => descending ? n > value : n < value).length;
  const ties = finite.filter(n => n === value).length;
  const pct = n => Math.round(n * 100 / finite.length);
  return {low:pct(count), high:pct(count + ties), midpoint:pct(count + ties / 2), ties, total:finite.length};
}

// Numeric indexes into this version's story cards only. Never include free text or identity.
export function sharedFragment(life, pack) {
  if (!life.died) return '';
  const codes = [];
  for (const choice of life.decisions) {
    const i = pack.decisions.findIndex(d => (d.storeId || d.id) === choice.id &&
      d.options.some(opt => opt.id === choice.optionId));
    if (i < 0) continue;
    const j = pack.decisions[i].options.findIndex(opt => opt.id === choice.optionId);
    codes.push((4 * i + j).toString(36));
    if (codes.length === 3) break;
  }
  return '#result=' + [life.age, Math.round(life.stats.netAssets), pack.version, ...codes].join(',');
}

export function sharedResult(hash, pack) {
  const match = /^#result=(\d{1,3}),(-?\d{1,12})(?:,(\d+)((?:,[0-9a-z]{1,2}){0,3}))?$/.exec(hash);
  if (!match || +match[1] > 110) return null;
  const choices = [];
  if (Number(match[3]) === pack.version) {
    for (const token of match[4].split(',').slice(1)) {
      const code = parseInt(token,36);
      const card = pack.decisions[Math.floor(code/4)];
      const option = card?.options[code%4];
      if (option) choices.push({id:card.storeId || card.id, optionId:option.id});
    }
  }
  return {age:+match[1], assets:+match[2], choices};
}

export function validateGameData(countries, pack) {
  if (countries?.length !== 172 || new Set(countries.map(c => c.id)).size !== 172 ||
      !countries.every(c => /^[A-Z]{3}$/.test(c.id) && Number.isFinite(c.births) && Number.isFinite(c.le)) ||
      pack?.version !== 1 || !pack.art?.scenes || !pack.art.labels ||
      pack.events?.length !== 48 || !pack.events.every(e => e.id && e.i18nKey) ||
      pack.decisions?.length !== 38 ||
      !pack.decisions.every(d => d.id && d.options?.length >= 2 && d.options.every(o => o.id)) ||
      !pack.decisions.some(d => d.id === 'age2')) throw Error('Incomplete simulator data');
}
