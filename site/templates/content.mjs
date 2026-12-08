import fs from 'node:fs';
import { esc, prefix, brand, clusters } from '../../scripts/site-utils.mjs';

const world = JSON.parse(fs.readFileSync('content/data/world-countries.json', 'utf8'));
const topCountries = [...world.countries].sort((a, b) => b.births - a.births).slice(0, 42);
const sources = JSON.parse(fs.readFileSync('content/data/sources.json', 'utf8'));

export const faq = c => `<section class="content-section"><h2>${esc(c.faqTitle)}</h2>${c.faq.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;

const countryName = (country, l) => {
  try {
    return new Intl.DisplayNames([l.hreflang], { type: 'region' }).of(country.iso2) || country.name_en;
  } catch {
    return country.name_en;
  }
};

const list = (c, l) => `<p class="muted">${esc(c.sourceYear)}</p><ul class="country-list">${topCountries.map(x => `<li><a href="${prefix(l)}/play/?country=${x.id}&autostart=1">${esc(countryName(x, l))}</a><span>${x.birthShare}% <small>LE ${x.le}</small></span></li>`).join('')}</ul><p><a href="https://population.un.org/wpp/">UN DESA · World Population Prospects 2024</a></p>`;

export function content({ type, row, c, lang, contentBreakAd = '', earlyBreakAd = '' }) {
  const p = prefix(lang);
  const play = p + '/play/';
  const isZh = (lang.prefix || '').startsWith('zh');
  const tw = lang.prefix === 'zh-tw';
  const tx = (en, zh, twStr) => (tw ? (twStr || zh) : isZh ? zh : en);
  const how = `<section class="content-section"><h2>${esc(c.how)}</h2><div class="feature-grid">${c.steps.map(([h, t]) => `<article class="paper-card"><h3>${esc(h)}</h3><p>${esc(t)}</p></article>`).join('')}</div></section>`;
  const alt = [...clusters].find(([path, cl]) => path.includes('/alternatives/') && cl[lang.hreflang] === path)?.[0];

  if (type === 'home') {
    const heroHtml = isZh
      ? `<h1 class="hero-title"><span class="accent">${tw ? '80 億' : '80 亿'}</span>分之 <span class="accent">1</span></h1>`
      : `<h1 class="hero-title"><span class="accent">1</span> in 8<br>Billion</h1>`;
    return `
      <div id="home-app">
        <section class="hero-split">
          <div class="hero-left">
            <p class="kicker">v2.0 · ${tx('Free life simulation · Real statistics from 172 countries & territories', '免费人生模拟 · 172 个国家与地区真实统计数据', '免費人生模擬 · 172 個國家與地區真實統計資料')}</p>
            ${heroHtml}
            <p class="hero-lead">${esc(row.h1)} — ${esc(c.intro)}</p>
            <div class="rt-row">
              <div><span class="rt-val" data-rt-born>0</span><span class="rt-lbl">${tx('Babies born since you opened this page', '打开本页后全球已出生婴儿', '打開本頁後全球已出生嬰兒')}</span></div>
              <div><span class="rt-val" data-rt-died>0</span><span class="rt-lbl">${tx('People who passed away in that time', '同一时间段内全球离世人数', '同一時間段內全球離世人數')}</span></div>
            </div>
            <div class="theme-row">
              <span class="theme-pill">${tx("Today's theme", '今日主题', '今日主題')}</span>
              <strong data-daily-theme>Family</strong>
              <a class="btn-link" href="${p}/codex/">${tx('172 countries →', '172 国图鉴 →', '172 國圖鑑 →')}</a>
            </div>
            <p class="live-ticker"><span class="pulse-dot" aria-hidden="true"></span><span data-live-birth>${tx('Sampling global birth weights...', '正在实时采样全球出生权重...', '正在即時取樣全球出生權重...')}</span></p>
            <div class="hero-actions">
              <button class="btn-crimson" type="button" data-be-born>${esc(c.start)}</button>
              <a class="btn-ghost" href="#memorial-hall">${esc(c.homeArchive.featuredBtn)}</a>
            </div>
            <div class="hero-presets">
              <span class="presets-lbl">${tx('Or jump directly to:', '或直接降生在：', '或直接降生在：')}</span>
              <a class="preset-chip" href="${play}?country=IND&autostart=1">${tx('India', '印度', '印度')} <small>17.6%</small></a>
              <a class="preset-chip" href="${play}?country=CHN&autostart=1">${tx('China', '中国', '中國')} <small>6.7%</small></a>
              <a class="preset-chip" href="${play}?country=NGA&autostart=1">${tx('Nigeria', '尼日利亚', '奈及利亞')} <small>5.7%</small></a>
              <a class="preset-chip" href="${play}?country=USA&autostart=1">${tx('United States', '美国', '美國')} <small>2.8%</small></a>
              <a class="preset-chip" href="${play}?country=JPN&autostart=1">${tx('Japan', '日本', '日本')} <small>0.6%</small></a>
            </div>
            <div class="paper-card hero-digest">
              <div class="digest-item"><b>172</b><span>${tx('UN countries & territories', '覆盖联合国国家与地区', '涵蓋聯合國國家與地區')}</span></div>
              <div class="digest-item"><b>53–86</b><span>${tx('Life expectancy range (yrs)', '各国预期寿命跨度（岁）', '各國預期壽命跨度（歲）')}</span></div>
              <div class="digest-item"><b>6</b><span>${tx('Free archival share cards', '款免费终章纪念分享卡', '款免費終章紀念分享卡')}</span></div>
            </div>
            <section class="paper-card hero-archive" data-archive-bar data-lbl-latest="${esc(c.homeArchive.latest)}">
              <div class="archive-head">
                <span class="archive-badge">${esc(c.homeArchive.archiveTitle)}</span>
                <a class="btn-link" href="${p}/passport/">${esc(c.homeArchive.archiveBtn)}</a>
              </div>
              <p class="archive-empty" data-archive-empty>${esc(c.homeArchive.archiveEmpty)}</p>
              <div class="archive-grid" data-archive-grid hidden>
                <div><b data-arch-lives>0</b><span>${esc(c.homeArchive.metrics[0])}</span></div>
                <div><b data-arch-avg>—</b><span>${esc(c.homeArchive.metrics[1])}</span></div>
                <div><b data-arch-max>—</b><span>${esc(c.homeArchive.metrics[2])}</span></div>
                <div><b data-arch-cnt>0/172</b><span>${esc(c.homeArchive.metrics[3])}</span></div>
              </div>
              <p class="archive-latest" data-archive-latest hidden></p>
            </section>
          </div>

          <div class="hero-right">
            <div class="paper-card map-wrap">
              <canvas id="home-world-map" class="map-canvas" aria-label="${esc(c.reference.preview)}"></canvas>
              <div id="map-tooltip" class="map-tooltip" hidden></div>
            </div>
            <div class="paper-card odds-card">
              <h2 id="home-odds-title">${tx('If you were a baby born right now', '如果你是此刻刚出生的婴儿', '如果你是此刻剛出生的嬰兒')}</h2>
              <p class="muted">${esc(c.sourceYear)} · 172 ${tx('countries & territories', '个国家与地区', '個國家與地區')}</p>
              <div id="home-odds-list" class="odds-list"></div>
              <button class="btn-ghost" type="button" data-open-all-countries>${tx('See statistics for all 172 countries', '查看全部 172 国出生统计', '查看全部 172 國出生統計')}</button>
            </div>
          </div>
        </section>

        <section class="prebirth-studio" aria-label="${tx('Customize your birth', '定制你的模拟人生参数', '自訂你的模擬人生參數')}">
          <div class="setup-head">
            <h2>${tx('Shape how your life begins', '设定这一生的开局方式', '設定這一生的開局方式')}</h2>
            <span class="muted">${tx('Saved locally · takes effect on your next new life', '设置自动保存在本地 · 开启新人生时立即按此配置生效', '設定自動儲存在本地 · 開啟新人生時立即依此配置生效')}</span>
          </div>

          <div class="setup-row-3">
            <div class="paper-card seg-box" data-opt-group="era">
              <h3>${tx('1 · The world you are born into', '1 · 出生的世界与年代', '1 · 出生的世界與年代')}</h3>
              <div class="seg-btns">
                <button type="button" data-val="past">${tx('The past', '过去时代', '過去時代')}</button>
                <button type="button" data-val="now" aria-pressed="true">${tx('Today', '当代 · 2026', '當代 · 2026')}</button>
                <button type="button" data-val="future">${tx('The future', '未来世界', '未來世界')}</button>
                <button type="button" data-val="any">${tx('Any world', '随机年代', '隨機年代')}</button>
              </div>
              <div id="past-year-row" style="margin-top:10px" hidden>
                <select id="past-year-select" class="opt-select" aria-label="Birth year">
                  <option value="1950">1950</option><option value="1965">1965</option><option value="1980" selected>1980</option><option value="1995">1995</option><option value="2005">2005</option><option value="2015">2015</option>
                </select>
              </div>
              <p class="seg-note" data-opt-desc="era">${tx('2026 baseline using the latest UN & World Bank tables.', '以当下 2026 年的联合国人口与经济基线作为起点。', '以當下 2026 年的聯合國人口與經濟基線作為起點。')}</p>
            </div>

            <div class="paper-card seg-box" data-opt-group="birthMode">
              <h3>${tx('2 · How your birthplace is drawn', '2 · 出生池权重方式', '2 · 出生池權重方式')}</h3>
              <div class="seg-list">
                <button type="button" data-val="baby" aria-pressed="true">
                  <strong>${tx('Babies born now', '此刻新生儿分布', '此刻新生兒分佈')}</strong>
                  <small>${tx('Weighted by annual births — higher odds in South Asia & Africa.', '按年度新生儿人数抽取，南亚与非洲出生概率更高。', '依年度新生兒人數抽取，南亞與非洲出生機率更高。')}</small>
                </button>
                <button type="button" data-val="all">
                  <strong>${tx('The 8 billion alive now', '全球 80 亿现存人口', '全球 80 億現存人口')}</strong>
                  <small>${tx('Weighted by total living population across all age groups.', '按全球总现存人口分布抽取，涵盖更广泛成熟人口结构。', '依全球總現存人口分佈抽取，涵蓋更廣泛成熟人口結構。')}</small>
                </button>
              </div>
            </div>

            <div class="paper-card seg-box" data-opt-group="length">
              <h3>${tx('3 · Length & rhythm of one life', '3 · 一生的节奏长度', '3 · 一生的節奏長度')}</h3>
              <div class="seg-list">
                <button type="button" data-val="quick">
                  <strong>${tx('Quick (~10 min)', '快速节奏（约 10 分钟）', '快速節奏（約 10 分鐘）')}</strong>
                  <small>${tx('Fast year progression, focused on major crossroads.', '年份推进更紧凑，聚焦重要人生抉择。', '年份推進更緊湊，聚焦重要人生抉擇。')}</small>
                </button>
                <button type="button" data-val="30min" aria-pressed="true">
                  <strong>${tx('Standard (~30 min)', '标准体验（约 30 分钟）', '標準體驗（約 30 分鐘）')}</strong>
                  <small>${tx('Recommended pace to read milestones and shape habits.', '推荐节奏，从容阅读每年的经历与习惯演变。', '推薦節奏，從容閱讀每年的經歷與習慣演變。')}</small>
                </button>
                <button type="button" data-val="1hr">
                  <strong>${tx('Slow (~1 hr)', '慢读沉浸（约 1 小时）', '慢讀沉浸（約 1 小時）')}</strong>
                  <small>${tx('Unhurried cadence with extra pauses for reflection.', '舒缓年表与更多停顿时刻，细品每一个四季。', '舒緩年表與更多停頓時刻，細品每一個四季。')}</small>
                </button>
              </div>
            </div>
          </div>

          <div class="paper-card setup-prefs">
            <div class="pref-selects">
              <label class="pref-field">
                <span>${tx('Country to compare against', '对比你所在的真实国家', '對比你所在的真實國家')}</span>
                <select id="home-country-select" class="opt-select" aria-label="Your actual country"></select>
              </label>
              <label class="pref-field">
                <span>${tx('Display currency', '货币单位', '貨幣單位')}</span>
                <select id="currency-select" class="opt-select" aria-label="Currency"></select>
              </label>
              <label class="pref-field">
                <span>${tx('Auto mode leaning', '自动推进倾向', '自動推進傾向')}</span>
                <select id="auto-leaning-select" class="opt-select" aria-label="Auto decision inclination">
                  <option value="balanced">${tx('Auto: Balanced', '自动：均衡发展', '自動：均衡發展')}</option>
                  <option value="cautious">${tx('Auto: Cautious', '自动：稳健健康', '自動：穩健健康')}</option>
                  <option value="bold">${tx('Auto: Bold', '自动：冒险探索', '自動：冒險探索')}</option>
                  <option value="family">${tx('Auto: Family', '自动：家庭温暖', '自動：家庭溫暖')}</option>
                </select>
              </label>
            </div>
            <div class="pref-toggles">
              <label class="toggle-pill"><input type="checkbox" id="opt-gentler" /><span>${tx('Gentler mode (filter harsh scenes)', '温和模式（过滤沉重与战乱事件）', '溫和模式（過濾沉重與戰亂事件）')}</span></label>
              <label class="toggle-pill"><input type="checkbox" id="opt-autodec" checked /><span>${tx('Pause briefly on Auto decisions', '自动模式下仍短暂停留显示关键抉择', '自動模式下仍短暫停留顯示關鍵抉擇')}</span></label>
              <label class="toggle-pill"><input type="checkbox" id="opt-classroom" /><span>${tx('Classroom mode (skip death slides)', '课堂教学模式（直达数据结果）', '課堂教學模式（直達資料結果）')}</span></label>
            </div>
            <div class="setup-actions">
              <span class="setup-summary" data-setup-summary></span>
              <button class="btn-crimson" type="button" data-be-born>${tx('Begin with these settings', '按此设置开启新人生', '按此設定開啟新人生')}</button>
            </div>
          </div>
        </section>

        ${earlyBreakAd}
        <section id="memorial-hall" class="content-section">
          <div class="section-head">
            <h2>${esc(c.homeArchive.featuredTitle)}</h2>
            <a class="btn-link" href="${p}/passport/">${esc(c.homeArchive.archiveBtn)}</a>
          </div>
          <div class="memorial-grid">
            <article class="paper-card memorial-card" data-mem-id="eth-sherif" data-mem-base="342">
              <canvas class="mem-room" data-mem-room data-variant="shop" data-wall="#f2e9d6" data-floor="#b5895a" data-accent="#8C1D35" data-pet="1"></canvas>
              <div class="mem-meta"><span>ETH · 2026–2104</span><span>${tx('Age 78 · Quintile 3', '享年 78 岁 · 中等收入', '享年 78 歲 · 中等收入')}</span></div>
              <h3 style="margin:0;font-family:var(--f-display)">Sherif Musa · ${tx('Addis Ababa', '亚的斯亚贝巴', '阿迪斯阿貝巴')}</h3>
              <p class="mem-quote">“${tx('Walked across the city every dawn to keep the family shop open.', '每天清晨走过整座城去开店，只为让一家人吃上热饭。', '每天清晨走過整座城去開店，只為讓一家人吃上熱飯。')}”</p>
              <a class="btn-link" href="${p}/play/?country=ETH&autostart=1">${tx('Live in Ethiopia →', '在埃塞俄比亚降生 →', '在衣索比亞降生 →')}</a>
              <div class="mem-foot">
                <button class="mem-keep-btn" type="button" data-mem-keep="eth-sherif" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 7a4 4 0 0 1 7 3.4C19 15.6 12 20 12 20z"/></svg><span>${tx('Remember', '记在心上', '記在心上')}</span> <b data-mem-cnt>342</b></button>
                <span class="mem-keep-note" data-mem-note>${tx('342 travelers remembered this', '342 位旅人曾记在心上', '342 位旅人曾記在心上')}</span>
                <button class="mem-flag-btn" type="button" data-mem-flag="eth-sherif">${tx('Report', '反馈', '回報')}</button>
              </div>
            </article>
            <article class="paper-card memorial-card" data-mem-id="chn-linmei" data-mem-base="518">
              <canvas class="mem-room" data-mem-room data-variant="study" data-wall="#dce5db" data-floor="#765338" data-accent="#1D6F63" data-night="1"></canvas>
              <div class="mem-meta"><span>CHN · 1980–2056</span><span>${tx('Age 76 · Rural → City', '享年 76 岁 · 乡村进城', '享年 76 歲 · 鄉村進城')}</span></div>
              <h3 style="margin:0;font-family:var(--f-display)">${tx('Lin Mei · Henan', '林梅 · 河南', '林梅 · 河南')}</h3>
              <p class="mem-quote">“${tx('Saved every winter coin so both children could reach university.', '攒下每个冬天的工钱，终于送两个孩子走进了大学校门。', '存下每個冬天的工錢，終於送兩個孩子走進了大學校門。')}”</p>
              <a class="btn-link" href="${p}/play/?country=CHN&autostart=1">${tx('Live in China →', '在中国降生 →', '在中國降生 →')}</a>
              <div class="mem-foot">
                <button class="mem-keep-btn" type="button" data-mem-keep="chn-linmei" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 7a4 4 0 0 1 7 3.4C19 15.6 12 20 12 20z"/></svg><span>${tx('Remember', '记在心上', '記在心上')}</span> <b data-mem-cnt>518</b></button>
                <span class="mem-keep-note" data-mem-note>${tx('518 travelers remembered this', '518 位旅人曾记在心上', '518 位旅人曾記在心上')}</span>
                <button class="mem-flag-btn" type="button" data-mem-flag="chn-linmei">${tx('Report', '反馈', '回報')}</button>
              </div>
            </article>
            <article class="paper-card memorial-card" data-mem-id="bra-sofia" data-mem-base="286">
              <canvas class="mem-room" data-mem-room data-variant="choir" data-wall="#dde5ee" data-floor="#c4beb2" data-accent="#C48A2B" data-pet="1"></canvas>
              <div class="mem-meta"><span>BRA · 2002–2081</span><span>${tx('Age 79 · Quintile 4', '享年 79 岁 · 中高收入', '享年 79 歲 · 中高收入')}</span></div>
              <h3 style="margin:0;font-family:var(--f-display)">Sofia Silva · ${tx('São Paulo', '圣保罗', '聖保羅')}</h3>
              <p class="mem-quote">“${tx('Kept singing in the neighborhood choir until eighty.', '一直唱到八十岁，街坊邻居都记得她窗台上的盆栽。', '一直唱到八十歲，街坊鄰居都記得她窗台上的盆栽。')}”</p>
              <a class="btn-link" href="${p}/play/?country=BRA&autostart=1">${tx('Live in Brazil →', '在巴西降生 →', '在巴西降生 →')}</a>
              <div class="mem-foot">
                <button class="mem-keep-btn" type="button" data-mem-keep="bra-sofia" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 7a4 4 0 0 1 7 3.4C19 15.6 12 20 12 20z"/></svg><span>${tx('Remember', '记在心上', '記在心上')}</span> <b data-mem-cnt>286</b></button>
                <span class="mem-keep-note" data-mem-note>${tx('286 travelers remembered this', '286 位旅人曾记在心上', '286 位旅人曾記在心上')}</span>
                <button class="mem-flag-btn" type="button" data-mem-flag="bra-sofia">${tx('Report', '反馈', '回報')}</button>
              </div>
            </article>
          </div>
        </section>

        <section class="content-section">
          <div class="section-head">
            <h2>${esc(c.how)}</h2>
            <a class="btn-link" href="${p}/about/">${tx('Methodology & 172 countries →', '数据说明与全部国家 →', '資料說明與全部國家 →')}</a>
          </div>
          <div class="bento-3">
            <article class="paper-card bento-card">
              <div class="bento-top"><span class="bento-badge">UN WPP 2024</span><small class="muted">01</small></div>
              <h3>${esc(c.steps[0][0])}</h3>
              <p>${esc(c.steps[0][1])}</p>
            </article>
            <article class="paper-card bento-card">
              <div class="bento-top"><span class="bento-badge">WHO · World Bank</span><small class="muted">02</small></div>
              <h3>${esc(c.steps[1][0])}</h3>
              <p>${esc(c.steps[1][1])}</p>
            </article>
            <article class="paper-card bento-card">
              <div class="bento-top"><span class="bento-badge is-sim">16 Grains</span><small class="muted">03</small></div>
              <h3>${esc(c.steps[2][0])}</h3>
              <p>${esc(c.steps[2][1])}</p>
            </article>
          </div>
        </section>

        <div id="all-countries-modal" class="modal-backdrop" hidden>
          <div class="modal-box modal-wide">
            <div class="modal-top"><span class="modal-badge">172 ${tx('Countries & Territories', '个国家与地区', '個國家與地區')}</span><button class="modal-skip-btn" type="button" data-close-modal>✕</button></div>
            <div class="table-wrap"><table><thead><tr><th>#</th><th>${tx('Country', '国家/地区', '國家/地區')}</th><th>${tx('Birth %', '出生占比', '出生佔比')}</th><th>${tx('Life exp.', '预期寿命', '預期壽命')}</th><th>GDP/PPP</th><th>U5</th></tr></thead><tbody></tbody></table></div>
          </div>
        </div>
        <aside class="life-float-dock" data-float-dock aria-label="${esc(c.start)}">
          <a class="dock-resume" href="${play}?resume=1" data-dock-resume hidden>
            <span class="dock-pulse" aria-hidden="true"></span>
            <span class="dock-meta"><b data-dock-title></b><small data-dock-sub></small></span>
          </a>
          <div class="dock-idle-copy" data-dock-idle>
            <strong>${tx('172-country birth lottery', '172 国真实概率抽样')}</strong>
            <small>${tx('Free · Instant start', '免费免注册 · 点即开局', '免費免註冊 · 點即開局')}</small>
          </div>
          <button class="btn-crimson dock-born" type="button" data-be-born>${esc(c.start)}</button>
        </aside>
      </div>

      ${contentBreakAd}
      <section class="content-section">
        <h2>${esc(c.faqTitle)}</h2>
        ${c.faq.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
        <details class="faq"><summary>${tx('How birth shifts across eras (1950 – 2060)', '不同年代出生对比（1950 – 2060）', '不同年代出生對比（1950 – 2060）')}</summary>
          <div class="era-strip" style="margin-top:12px">
            <div class="era-tile"><b>1950</b><span>${tx('Post-war (~46 yrs)', '战后年代 (~46岁)', '戰後年代 (~46歲)')}</span><small>${tx('Higher childhood risk and rural agriculture.', '婴幼儿风险较高，农业人口为主。', '嬰幼兒風險較高，農業人口為主。')}</small></div>
            <div class="era-tile"><b>1980</b><span>${tx('Industrial (~61 yrs)', '转型年代 (~61岁)', '轉型年代 (~61歲)')}</span><small>${tx('Rapid urbanization and primary schools.', '城镇化提速，基础教育普及。', '城鎮化提速，基礎教育普及。')}</small></div>
            <div class="era-tile"><b>2026</b><span>${tx('Today (~73 yrs)', '此刻当代 (~73岁)', '此刻當代 (~73歲)')}</span><small>${tx('Wide inequality remains across quintiles.', '国家与贫富阶层差距仍显著。', '國家與貧富階層差距仍顯著。')}</small></div>
            <div class="era-tile"><b>2060</b><span>${tx('Future (~78+ yrs)', '未来推演 (~78+岁)', '未來推演 (~78+歲)')}</span><small>${tx('Longevity, heatwaves & AI work shifts.', '高龄化、气候热浪与工作变革。', '高齡化、氣候熱浪與工作變革。')}</small></div>
          </div>
        </details>
        <details class="faq"><summary>${esc(c.births)} — ${tx('Top 42 countries & territories table', '全球前 42 国出生概率明细表', '全球前 42 國出生機率明細表')}</summary>
          <p class="muted" style="margin:10px 0 8px">${esc(c.dataIntro)}</p>
          ${list(c, lang)}
        </details>
      </section>
      <p class="muted">${esc(c.independent)}${alt ? ` <a href="${alt}">${esc(tx(c.compare.label + ' (1in8b.life / 1in8.life) →', '本站与 1in8b.life / 1in8.life 及同类游戏对比 →', '本站與 1in8b.life / 1in8.life 及同類遊戲對比 →'))}</a>` : ''}</p>
    `;
  }

  if (type === 'play') {
    return `
      <div class="content-section" style="margin-top:6px">
        <h1 style="font-family:var(--f-display);margin:0">${esc(c.nav.play)} · ${esc(brand(lang))}</h1>
      </div>
      <section id="game" class="screen-shell" data-clarity-mask="true" aria-live="polite">
        <div class="sim-ready paper-card">
          <h2>${esc(c.poem)}</h2>
          <p>${esc(c.free)}</p>
          <a class="btn-crimson" href="${play}?autostart=1">${esc(c.start)}</a>
        </div>
      </section>
    `;
  }

  if (type === 'about') {
    const records = Array.isArray(sources) ? sources : (sources.sources || []).filter(x => x.id === 'un-wpp-2024');
    return `
      <article class="content-section">
        <h1>${esc(c.nav.about)}</h1>
        <p>${esc(c.aboutIntro)}</p>
        <div><a class="btn-crimson" href="${play}?autostart=1">${esc(c.start)}</a></div>
        ${how}
        ${earlyBreakAd}
        <h2>${esc(c.sources)}</h2>
        <p>${esc(c.dataIntro)}</p>
        <p>${esc(c.dataMethod)}</p>
        <div class="table-wrap"><table><thead><tr><th>${esc(c.dataset)}</th><th>${esc(c.dataset)}</th></tr></thead><tbody>${records.map(x => `<tr><th><a href="${esc(x.url || x.urls?.[0] || 'https://population.un.org/wpp/')}">${esc(x.name || x.org || x.publisher || x.id)}</a></th><td>${esc((x.dataset || x.title || x.id) + ' · 2023')}</td></tr>`).join('')}</tbody></table></div>
        ${list(c, lang)}
        <p>${esc(c.fiction)}</p>
        ${contentBreakAd}
        ${faq(c)}
        <p>${esc(c.independent)}${alt ? ` <a href="${alt}">${esc(c.compare.label)} →</a>` : ''}</p>
        <h2>${esc(c.contact)}</h2>
        <a href="mailto:support@1in8billion.live">support@1in8billion.live</a>
      </article>
    `;
  }

  if (['codex', 'passport'].includes(type)) {
    return `
      <article class="content-section">
        <header class="col-hero">
          <p class="kicker">${esc(type === 'codex' ? tx('ATLAS & COLLECTION', '世界出生分布与收集图鉴', '世界出生分佈與收集圖鑑') : tx('LIFE PASSPORT · ARCHIVE', '本地个人档案与像素村落', '本地個人檔案與像素村落'))}</p>
          <div class="col-hero-row">
            <div>
              <h1>${esc(c.collectionTitles[type])}</h1>
              <p class="muted col-lead">${esc(c[type + 'Intro'])}</p>
            </div>
            <div class="col-hero-acts">
              <a class="btn-crimson" href="${play}?autostart=1">${esc(c.start)}</a>
              <a class="btn-ghost" href="${p}/${type === 'codex' ? 'passport' : 'codex'}/">${esc(type === 'codex' ? c.nav.passport : c.nav.codex)} →</a>
            </div>
          </div>
        </header>
        ${earlyBreakAd}
        <div id="collection"><p class="muted">${esc(c.empty)}</p></div>
        ${type === 'passport' ? `
          <details class="paper-card" id="passport-transfer">
            <summary style="cursor:pointer;font-weight:700">${esc(c.ux.backup)} · ${esc(c.import)} / ${esc(c.export)}</summary>
            <div style="margin-top:12px" data-clarity-mask="true">
              <p class="muted">${esc(c.ux.backupHint)}</p>
              <textarea id="passport-code" class="opt-select" rows="3" spellcheck="false" autocomplete="off" maxlength="204800" aria-label="${esc(c.import)}"></textarea>
              <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
                <button class="btn-ghost" type="button" data-export>${esc(c.export)}</button>
                <button class="btn-ghost" type="button" data-import>${esc(c.import)}</button>
                <button class="btn-ghost" type="button" data-reset>${esc(c.reset)}</button>
              </div>
              <p id="import-status" role="status" class="seed-status"></p>
            </div>
          </details>
        ` : ''}
      </article>
    `;
  }

  if (['privacy', 'terms'].includes(type)) {
    return `
      <article class="content-section">
        <h1>${esc(c.nav[type])}</h1>
        ${c[type + 'Text'].map(t => `<p>${esc(t)}</p>`).join('')}
        ${type === 'privacy' ? `<p><a href="https://policies.google.com/technologies/partner-sites">Google</a> · <a href="https://privacy.microsoft.com/privacystatement">Microsoft</a></p><button id="advertisingPrivacyChoice" class="btn-ghost">${esc(c.nav.privacy)}</button><script type="module" src="/advertising-privacy.js"></script>` : ''}
        <div><a class="btn-crimson" href="${play}?autostart=1">${esc(c.start)}</a></div>
      </article>
    `;
  }

  if (type === 'alternatives') {
    const a = c.comparison;
    const altPaceByLocale = {
      en: 'Quick / Standard / Slow; 1×–64×; Auto inclinations',
      'zh-cn': '快速/标准/慢读；1×–64×倍速；四种自动倾向',
      'zh-tw': '快速/標準/慢讀；1×–64×倍速；四種自動傾向',
      ja: '高速 / 標準 / じっくり；1×–64×倍速；4種の自動方針',
      es: 'Rápido / Estándar / Lento; 1×–64×; Auto con 4 estilos',
      'pt-br': 'Rápido / Padrão / Lento; 1×–64×; 4 estilos no Auto',
      fr: 'Rapide / Standard / Lent ; 1×–64× ; 4 styles Auto',
      de: 'Schnell / Standard / Langsam; 1×–64×; 4 Auto-Stile',
      ru: 'Быстрый / Обычный / Медленный; 1×–64×; 4 стиля Авто'
    };
    const altGuideByLocale = {
      en: {
        heading: 'Looking for 1in8b.life, 1in8.life, or 1in8b.app?',
        body: 'Many players searching for “1 in 8 Billion”, 1in8b.life, 1in8b.app, or the shorter spelling 1in8.life are looking for a browser-based birth lottery simulator. 1in8billion.live is an independent, 100% free edition: sample across 172 UN countries and territories, adjust pacing from 1× to 64×, build a pixel Village of Past Lives, save 6 free archival share cards, and transfer progress offline with no sign-up or paywall.'
      },
      'zh-cn': {
        heading: '在找 1in8b.life、1in8.life 或《80亿分之一》网页版？',
        body: '不少玩家在搜索 1in8b.life、1in8b.app 或简写 1in8.life 时，其实是在寻找《80亿分之一》随机投胎人生模拟器。1in8billion.live 是完全免费、独立开发的网页作品，无需注册即可基于联合国 172 个国家与地区真实统计体验 0 岁到终老，支持 1×–64× 倍速与自动倾向、前世像素村庄、6 款免费纪念分享卡，以及离线导出人生护照代码。'
      },
      ja: {
        heading: '1in8b.life・1in8.life・1in8b.app をお探しの方へ',
        body: '「80億分の1」や 1in8b.life、1in8b.app、短縮表記の 1in8.life などでブラウザ版出生ガチャを探している方も多いかもしれません。1in8billion.live は登録・課金なしで遊べる独立した無料エディションで、国連統計に基づく172の国・地域の出生確率、1×〜64×倍速進行、前世の村、6種の無料シェアカード、コードによるローカル保存に対応しています。'
      },
      es: {
        heading: '¿Buscas 1in8b.life, 1in8.life o 1in8b.app?',
        body: 'Quienes buscan 1in8b.life, 1in8b.app o la variante corta 1in8.life suelen buscar un simulador gratuito de lotería de nacimiento en el navegador. 1in8billion.live es una edición independiente y 100% gratuita con 172 países de la ONU, velocidad de 1× a 64×, aldea de vidas pasadas, 6 tarjetas gratis para compartir y exportación local sin cuenta.'
      },
      'pt-br': {
        heading: 'Procurando 1in8b.life, 1in8.life ou 1in8b.app?',
        body: 'Muitos jogadores que pesquisam 1in8b.life, 1in8b.app ou a grafia curta 1in8.life buscam um simulador de loteria de nascimento no navegador. O 1in8billion.live é uma edição independente e totalmente gratuita com 172 países da ONU, ritmo de 1× a 64×, vila de vidas passadas, 6 cartões grátis e backup local sem cadastro.'
      },
      fr: {
        heading: 'Vous cherchez 1in8b.life, 1in8.life ou 1in8b.app ?',
        body: 'Les joueurs qui recherchent 1in8b.life, 1in8b.app ou l’abréviation 1in8.life cherchent souvent un simulateur de loterie de naissance dans le navigateur. 1in8billion.live est une édition indépendante 100 % gratuite couvrant 172 pays de l’ONU, avec vitesse 1×–64×, village des vies passées, 6 cartes gratuites et sauvegarde locale sans compte.'
      },
      de: {
        heading: 'Auf der Suche nach 1in8b.life, 1in8.life oder 1in8b.app?',
        body: 'Wer nach 1in8b.life, 1in8b.app oder der Kurzform 1in8.life sucht, sucht meist eine kostenlose Browser-Geburtslotterie. 1in8billion.live ist eine eigenständige, komplett kostenlose Ausgabe mit 172 UN-Ländern, 1×–64×-Tempo, Dorf früherer Leben, 6 Gratis-Erinnerungskarten und lokalem Code-Backup ohne Konto.'
      },
      ru: {
        heading: 'Ищете 1in8b.life, 1in8.life или 1in8b.app?',
        body: 'По запросам 1in8b.life, 1in8b.app или сокращённому 1in8.life пользователи часто ищут браузерный симулятор случайного рождения. 1in8billion.live — независимая полностью бесплатная версия: 172 страны по данным ООН, скорость 1×–64×, деревня прошлых жизней, 6 бесплатных карточек и локальный код переноса без регистрации.'
      }
    };
    const locKey = lang.prefix || 'en';
    const guide = altGuideByLocale[locKey] || altGuideByLocale.en;
    const rows = [
      [a.lifePace, a.appPace, altPaceByLocale[locKey] || altPaceByLocale.en],
      [a.lifeBirth, a.appBirth, a.ourBirth],
      ['UN WPP 2024 · UN IGME · World Bank · WHO · ILO', 'UN WPP 2024 · World Bank · ILO', 'UN WPP 2024 · WHO · World Bank · UNESCO'],
      [a.lifePrice, a.appPrice, a.ourPrice],
      ['19', '15', '11 UI languages'],
      [a.theirAge, a.theirAge, a.ourAge],
      [a.lifeRelation, a.appRelation, a.relation]
    ];
    return `
      <article class="content-section">
        <h1>${esc(row.h1)}</h1>
        <p>${esc(c.independent)} ${esc(c.intro)}</p>
        <div><a class="btn-crimson" href="${play}?autostart=1">${esc(c.start)}</a></div>
        <h2>${esc(c.compare.label)}</h2>
        <div class="table-wrap"><table class="comparison-table"><thead><tr><th scope="col">${esc(c.compare.featureCol)}</th><th scope="col"><a href="https://1in8b.life/">1in8b.life</a></th><th scope="col"><a href="https://1in8b.app/en/">1in8b.app</a></th><th scope="col">${esc(brand(lang))}</th></tr></thead><tbody>${rows.map((r, i) => `<tr><th scope="row">${esc(a.labels[i])}</th>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="muted" style="margin-top:8px">${esc(a.snapshot)}</p>
        ${earlyBreakAd}
        <section id="search-guide" class="paper-card" style="margin:18px 0;padding:18px">
          <h2 style="margin-top:0">${esc(guide.heading)}</h2>
          <p>${esc(guide.body)}</p>
          <p style="margin-bottom:0"><a href="${p}/">${esc(brand(lang))}</a> · <a href="${p}/codex/">${esc(c.nav.codex)}</a> · <a href="${p}/passport/">${esc(c.nav.passport)}</a> · <a href="${p}/about/">${esc(c.nav.about)}</a></p>
        </section>
        ${contentBreakAd}
        ${faq(c)}
        <section><h2>${esc(c.auditUI.whereQuestion)}</h2><p>${esc(c.auditUI.whereAnswer)}</p></section>
      </article>
    `;
  }

  throw Error('Unknown page type ' + type);
}
