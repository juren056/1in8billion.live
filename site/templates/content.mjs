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

export function content({ type, row, c, lang }) {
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
              <a class="btn-ghost" href="#memorial-hall">${tx('Explore Memorial Hall', '参观前世纪念馆', '參觀前世紀念館')}</a>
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

        <section class="paper-card archive-bar" data-archive-bar hidden></section>

        <section class="prebirth-studio" aria-label="${tx('Customize your birth', '定制你的模拟人生参数', '自訂你的模擬人生參數')}">
          <div class="setup-head">
            <h2>${tx('Shape how your life begins', '设定这一生的开局方式', '設定這一生的開局方式')}</h2>
            <span class="muted">${tx('Saved locally · changes apply immediately when you click Be born', '设置自动保存在本地 · 点击“立即出生”后立即生效', '設定自動儲存在本地 · 點擊「立即出生」後立即生效')}</span>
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
          </div>
        </section>

        <section id="memorial-hall" class="content-section">
          <div class="section-head">
            <h2>${tx('Lives kept in the memorial', '前世纪念馆 · 真实模拟样本', '前世紀念館 · 真實模擬樣本')}</h2>
            <a class="btn-link" href="${p}/passport/">${tx('Visit your Village of Past Lives →', '进入我的前世村庄 →', '進入我的前世村莊 →')}</a>
          </div>
          <div class="memorial-grid">
            <article class="paper-card memorial-card">
              <canvas class="mem-room" data-mem-room data-wall="#f0e6d2" data-floor="#b5895a" data-accent="#8C1D35" data-pet="1"></canvas>
              <div class="mem-meta"><span>ETH · 2026–2104</span><span>${tx('Age 78 · Quintile 3', '享年 78 岁 · 中等收入', '享年 78 歲 · 中等收入')}</span></div>
              <h3 style="margin:0;font-family:var(--f-display)">Sherif Musa · ${tx('Addis Ababa', '亚的斯亚贝巴', '阿迪斯阿貝巴')}</h3>
              <p class="mem-quote">“${tx('Walked across the city every dawn to keep the family shop open.', '每天清晨走过整座城去开店，只为让一家人吃上热饭。', '每天清晨走過整座城去開店，只為讓一家人吃上熱飯。')}”</p>
              <a class="btn-link" href="${p}/play/?country=ETH&autostart=1">${tx('Live in Ethiopia →', '在埃塞俄比亚降生 →', '在衣索比亞降生 →')}</a>
            </article>
            <article class="paper-card memorial-card">
              <canvas class="mem-room" data-mem-room data-wall="#dde6dc" data-floor="#785538" data-accent="#1D6F63" data-night="1"></canvas>
              <div class="mem-meta"><span>CHN · 1980–2056</span><span>${tx('Age 76 · Rural → City', '享年 76 岁 · 乡村进城', '享年 76 歲 · 鄉村進城')}</span></div>
              <h3 style="margin:0;font-family:var(--f-display)">${tx('Lin Mei · Henan', '林梅 · 河南', '林梅 · 河南')}</h3>
              <p class="mem-quote">“${tx('Saved every winter coin so both children could reach university.', '攒下每个冬天的工钱，终于送两个孩子走进了大学校门。', '存下每個冬天的工錢，終於送兩個孩子走進了大學校門。')}”</p>
              <a class="btn-link" href="${p}/play/?country=CHN&autostart=1">${tx('Live in China →', '在中国降生 →', '在中國降生 →')}</a>
            </article>
            <article class="paper-card memorial-card">
              <canvas class="mem-room" data-mem-room data-wall="#dce3eb" data-floor="#c4bfb4" data-accent="#C48A2B" data-pet="1"></canvas>
              <div class="mem-meta"><span>BRA · 2002–2081</span><span>${tx('Age 79 · Quintile 4', '享年 79 岁 · 中高收入', '享年 79 歲 · 中高收入')}</span></div>
              <h3 style="margin:0;font-family:var(--f-display)">Sofia Silva · ${tx('São Paulo', '圣保罗', '聖保羅')}</h3>
              <p class="mem-quote">“${tx('Kept singing in the neighborhood choir until eighty.', '一直唱到八十岁，街坊邻居都记得她窗台上的盆栽。', '一直唱到八十歲，街坊鄰居都記得她窗台上的盆栽。')}”</p>
              <a class="btn-link" href="${p}/play/?country=BRA&autostart=1">${tx('Live in Brazil →', '在巴西降生 →', '在巴西降生 →')}</a>
            </article>
          </div>
        </section>

        <section class="content-section">
          <div class="section-head">
            <h2>${tx('What comes from real data', '真实统计底座与模拟边界', '真實統計底座與模擬邊界')}</h2>
            <a class="btn-link" href="${p}/about/">${tx('Read methodology →', '查看完整数据说明 →', '查看完整資料說明 →')}</a>
          </div>
          <div class="data-bento">
            <article class="paper-card bento-card"><div class="bento-top"><span class="bento-badge">Sourced</span><small class="muted">UN WPP 2024</small></div><h3>${tx('172 Birth Weights', '172 国真实出生权重', '172 國真實出生權重')}</h3><p>${tx('Your birth odds mirror annual newborn counts or total living population across 172 countries and territories.', '按联合国 172 个国家与地区真实年新生儿数或总人口分布进行概率抽取。', '依聯合國 172 個國家與地區真實年新生兒數或總人口分佈進行機率抽取。')}</p></article>
            <article class="paper-card bento-card"><div class="bento-top"><span class="bento-badge">Sourced</span><small class="muted">UN IGME & Gompertz</small></div><h3>${tx('Age-Specific Survival', '分年龄生命表与存活率')}</h3><p>${tx('Infant mortality, under-5 risk, and gender-adjusted Gompertz hazards govern every simulated year.', '婴儿死亡率、五岁前风险与分性别 Gompertz 衰老曲线共同决定每一年存活率。', '嬰兒死亡率、五歲前風險與分性別 Gompertz 衰老曲線共同決定每一年存活率。')}</p></article>
            <article class="paper-card bento-card"><div class="bento-top"><span class="bento-badge">Sourced</span><small class="muted">WHO Mortality</small></div><h3>${tx('Regional Causes of Death', '地区化死因分布')}</h3><p>${tx('Road safety, cardiovascular risk, infectious burden, and conflict rates shift cause-of-death weights.', '结合各国道路死亡率、传染病负担、吸烟率与老龄结构计算死因分布。', '結合各國道路死亡率、傳染病負擔、吸菸率與老齡結構計算死因分佈。')}</p></article>
            <article class="paper-card bento-card"><div class="bento-top"><span class="bento-badge">Sourced</span><small class="muted">World Bank & UNESCO</small></div><h3>${tx('Income & Schooling', '购买力平价与教育年限')}</h3><p>${tx('Family quintile, expected schooling years, urbanization, and internet access shape early life.', '家庭五分位收入、预期受教育年限、城镇化率与互联网普及率决定童年起点。', '家庭五分位收入、預期受教育年限、城鎮化率與網際網路普及率決定童年起點。')}</p></article>
            <article class="paper-card bento-card"><div class="bento-top"><span class="bento-badge is-sim">Simulated</span><small class="muted">MBTI & Focus</small></div><h3>${tx('Agency, Finance & Craft', '自由度、理财与天赋成长')}</h3><p>${tx('Choose annual priorities, invest savings across 6 strategies, level hobbies, and answer turning points.', '自由安排每年重心、配置 6 种复利投资、打磨兴趣等级并应对重大转折。', '自由安排每年重心、配置 6 種複利投資、打磨興趣等級並應對重大轉折。')}</p></article>
            <article class="paper-card bento-card"><div class="bento-top"><span class="bento-badge is-sim">Simulated</span><small class="muted">16 Grains</small></div><h3>${tx('Same-Second Peers & Village', '同秒同行者与像素村庄')}</h3><p>${tx('Four peers born the exact same second grow beside you; every completed life moves into your village.', '4 位同一秒出生的全球同伴与你同步成长，每段走完的人生都会住进像素村庄。', '4 位同一秒出生的全球同伴與你同步成長，每段走完的人生都會住進像素村莊。')}</p></article>
          </div>
        </section>

        <section class="content-section">
          <h2>${tx('How a birth changes across eras', '不同年代出生，意味着什么？', '不同年代出生，意味著什麼？')}</h2>
          <div class="era-strip">
            <div class="era-tile"><b>1950</b><span>${tx('Post-war world', '战后年代', '戰後年代')}</span><small>${tx('Global life expectancy ~46 yrs; high childhood risk and rural work.', '全球平均预期寿命约 46 岁，婴幼儿风险高、农业人口占主流。', '全球平均預期壽命約 46 歲，嬰幼兒風險高、農業人口佔主流。')}</small></div>
            <div class="era-tile"><b>1980</b><span>${tx('Industrial shift', '转型年代', '轉型年代')}</span><small>${tx('Life expectancy ~61 yrs; rapid urbanization and expanding primary schools.', '预期寿命升至约 61 岁，城市化提速、基础教育逐步普及。', '預期壽命升至約 61 歲，城市化提速、基礎教育逐步普及。')}</small></div>
            <div class="era-tile"><b>2026</b><span>${tx('Today', '此刻当代', '此刻當代')}</span><small>${tx('Global life expectancy ~73 yrs; wide gaps remain between income quintiles.', '全球预期寿命约 73 岁，但国家与贫富五分位之间依然存在巨大鸿沟。', '全球預期壽命約 73 歲，但國家與貧富五分位之間依然存在巨大鴻溝。')}</small></div>
            <div class="era-tile"><b>2060</b><span>${tx('Future projection', '未来推演', '未來推演')}</span><small>${tx('Projected ~78+ yrs; climate heatwaves, longevity and shifting work.', '预期寿命迈向 78+ 岁，老龄化、气候热浪与新型职业成为常态。', '預期壽命邁向 78+ 歲，老齡化、氣候熱浪與新型職業成為常態。')}</small></div>
          </div>
        </section>

        <div id="all-countries-modal" class="modal-backdrop" hidden>
          <div class="modal-box modal-wide">
            <div class="modal-top"><span>172 ${tx('Countries & Territories', '个国家与地区', '個國家與地區')}</span><button class="btn-ghost" type="button" data-close-modal>✕</button></div>
            <div class="table-wrap"><table><thead><tr><th>#</th><th>${tx('Country', '国家/地区', '國家/地區')}</th><th>${tx('Birth %', '出生占比', '出生佔比')}</th><th>${tx('Life exp.', '预期寿命', '預期壽命')}</th><th>GDP/PPP</th><th>U5</th></tr></thead><tbody></tbody></table></div>
          </div>
        </div>
      </div>

      ${how}
      <section class="content-section">
        <h2>${esc(c.births)}</h2>
        <p>${esc(c.dataIntro)}</p>
        ${list(c, lang)}
      </section>
      ${faq(c)}
      <p class="muted">${esc(c.independent)} ${alt ? `<a href="${alt}">${esc(c.compare.label)}</a>` : ''}</p>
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
      <section class="content-section">
        ${how}
        <h2>${esc(c.saving)}</h2><p>${esc(c.saveText)}</p>
        <h2>${esc(c.sharing)}</h2><p>${esc(c.shareText)}</p>
        <h2>${esc(c.sources)}</h2><p>${esc(c.dataMethod)}</p>
        <p>${esc(c.dataIntro)}</p>
        ${list(c, lang)}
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
        <h2>${esc(c.sources)}</h2>
        <p>${esc(c.dataIntro)}</p>
        <p>${esc(c.dataMethod)}</p>
        <div class="table-wrap"><table><thead><tr><th>${esc(c.dataset)}</th><th>${esc(c.dataset)}</th></tr></thead><tbody>${records.map(x => `<tr><th><a href="${esc(x.url || x.urls?.[0] || 'https://population.un.org/wpp/')}">${esc(x.name || x.org || x.publisher || x.id)}</a></th><td>${esc((x.dataset || x.title || x.id) + ' · 2023')}</td></tr>`).join('')}</tbody></table></div>
        ${list(c, lang)}
        <p>${esc(c.fiction)}</p>
        ${faq(c)}
        <p>${esc(c.independent)}</p>
        <h2>${esc(c.contact)}</h2>
        <a href="mailto:support@1in8billion.live">support@1in8billion.live</a>
      </article>
    `;
  }

  if (['codex', 'passport'].includes(type)) {
    return `
      <article class="content-section">
        <h1>${esc(c.collectionTitles[type])}</h1>
        <p class="muted">${esc(c[type + 'Intro'])}</p>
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
    const rows = [
      [a.lifePace, a.appPace, tx('Quick / Standard / Slow; 1×–64×; Auto inclinations', '快速/标准/慢读；1×–64×倍速；四种自动倾向', '快速/標準/慢讀；1×–64×倍速；四種自動傾向')],
      [a.lifeBirth, a.appBirth, tx('172 countries & territories; UN births or population', '172 个国家与地区；可选新生儿或全球人口权重', '172 個國家與地區；可選新生兒或全球人口權重')],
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
        ${faq(c)}
        <section><h2>${esc(c.auditUI.whereQuestion)}</h2><p>${esc(c.auditUI.whereAnswer)}</p></section>
      </article>
    `;
  }

  throw Error('Unknown page type ' + type);
}
