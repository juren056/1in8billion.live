// 结局图鉴（独立页）。调试参数：?c=BGD|NGA|JPN  &tab=endings|people|threads  &open=<结局id>  &from=ending
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const Q=new URLSearchParams(location.search);
const RC={'常见':'r1','少见':'r2','稀有':'r3','传说':'r4'};
const ART={
 bell:`<svg viewBox="0 0 320 200" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B2340"/><stop offset="1" stop-color="#3A2A3F"/></linearGradient><radialGradient id="gl" cx=".5" cy=".42" r=".5"><stop offset="0" stop-color="#F4B942" stop-opacity=".55"/><stop offset="1" stop-color="#F4B942" stop-opacity="0"/></radialGradient></defs>
  <rect width="320" height="200" fill="url(#sk)"/><circle cx="160" cy="84" r="90" fill="url(#gl)"/>
  <rect x="104" y="96" width="112" height="44" fill="#0A1020" opacity=".9"/><path d="M96 98 L160 66 L224 98Z" fill="#0A1020"/><rect x="150" y="70" width="20" height="14" fill="#0A1020"/>
  <path d="M152 52 q8-14 16 0 v10 q2 4 5 6 h-26 q3-2 5-6z" fill="#F4B942"/><circle cx="160" cy="70" r="2.6" fill="#F4B942"/>
  <g fill="none" stroke="#F4B942" stroke-width="1.4" opacity=".7"><path d="M134 54 q-6 4 0 10"/><path d="M186 54 q6 4 0 10"/><path d="M126 50 q-10 8 0 18" opacity=".5"/><path d="M194 50 q10 8 0 18" opacity=".5"/></g>
  <rect x="0" y="140" width="320" height="60" fill="#0E6B5C" opacity=".55"/>
  <g fill="none" stroke="#3CC8B0" stroke-width="1.2" opacity=".8"><path d="M0 152 q20-6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0"/><path d="M0 170 q20-6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" opacity=".6"/><path d="M0 188 q20-6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" opacity=".35"/></g>
  <path d="M60 160 l26 0 l-6 6 h-14z" fill="#04060D"/><line x1="72" y1="160" x2="66" y2="140" stroke="#04060D" stroke-width="1.5"/>
  <rect x="150" y="146" width="20" height="2" fill="#F4B942" opacity=".5"/><rect x="146" y="158" width="28" height="2" fill="#F4B942" opacity=".3"/></svg>`,
 lamp:`<svg viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#1C1030"/><circle cx="160" cy="90" r="80" fill="#F0C24B" opacity=".18"/><rect x="150" y="60" width="20" height="50" rx="4" fill="#F0C24B"/><rect x="140" y="110" width="40" height="8" fill="#3FA34D"/><rect x="0" y="150" width="320" height="50" fill="#0A1020"/></svg>`,
 train:`<svg viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#1D2A44"/><rect x="40" y="96" width="240" height="40" rx="6" fill="#F3EEE6" opacity=".9"/><g fill="#1D2A44"><rect x="56" y="104" width="30" height="16"/><rect x="96" y="104" width="30" height="16"/><rect x="136" y="104" width="30" height="16"/><rect x="176" y="104" width="30" height="16"/></g><rect x="0" y="146" width="320" height="4" fill="#C8442F"/></svg>`};
const C=CODEX;let cc=Q.get('c')||'BGD',tab=Q.get('tab')||'endings';
function endingsOf(k){const c=C.countries[k];if(c.endings.length>=12)return c.endings;
  const tiers=['常见','常见','常见','少见','少见','少见','少见','少见','稀有','稀有','传说'];
  const hints=['和一个家人有关……','和你离开的那一年有关……','和一次没说出口的话有关……','和一封信有关……','和一场病有关……','和你的孩子有关……','和城市有关……','和一位老师有关……','和钱有关，又不只是钱……','需要一位朋友和你同局……','连续三生，都回到这里。'];
  return c.endings.concat(Array.from({length:c.fill},(_,i)=>({id:k+i,r:tiers[i],hint:hints[i]})))}
function renderHead(){
  $('#wGot').textContent=C.world.got;$('#wAll').textContent=C.world.all;
  const lit={0:'BGD',61:'NGA',118:'JPN'};
  $('#dots').innerHTML=Array.from({length:C.world.all},(_,i)=>`<i class="${lit[i]?'on'+(lit[i]===cc?' cur':''):''}"></i>`).join('');
  $('#regions').innerHTML=C.regions.map(r=>`<li><span>${r[0]}</span><b>${r[1]}</b><small>/ ${r[2]}</small></li>`).join('');
  $('#countries').innerHTML=Object.entries(C.countries).map(([k,c])=>{const e=endingsOf(k),g=e.filter(x=>x.got).length;
    return `<button class="cty${k===cc?' on':''}" data-c="${k}" aria-pressed="${k===cc}"><b>${c.n}</b><small>${g} / ${e.length}</small></button>`}).join('')+
    `<span class="cty lock"><b>其余 169 国</b><small>未读</small></span>`;
  $$('.cty[data-c]').forEach(b=>b.onclick=()=>{cc=b.dataset.c;render()});}
function renderEndings(){const c=C.countries[cc],E=endingsOf(cc),g=E.filter(x=>x.got).length;
  $('#tnE').textContent=g+'/'+E.length;
  const got=E.find(x=>x.got);
  $('#pEndings').innerHTML=`<div class="cx-sub"><div><p class="kicker">${c.n} · ${c.city}</p><h2>${c.n}这本书 · 读到 ${g} / ${E.length} 个结局</h2></div><p class="cx-life">${c.life}</p></div>
  <div class="tiers">${['常见','少见','稀有','传说'].map(r=>{const all=E.filter(x=>x.r===r).length,h=E.filter(x=>x.r===r&&x.got).length;return `<span class="tier ${RC[r]}"><i></i>${r} ${h}/${all}</span>`}).join('')}</div>
  <div class="grid">
   <button class="ecard got ${RC[got.r]}" data-e="${got.id}"><div class="art">${ART[got.art]}</div><div class="e-tx"><span class="rar">${got.r}结局 · No.01</span><b>「${got.t}」</b><small>${got.q}</small><span class="how">怎样解锁的 →</span></div></button>
   ${E.filter(x=>!x.got).map((x,i)=>`<button class="ecard sil ${RC[x.r]}" data-e="${x.id}" aria-label="未解锁的${x.r}结局，查看提示"><div class="sil-art"><span class="sil-q">？</span></div><div class="e-tx"><span class="rar">${x.r} · No.${String(i+2).padStart(2,'0')}</span><b class="hid" aria-hidden="true"><i style="width:${(x.t||'未知结局').length+2}em"></i></b><small>${x.hint}</small></div></button>`).join('')}
  </div>`;
  $$('.ecard').forEach(b=>b.onclick=()=>openSheet(b.dataset.e));}
function renderPeople(){const c=C.countries[cc],un=c.unmet||Array.from({length:c.unmetN},()=>({r:'未相遇',hint:'也许在下一生。'}));
  $('#tnP').textContent=c.people.length+'/'+(c.people.length+un.length);
  $('#pPeople').innerHTML=`<div class="cx-sub"><div><p class="kicker">${c.n} · 常驻人物</p><h2>遇见过 ${c.people.length} 个人 · 还有 ${un.length} 个在等你</h2></div><p class="cx-life">人物会记得你上一次做了什么</p></div>
  <div class="pgrid">${c.people.map(p=>`<article class="person k-${p.k}"><div class="pa">${p.n.slice(0,1)}</div><div><b>${p.n}</b>${p.bn?`<span class="bn">${p.bn}</span>`:''}<small>${p.r}</small><p>${p.said}</p><span class="at">出现于 ${p.at}</span></div></article>`).join('')}
  ${un.map(p=>`<article class="person sil"><div class="pa">？</div><div><b>${p.r}</b><small>未相遇</small><p>${p.hint}</p></div></article>`).join('')}</div>`;}
function renderThreads(){const T=C.threads;
  $('#pThreads').innerHTML=`<div class="cx-sub"><div><p class="kicker">丝线 · 继承的记忆</p><h2>每一生解锁一条，最多带 3 条进入下一生</h2></div><p class="cx-life">丝线给你新的选项，不给数值</p></div>
  <div class="slots"><span class="slot on">外婆的说情</span><span class="slot">空位</span><span class="slot">空位</span></div>
  <div class="tlist">${T.map(t=>`<article class="tcard${t.got?' got':' sil'}"><div class="t-top"><b>${t.got?t.n:'未解锁的丝线'}</b><span class="t-n">${t.got}/${t.all}</span></div>
   <div class="seg" aria-label="进度 ${t.got}/${t.all}">${Array.from({length:t.all},(_,i)=>`<i class="${i<t.got?'on':''}"></i>`).join('')}</div>
   ${t.got?`<p>${t.d}</p><p class="t-from">来自 ${t.from}</p><p class="t-next">${t.next}</p>`:`<p>${t.hint}</p>`}</article>`).join('')}</div>`;}
function openSheet(id){const E=endingsOf(cc),x=E.find(e=>e.id===id),c=C.countries[cc];if(!x)return;
  $('#shBody').innerHTML=x.got?`<p class="kicker ${RC[x.r]}t">${x.r}结局 · ${c.n} · 已解锁</p><h3 id="shT">「${x.t}」</h3><div class="sh-art">${ART[x.art]}</div><p class="sh-q">${x.q}</p>
   <p class="ch-k">怎样解锁的 · ${x.how.length} 个关键抉择</p><ol class="how-l">${x.how.map(h=>`<li><span class="ha">${h[0]}</span><span>${h[1]}</span><small>${h[2]}</small></li>`).join('')}</ol><p class="sh-when">${x.when}</p>
   <div class="sh-act"><a class="cta" href="index.html?at=6#ending">回到这一生的结局</a><button class="ghost" data-close>收起</button></div>`
  :`<p class="kicker ${RC[x.r]}t">${x.r}结局 · ${c.n} · 未解锁</p><h3 id="shT">一个还没读到的结局</h3><div class="sh-sil ${RC[x.r]}"><span>？</span></div><p class="sh-hint">${x.hint}</p>
   <p class="sh-note">提示只给方向，不给答案。每多一次和它擦肩而过，提示会多一句。</p><div class="sh-clue"><span>线索</span><i class="on"></i><i></i><i></i></div>
   <div class="sh-act"><a class="cta" href="index.html?at=6#ending">从 14 岁那个晚上再来</a><a class="ghost" href="index.html#home">从头再活一次${c.n}</a><button class="ghost" data-close>收起</button></div>`;
  $('#sheet').hidden=$('#sheetBg').hidden=false;requestAnimationFrame(()=>{$('#sheet').classList.add('on');$('#sheetBg').classList.add('on')});
  $$('[data-close]').forEach(b=>b.onclick=closeSheet);}
function closeSheet(){$('#sheet').classList.remove('on');$('#sheetBg').classList.remove('on');setTimeout(()=>{$('#sheet').hidden=$('#sheetBg').hidden=true},240)}
$('#sheetBg').onclick=closeSheet;document.addEventListener('keydown',e=>e.key==='Escape'&&closeSheet());
function setTab(t){tab=t;$$('[role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));
  $('#pEndings').hidden=t!=='endings';$('#pPeople').hidden=t!=='people';$('#pThreads').hidden=t!=='threads';$('#countries').hidden=t==='threads'}
$$('[role=tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
if(Q.get('from')==='ending'){const a=$('#cxBack');a.href='index.html?at=6#ending';a.textContent='← 回到结局'}
function render(){renderHead();renderEndings();renderPeople();renderThreads();setTab(tab)}
render();if(Q.get('open'))openSheet(Q.get('open'));
