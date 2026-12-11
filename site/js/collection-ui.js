import {tSim,textSim,loadSimLocalePack} from './sim-i18n.js';
import { SIXTEEN_GRAINS, BADGES } from './sim-data.js';
import { countryDisplayName, readArchive, saveArchive, drawWorldMap } from './sim-shared.js';
import { locText } from './sim-events.js';
import { setArtPack, drawPortrait, drawVillage } from './sim-art.js';
import { enhanceSelects } from './cselect.js';

export async function mountCollection(config) {
  const host = document.querySelector('#collection');
  if (!host) return;
  const page = document.documentElement.dataset.page;
  await loadSimLocalePack(config);
  const locale = config.locale || 'en';
  const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  const [res, spPack] = await Promise.all([
    fetch(config.assets.countries),
    config.assets.storyPack ? fetch(config.assets.storyPack).then(r => r.json()).catch(() => null) : Promise.resolve(null)
  ]);
  const { countries } = await res.json();
  if (spPack) setArtPack(spPack);
  const archive = readArchive();
  const lives = archive.lives || [];

  const GRAIN_PATHS = {
    '0000': '<path d="M21 15h6l-1 13h-4z"/><path d="M24 11c2 2 2 4 0 4s-2-2 0-4zM18 29h12"/>',
    '0001': '<path d="M24 31V18M24 22c-5 0-7-5-3-7 3-2 3 3 3 7zM24 20c5 0 7-5 3-7-3-2-3 3-3 7zM19 31h10"/>',
    '0010': '<rect x="16" y="16" width="16" height="14" rx="2"/><path d="M24 16v14M16 23h16"/>',
    '0011': '<circle cx="20" cy="24" r="5.5"/><circle cx="28" cy="24" r="5.5"/>',
    '0100': '<path d="M29 18a7 7 0 1 0 0 12 6 6 0 1 1 0-12z"/><circle cx="30" cy="20" r="1.2" fill="currentColor"/>',
    '0101': '<rect x="15" y="18" width="18" height="12" rx="1.5"/><path d="m15 19 9 6 9-6"/>',
    '0110': '<path d="M16 29c4-8 10-12 16-13-1 6-5 11-13 13z"/><path d="M15 31c4-3 8-5 12-7"/>',
    '0111': '<path d="M14 27c3-7 17-7 20 0M14 29h20M18 27v4M30 27v4"/>',
    '1000': '<path d="M17 17v13h13M21 26l8-8 2 2-8 8z"/>',
    '1001': '<path d="m14 30 7-10 4 5 5-8 5 13z"/>',
    '1010': '<path d="m14 23 10-8 10 8M18 22v9h12v-9"/>',
    '1011': '<path d="M16 24c0 5 16 5 16 0M17 27c4 3 10 3 14 0"/><circle cx="24" cy="17" r="2.5"/>',
    '1100': '<path d="M21 31h6l-1.2-13h-3.6zM22 15h4l-2-3zM15 15l4 1M29 16l4-1"/>',
    '1101': '<path d="M24 15v11M24 16l7 8h-7zM16 28c2 2 14 2 16 0"/>',
    '1110': '<path d="m24 14 2.4 7.6L34 24l-7.6 2.4L24 34l-2.4-7.6L14 24l7.6-2.4z"/>',
    '1111': '<path d="M15 30c3-7 9-11 17-12M27 15l5 3-3 5"/>'
  };

  const renderGrainSvg = (g, hit) => {
    const col = hit ? g.color : '#8E887E';
    const bg = hit ? `${g.color}18` : 'rgba(130,124,114,0.08)';
    const bits = [...(g.code || '0000')];
    const pts = [[24, 5], [43, 24], [24, 43], [5, 24]];
    const nodes = pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${bits[i] === '1' ? 2.6 : 1.4}" fill="${bits[i] === '1' ? col : 'none'}" stroke="${col}" stroke-width="1.2"/>`).join('');
    return `<svg class="grain-sigil" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill="${bg}" stroke="${col}" stroke-width="1.4" stroke-dasharray="${hit ? 'none' : '3 2.5'}"/>
      <circle cx="24" cy="24" r="14.5" fill="none" stroke="${col}" stroke-opacity="0.3" stroke-width="1"/>
      ${nodes}
      <g fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${GRAIN_PATHS[g.code] || ''}</g>
    </svg>`;
  };

  const BADGE_META = {
    border_crosser: {col:'#1D6F63',icon:'<circle cx="24" cy="24" r="9"/><path d="M13 24h22M24 14v20"/>',h:['Build a life abroad','迁居另一个国家','遷居另一個國家']},
    three_generations: {col:'#2E5A88',icon:'<path d="M14 16h20M17 24h14M20 32h8M24 16v16"/>',h:['Continue to generation 3','延续至第三代','延續至第三代']},
    first_life: { col: '#8C1D35', icon: '<path d="M16 32c3-5 13-5 16 0M24 14v5M17 18l3 3M31 18l-3 3"/><circle cx="24" cy="26" r="4.5"/>', h: ['Complete your 1st life', '走完第 1 段人生', '走完第 1 段人生'] },
    centenarian: { col: '#1D6F63', icon: '<path d="M17 15h14M17 33h14M19 15c0 6 5 6 5 9s-5 3-5 9M29 15c0 6-5 6-5 9s5 3 5 9"/>', h: ['Live to age 95+', '活到 95 岁及以上', '活到 95 歲及以上'] },
    five_continents: { col: '#2E5A88', icon: '<circle cx="24" cy="24" r="9"/><ellipse cx="24" cy="24" rx="4" ry="9"/><path d="M15 24h18"/>', h: ['Born in 5 world regions', '出生足迹跨越 5 大区', '出生足跡跨越 5 大區'] },
    scholar: { col: '#4B558A', icon: '<path d="m14 21 10-5 10 5-10 5z"/><path d="M18 24v5c0 2 12 2 12 0v-5M32 22v6"/>', h: ['Earn a university degree', '完成大学或更高学位', '完成大學或更高學位'] },
    entrepreneur: { col: '#C48A2B', icon: '<path d="M15 20h18l-1 4h-16zM17 24v9h14v-9M22 33v-5h4v5"/>', h: ['Start your own workshop', '创办自己的小店或事业', '創辦自己的小店或事業'] },
    grandparent: { col: '#3E8E63', icon: '<circle cx="24" cy="17" r="3"/><circle cx="18" cy="27" r="2.5"/><circle cx="30" cy="27" r="2.5"/><path d="M24 20v3M18 24.5 24 23l6 1.5"/>', h: ['See 3 generations', '迎来孙辈、三代同堂', '迎來孫輩、三代同堂'] },
    hobby_master: { col: '#7A4E8A', icon: '<path d="m24 14 7 7-7 13-7-13zM17 21h14"/>', h: ['Reach hobby Lv.7+', '一项热爱练至 Lv.7', '一項熱愛練至 Lv.7'] },
    thoughtful: { col: '#A6633C', icon: '<path d="M16 16h16v15H16zM20 20h8M20 24h8M20 28h5"/>', h: ['Write personal thoughts', '在旅途中写下内心独白', '在旅途中寫下內心獨白'] }
  };

  const renderBadgeSvg = (id, hit) => {
    const m = BADGE_META[id] || { col: '#8C1D35', icon: '<circle cx="24" cy="24" r="6"/>', h: ['', '', ''] };
    const col = hit ? m.col : '#8E887E';
    const bg = hit ? `${m.col}1A` : 'rgba(130,124,114,0.08)';
    return `<svg class="badge-medal" viewBox="0 0 48 52" aria-hidden="true">
      <path d="M17 34v12l7-4 7 4V34" fill="${hit ? col : 'none'}" fill-opacity="0.22" stroke="${col}" stroke-width="1.4" stroke-linejoin="round"/>
      <polygon points="24,4 39,12.5 39,29.5 24,38 9,29.5 9,12.5" fill="${bg}" stroke="${col}" stroke-width="1.6" stroke-dasharray="${hit ? 'none' : '3 2'}"/>
      <g fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" transform="translate(0,-3)">${m.icon}</g>
    </svg>`;
  };

  if (page === 'codex') {
    const livedCountryIds = new Set(lives.map(l => l.countryId));
    const unlockedGrains = new Set(lives.map(l => l.grain?.code).filter(Boolean));
    const unlockedBadges = new Set(lives.flatMap(l => l.badges || []));
    let filterText = '';
    let filterRegion = 'all';

    const renderCodex = () => {
      const list = countries.filter(c => {
        if (filterRegion !== 'all' && c.region !== filterRegion) return false;
        if (filterText && !countryDisplayName(c, locale).toLowerCase().includes(filterText) && !c.id.toLowerCase().includes(filterText)) return false;
        return true;
      });
      const pctC = ((livedCountryIds.size / 172) * 100).toFixed(1);
      const pctG = Math.round((unlockedGrains.size / 16) * 100);
      const pctB = Math.round((unlockedBadges.size / BADGES.length) * 100);
      const kpiIco = name => `<svg class="kpi-ico" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
      host.innerHTML = `
        <div class="codex-stats">
          <div class="kpi-tile">
            <div class="kpi-top"><span class="kpi-lbl">${kpiIco('globe')}${tSim('ui.c0379',null)}</span><small>${pctC}%</small></div>
            <b>${livedCountryIds.size} <small class="muted">/ 172</small></b>
            <div class="kpi-bar"><i style="width:${Math.max(2, pctC)}%"></i></div>
          </div>
          <div class="kpi-tile teal">
            <div class="kpi-top"><span class="kpi-lbl">${kpiIco('ending')}${tSim('ui.c0380',null)}</span><small>${pctG}%</small></div>
            <b>${unlockedGrains.size} <small class="muted">/ 16</small></b>
            <div class="kpi-bar"><i style="width:${Math.max(2, pctG)}%"></i></div>
          </div>
          <div class="kpi-tile amber">
            <div class="kpi-top"><span class="kpi-lbl">${kpiIco('achieve')}${tSim('ui.c0381',null)}</span><small>${pctB}%</small></div>
            <b>${unlockedBadges.size} <small class="muted">/ ${BADGES.length}</small></b>
            <div class="kpi-bar"><i style="width:${Math.max(2, pctB)}%"></i></div>
          </div>
        </div>

        <section class="paper-card">
          <div class="card-h"><h3>${tSim('ui.c0382',null)}</h3><small class="muted">${tSim('ui.c0383',null)}</small></div>
          <div class="grain-grid">
            ${SIXTEEN_GRAINS.map(g => {
              const hit = unlockedGrains.has(g.code);
              return `<div class="grain-tile${hit ? ' unlocked' : ''}" style="${hit ? `border-color:${g.color}55;border-top:3px solid ${g.color}` : ''}">
                ${renderGrainSvg(g, hit)}
                <b>${hit ? esc(locText(g, locale)) : '???'}</b>
                <span class="grain-code">${g.code}</span>
              </div>`;
            }).join('')}
          </div>
        </section>

        <section class="paper-card">
          <div class="card-h"><h3>${tSim('ui.c0384',null)}</h3><small class="muted">${unlockedBadges.size} / ${BADGES.length}</small></div>
          <div class="badge-grid">
            ${BADGES.map(b => {
              const hit = unlockedBadges.has(b.id);
              const meta = BADGE_META[b.id];
              const hTxt = meta ? tSim('data.badgeHints.'+b.id,null,meta.h[0]) : '';
              return `<div class="badge-tile${hit ? ' unlocked' : ''}" style="${hit && meta ? `border-color:${meta.col}55` : ''}">
                ${renderBadgeSvg(b.id, hit)}
                <b>${esc(locText(b, locale))}</b>
                <span class="${hit ? 'badge-pill' : 'badge-hint'}">${hit ? tSim('ui.c0385',null) : esc(hTxt)}</span>
              </div>`;
            }).join('')}
          </div>
        </section>

        <section class="paper-card">
          <div class="card-h">
            <h3>${tSim('ui.c0386',null)}</h3>
            <div class="codex-filters">
              <input type="search" id="codex-search" value="${esc(filterText)}" placeholder="${tSim('ui.c0387',null)}" />
              <select id="codex-region">
                <option value="all">${tSim('ui.c0388',null)}</option>
                <option value="eap">${tSim('ui.c0389',null)}</option>
                <option value="sa">${tSim('ui.c0390',null)}</option>
                <option value="ssa">${tSim('ui.c0391',null)}</option>
                <option value="mena">${tSim('ui.c0392',null)}</option>
                <option value="eca">${tSim('ui.c0393',null)}</option>
                <option value="lac">${tSim('ui.c0394',null)}</option>
                <option value="hi">${tSim('ui.c0395',null)}</option>
              </select>
            </div>
          </div>
          <canvas id="codex-map" class="roll-map"></canvas>
          <div class="table-wrap">
            <table class="atlas-table">
              <thead><tr><th></th><th>${tSim('ui.c0396',null)}</th><th>${tSim('ui.c0397',null)}</th><th>${tSim('ui.c0398',null)}</th><th>GDP/PPP</th><th></th></tr></thead>
              <tbody>
                ${list.map(c => `<tr class="${livedCountryIds.has(c.id) ? 'is-lived' : ''}">
                  <td>${livedCountryIds.has(c.id) ? '✓' : '·'}</td>
                  <td><b>${esc(countryDisplayName(c, locale))}</b></td>
                  <td>${c.birthShare}%</td>
                  <td>${c.le}</td>
                  <td>$${Math.round(c.ppp || 0).toLocaleString()}</td>
                  <td><a class="btn-link" href="${config.prefix}/play/?country=${c.id}&autostart=1">${tSim('ui.c0399',null)}</a></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </section>
      `;

      drawWorldMap(host.querySelector('#codex-map'), countries, { mode: 'baby', highlightId: [...livedCountryIds][0] || null });
      host.querySelector('#codex-region').value = filterRegion;
      enhanceSelects(host);
      host.querySelector('#codex-search')?.addEventListener('input', e => { filterText = e.target.value.trim().toLowerCase(); renderCodex(); });
      host.querySelector('#codex-region')?.addEventListener('change', e => { filterRegion = e.target.value; renderCodex(); });
    };

    renderCodex();
    return;
  }

  // Passport / Archive + Village page
  const vState = { gather: false, lantern: false };
  const ages = lives.map(l => l.age || 0);
  const avgAge = ages.length ? (ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(1) : '—';
  const longest = ages.length ? Math.max(...ages) : '—';
  const shortest = ages.length ? Math.min(...ages) : '—';
  const uniqCountries = new Set(lives.map(l => l.countryId)).size;

  const pctCountries = Math.round((uniqCountries / 172) * 100);
  const envLabel = l => l.badges?.includes('entrepreneur') || l.job?.id === 'merchant'
    ? tSim('ui.c0400',null)
    : (l.urban && (l.quintile || 3) >= 4)
      ? tSim('ui.c0401',null)
      : !l.urban ? tSim('ui.c0402',null) : tSim('ui.c0403',null);

  const kpiIco = name => `<svg class="kpi-ico" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const petSvg = '<svg class="sc-ico" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="5" cy="5.5" r="1.3"/><circle cx="11" cy="5.5" r="1.3"/><circle cx="3.2" cy="8.2" r="1.1"/><circle cx="12.8" cy="8.2" r="1.1"/><path d="M8 7.5c-2 0-3.3 1.7-3.3 3.3 0 1.2 1 2 2 1.8.8-.1 1.8-.1 2.6 0 1 .2 2-.6 2-1.8C11.3 9.2 10 7.5 8 7.5z"/></svg>';

  host.innerHTML = `
    <div class="codex-stats">
      <div class="kpi-tile">
        <div class="kpi-top"><span class="kpi-lbl">${kpiIco('codex')}${tSim('ui.c0404',null)}</span><small>${tSim('ui.c0405',null)}</small></div>
        <b>${lives.length}</b>
        <div class="kpi-bar"><i style="width:${lives.length ? Math.min(100, lives.length * 16) : 4}%"></i></div>
      </div>
      <div class="kpi-tile teal">
        <div class="kpi-top"><span class="kpi-lbl">${kpiIco('life')}${tSim('ui.c0406',null)}</span><small>${tSim('ui.c0407',null)}</small></div>
        <b>${avgAge}</b>
        <div class="kpi-bar"><i style="width:${ages.length ? Math.min(100, Number(avgAge)) : 4}%"></i></div>
      </div>
      <div class="kpi-tile amber">
        <div class="kpi-top"><span class="kpi-lbl">${kpiIco('choice')}${tSim('ui.c0408',null)}</span></div>
        <b>${longest} <small class="muted">/ ${shortest}</small></b>
        <div class="kpi-bar"><i style="width:${ages.length ? Math.min(100, Number(longest)) : 4}%"></i></div>
      </div>
      <div class="kpi-tile">
        <div class="kpi-top"><span class="kpi-lbl">${kpiIco('globe')}${tSim('ui.c0409',null)}</span><small>${pctCountries}%</small></div>
        <b>${uniqCountries} <small class="muted">/ 172</small></b>
        <div class="kpi-bar"><i style="width:${Math.max(3, pctCountries)}%"></i></div>
      </div>
    </div>

    <section class="paper-card">
      <div class="card-h">
        <div><h3>${tSim('ui.c0410',null)}</h3><small class="muted">${tSim('ui.c0411',null)}</small></div>
        <div class="room-btns">
          <button class="chip${vState.gather ? ' active' : ''}" data-act="v-gather" aria-pressed="${vState.gather}">${tSim('ui.c0412',null)}</button>
          <button class="chip${vState.lantern ? ' active' : ''}" data-act="v-lantern" aria-pressed="${vState.lantern}">${tSim('ui.c0413',null)}</button>
          <button class="chip" data-act="v-photo">${tSim('ui.c0414',null)}</button>
        </div>
      </div>
      <canvas id="passport-village" class="village-canvas"></canvas>
      ${lives.length ? `<div class="village-legend">${lives.slice(0, 6).map(l => `<span class="v-chip"><i style="background:${l.grain?.color || '#8C1D35'}"></i><b>${esc(l.name)}</b> · ${esc(countryDisplayName(countries.find(c=>c.id===l.countryId),locale) || l.countryNameEn)} · ${envLabel(l)}${l.pet ? ` ${petSvg}` : ''}</span>`).join('')}</div>` : ''}
    </section>

    <section class="paper-card">
      <h3>${tSim('ui.c0415',null)}</h3>
      ${lives.length === 0
        ? `<p class="muted">${tSim('ui.c0416',null)}</p><a class="btn-crimson" href="${config.prefix}/play/?autostart=1">${tSim('ui.c0417',null)}</a>`
        : `<div class="shelf-cards">
            ${[...lives].reverse().map((l, idx) => `
              <article class="shelf-card" style="border-left:5px solid ${l.grain?.color || '#8C1D35'}">
                <canvas class="portrait-sm" data-shelf-p="${idx}"></canvas>
                <div>
                  <small>${esc(l.serialId || '')}</small>
                  <h4>${esc(l.name)} · ${l.age}</h4>
                  <p>${esc(countryDisplayName(countries.find(c=>c.id===l.countryId),locale) || l.countryNameEn)} (${l.birthYear}–${l.deathYear})</p>
                  <p class="muted">${esc(locText(l.grain, locale))} · ${esc(locText(l.cause?.labels, locale))}${(l.badges || []).length ? `<span class="shelf-icons">${(l.badges || []).slice(0, 3).map(bid => renderBadgeSvg(bid, true)).join('')}</span>` : ''}</p>
                  <a class="btn-link" href="${config.prefix}/play/?seed=${encodeURIComponent(l.seedCode)}">${tSim('ui.c0418',null)}</a>
                </div>
              </article>
            `).join('')}
          </div>`
      }
    </section>
  `;

  drawVillage(host.querySelector('#passport-village'), lives, vState);
  [...lives].reverse().forEach((l, idx) => {
    const cv = host.querySelector(`[data-shelf-p="${idx}"]`);
    if (cv) drawPortrait(cv, l, 'pixel');
  });

  host.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'v-gather' || act === 'v-lantern') {
      if (act === 'v-gather') vState.gather = !vState.gather;
      else vState.lantern = !vState.lantern;
      window.Snd?.play(act === 'v-lantern' ? 'star' : 'chime');
      const btn = e.target.closest('button');
      const on = act === 'v-gather' ? vState.gather : vState.lantern;
      btn?.classList.toggle('active', on);
      btn?.setAttribute('aria-pressed', String(on));
      drawVillage(host.querySelector('#passport-village'), lives, vState);
    }
    else if (act === 'v-photo') {
      const a = document.createElement('a');
      a.download = 'village-of-past-lives.png';
      a.href = host.querySelector('#passport-village').toDataURL('image/png');
      a.click();
    }
  });

  // Wire Backup Export/Import/Reset controls in SSR markup
  const codeEl = document.querySelector('#passport-code');
  const statusEl = document.querySelector('#import-status');
  document.querySelector('[data-export]')?.addEventListener('click', async () => {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(readArchive()))));
    if (codeEl) codeEl.value = code;
    try { await navigator.clipboard.writeText(code); } catch {}
    if (statusEl) statusEl.textContent = tSim('ui.c0419',null);
  });
  document.querySelector('[data-import]')?.addEventListener('click', () => {
    try {
      const raw = decodeURIComponent(escape(atob((codeEl?.value || '').trim())));
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.lives)) throw new Error('Invalid');
      const dialog=document.createElement('dialog');dialog.className='paper-card backup-dialog';
      dialog.innerHTML=`<h3>${tSim('ui.c0420',null)}</h3><p>${tSim('ui.c0421',null)}</p><div class="mode"><button data-backup-mode="merge">${tSim('ui.c0422',null)}</button><button data-backup-mode="replace">${tSim('ui.c0423',null)}</button><button data-backup-cancel>${tSim('ui.c0424',null)}</button></div>`;
      document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
      dialog.querySelector('[data-backup-cancel]').onclick=()=>dialog.close();
      dialog.querySelectorAll('[data-backup-mode]').forEach(button=>button.onclick=()=>{try{
        const current=readArchive(),next=mergeSimulatorArchives(current,parsed,button.dataset.backupMode==='replace');
        if(!saveArchive(next))throw Error('Storage unavailable');dialog.close();location.reload();
      }catch{if(statusEl)statusEl.textContent=tSim('ui.c0425',null);}});
      return;
    } catch {
      if (statusEl) statusEl.textContent = tSim('ui.c0426',null);
    }
  });
  document.querySelector('[data-reset]')?.addEventListener('click', () => {
    saveArchive({ v: 1, lives: [], settings: {} });
    location.reload();
  });
}

// Retain the existing raw-base64 backup wire format and first official daily result.
export function mergeSimulatorArchives(current,incoming,replace=false){
  if(!incoming||!Array.isArray(incoming.lives))throw Error('Invalid archive');
  const next=structuredClone(replace?incoming:current);
  if(!replace){const ids=new Set(next.lives.map(l=>l.id));for(const life of incoming.lives)if(!ids.has(life.id)){next.lives.push(structuredClone(life));ids.add(life.id);}next.activeLife ||= structuredClone(incoming.activeLife);}
  next.dailyRecords={};
  for(const records of [incoming.dailyRecords,current.dailyRecords])for(const [day,record] of Object.entries(records||{})){
    if(!/^\d{8}$/.test(day)||!record||![record.age,record.netAssets,record.happy,record.completedAt].every(Number.isFinite))throw Error('Invalid daily record');
    next.dailyRecords[day]=structuredClone(record);
  }
  return next;
}
