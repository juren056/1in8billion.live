import { SIXTEEN_GRAINS, BADGES } from './sim-data.js';
import { countryDisplayName, readArchive, saveArchive, drawWorldMap } from './sim-shared.js';
import { locText } from './sim-events.js';
import { setArtPack, drawPortrait, drawVillage } from './sim-art.js';

export async function mountCollection(config) {
  const host = document.querySelector('#collection');
  if (!host) return;
  const page = document.documentElement.dataset.page;
  const locale = config.locale || 'en';
  const isZh = locale === 'zh-cn' || locale === 'zh-tw';
  const tw = locale === 'zh-tw';
  const tx = (en, zh, twStr) => (tw ? (twStr || zh) : isZh ? zh : en);
  const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  const [res, spPack] = await Promise.all([
    fetch(config.assets.countries),
    config.assets.storyPack ? fetch(config.assets.storyPack).then(r => r.json()).catch(() => null) : Promise.resolve(null)
  ]);
  const { countries } = await res.json();
  if (spPack) setArtPack(spPack);
  const archive = readArchive();
  const lives = archive.lives || [];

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
      host.innerHTML = `
        <div class="codex-stats paper-card">
          <div><b>${livedCountryIds.size} / 172</b><span>${tx('Countries lived', '已解锁国家', '已解鎖國家')}</span></div>
          <div><b>${unlockedGrains.size} / 16</b><span>${tx('Life grains', '生命纹理', '生命紋理')}</span></div>
          <div><b>${unlockedBadges.size} / ${BADGES.length}</b><span>${tx('Badges', '成就徽章', '成就徽章')}</span></div>
        </div>

        <section class="paper-card">
          <h3>${tx('The 16 Life Grains', '十六种生命纹理', '十六種生命紋理')}</h3>
          <div class="grain-grid">
            ${SIXTEEN_GRAINS.map(g => {
              const hit = unlockedGrains.has(g.code);
              return `<div class="grain-tile${hit ? ' unlocked' : ''}">
                <i style="background:${hit ? g.color : 'var(--c-line)'}"></i>
                <b>${hit ? esc(locText(g, locale)) : '???'}</b>
                <small>${g.code}</small>
              </div>`;
            }).join('')}
          </div>
        </section>

        <section class="paper-card">
          <h3>${tx('Trophy Badges', '生涯徽章', '生涯徽章')}</h3>
          <div class="badge-grid">
            ${BADGES.map(b => {
              const hit = unlockedBadges.has(b.id);
              return `<div class="badge-tile${hit ? ' unlocked' : ''}"><span>${hit ? '★' : '☆'}</span><b>${esc(locText(b, locale))}</b></div>`;
            }).join('')}
          </div>
        </section>

        <section class="paper-card">
          <div class="card-h">
            <h3>${tx('172 Countries & Birth Odds', '172 国出生概率与统计图鉴', '172 國出生機率與統計圖鑑')}</h3>
            <div class="codex-filters">
              <input type="search" id="codex-search" value="${esc(filterText)}" placeholder="${tx('Search country...', '搜索国家...', '搜尋國家...')}" />
              <select id="codex-region">
                <option value="all">${tx('All regions', '全部地区', '全部地區')}</option>
                <option value="eap">${tx('East Asia & Pacific', '东亚及太平洋', '東亞及太平洋')}</option>
                <option value="sa">${tx('South Asia', '南亚', '南亞')}</option>
                <option value="ssa">${tx('Sub-Saharan Africa', '撒哈拉以南非洲', '撒哈拉以南非洲')}</option>
                <option value="mena">${tx('Middle East & N. Africa', '中东及北非', '中東及北非')}</option>
                <option value="eca">${tx('Europe & Central Asia', '欧洲及中亚', '歐洲及中亞')}</option>
                <option value="lac">${tx('Latin America', '拉丁美洲', '拉丁美洲')}</option>
                <option value="hi">${tx('High-income West', '欧美高收入', '歐美高收入')}</option>
              </select>
            </div>
          </div>
          <canvas id="codex-map" class="roll-map"></canvas>
          <div class="table-wrap">
            <table class="atlas-table">
              <thead><tr><th></th><th>${tx('Country', '国家/地区', '國家/地區')}</th><th>${tx('Birth share', '出生占比', '出生佔比')}</th><th>${tx('Life exp.', '预期寿命', '預期壽命')}</th><th>GDP/PPP</th><th></th></tr></thead>
              <tbody>
                ${list.map(c => `<tr class="${livedCountryIds.has(c.id) ? 'is-lived' : ''}">
                  <td>${livedCountryIds.has(c.id) ? '✓' : '·'}</td>
                  <td><b>${esc(countryDisplayName(c, locale))}</b></td>
                  <td>${c.birthShare}%</td>
                  <td>${c.le}</td>
                  <td>$${Math.round(c.ppp || 0).toLocaleString()}</td>
                  <td><a class="btn-link" href="${config.prefix}/play/?country=${c.id}&autostart=1">${tx('Live here →', '投胎至此 →', '投胎至此 →')}</a></td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </section>
      `;

      drawWorldMap(host.querySelector('#codex-map'), countries, { mode: 'baby', highlightId: [...livedCountryIds][0] || null });
      host.querySelector('#codex-region').value = filterRegion;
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

  host.innerHTML = `
    <div class="codex-stats paper-card">
      <div><b>${lives.length}</b><span>${tx('Lives lived', '已活人生', '已活人生')}</span></div>
      <div><b>${avgAge}</b><span>${tx('Average age', '平均寿命', '平均壽命')}</span></div>
      <div><b>${longest} / ${shortest}</b><span>${tx('Longest / shortest', '最长 / 最短', '最長 / 最短')}</span></div>
      <div><b>${uniqCountries} / 172</b><span>${tx('Countries', '已达国家', '已達國家')}</span></div>
    </div>

    <section class="paper-card">
      <div class="card-h">
        <h3>${tx('Village of Past Lives', '前世村落', '前世村落')}</h3>
        <div class="room-btns">
          <button class="chip" data-act="v-gather">${tx('Gather', '聚到广场', '聚到廣場')}</button>
          <button class="chip" data-act="v-lantern">${tx('Lanterns', '点亮灯火', '點亮燈火')}</button>
          <button class="chip" data-act="v-photo">${tx('Save village photo', '保存村庄合影', '儲存村莊合影')}</button>
        </div>
      </div>
      <canvas id="passport-village" class="village-canvas"></canvas>
    </section>

    <section class="paper-card">
      <h3>${tx('Past Lives Shelf', '前世人生陈列架', '前世人生陳列架')}</h3>
      ${lives.length === 0
        ? `<p class="muted">${tx('No completed lives yet.', '还没有走完的人生，快去出生一局吧。', '還沒有走完的人生，快去出生一局吧。')}</p><a class="btn-crimson" href="${config.prefix}/play/?autostart=1">${tx('Be born', '立即出生', '立即出生')}</a>`
        : `<div class="shelf-cards">
            ${[...lives].reverse().map((l, idx) => `
              <article class="shelf-card" style="border-left:5px solid ${l.grain?.color || '#8C1D35'}">
                <canvas class="portrait-sm" data-shelf-p="${idx}"></canvas>
                <div>
                  <small>${esc(l.serialId || '')}</small>
                  <h4>${esc(l.name)} · ${l.age}</h4>
                  <p>${esc(locale.startsWith('zh') ? l.countryNameZh : l.countryNameEn)} (${l.birthYear}–${l.deathYear})</p>
                  <p class="muted">${esc(locText(l.grain, locale))} · ${esc(locText(l.cause?.labels, locale))}</p>
                  <a class="btn-link" href="${config.prefix}/play/?seed=${encodeURIComponent(l.seedCode)}">${tx('Replay same seed →', '重演相同起点 →', '重演相同起點 →')}</a>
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
    if (act === 'v-gather') { vState.gather = !vState.gather; drawVillage(host.querySelector('#passport-village'), lives, vState); }
    else if (act === 'v-lantern') { vState.lantern = !vState.lantern; drawVillage(host.querySelector('#passport-village'), lives, vState); }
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
    if (statusEl) statusEl.textContent = tx('Exported backup code!', '已导出备份代码！', '已匯出備份代碼！');
  });
  document.querySelector('[data-import]')?.addEventListener('click', () => {
    try {
      const raw = decodeURIComponent(escape(atob((codeEl?.value || '').trim())));
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.lives)) throw new Error('Invalid');
      saveArchive(parsed);
      if (statusEl) statusEl.textContent = tx('Imported! Reloading...', '导入成功，正在刷新...', '匯入成功，正在重新整理...');
      setTimeout(() => location.reload(), 400);
    } catch {
      if (statusEl) statusEl.textContent = tx('Invalid backup code.', '备份代码格式无效。', '備份代碼格式無效。');
    }
  });
  document.querySelector('[data-reset]')?.addEventListener('click', () => {
    saveArchive({ v: 1, lives: [], settings: {} });
    location.reload();
  });
}
