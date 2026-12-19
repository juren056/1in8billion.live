// Optional per-surface overrides, after a manual unit has been provisioned in AdSense.
// The existing standalone unit remains the default. This does not create new placements.
export function placementUnit(surface, placement, env = process.env) {
  const key = ('ADSENSE_UNIT_' + surface + '_' + placement).replaceAll('-', '_').toUpperCase();
  const value = env[key] ?? '9459958473';
  if (!/^\d{10}$/.test(value)) throw Error('Invalid placement unit for ' + key);
  return value;
}
