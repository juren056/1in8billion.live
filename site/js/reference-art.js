const ART={
 river:`<svg viewBox="0 0 100 80"><rect width="100" height="80" fill="#2E6B55"/><rect y="46" width="100" height="34" fill="#1E4E6A"/><path d="M0 52 Q25 46 50 54 T100 50" stroke="#9FD9E8" stroke-width="2" fill="none"/><path d="M0 62 Q25 58 50 64 T100 60" stroke="#9FD9E8" stroke-width="1.5" fill="none" opacity=".7"/><circle cx="74" cy="20" r="10" fill="#E2532F"/><path d="M10 46 l8-14 8 14z M30 46 l6-10 6 10z" fill="#8FBF5A"/></svg>`,
 family:`<svg viewBox="0 0 100 80"><rect width="100" height="80" fill="#E8D9BF"/>${[14,32,50,68,86].map((x,i)=>`<circle cx="${x}" cy="${i<2?30:44}" r="${i<2?9:6}" fill="${i===4?'#E2532F':'#6E604D'}"/><rect x="${x-(i<2?8:5)}" y="${i<2?42:52}" width="${i<2?16:10}" height="${i<2?26:16}" rx="4" fill="${i===4?'#E2532F':'#6E604D'}" opacity=".75"/>`).join('')}</svg>`,
 tier:`<svg viewBox="0 0 100 80"><rect width="100" height="80" fill="#1B1715"/>${[0,1,2,3,4].map(i=>`<rect x="${10+i*17}" y="${64-(i+1)*10}" width="12" height="${(i+1)*10}" rx="2" fill="${i===1?'#9B8CFF':'#4A4038'}"/>`).join('')}<text x="50" y="76" font-size="8" fill="#E8D9BF" text-anchor="middle" font-family="DM Mono">1 · 2 · 3 · 4 · 5</text></svg>`};
function backArt(seed){let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;let p='';for(let i=0;i<14;i++){const a=r()*6.28,b=a+1+r()*2;p+=`<line x1="${50+Math.cos(a)*40}" y1="${80+Math.sin(a)*60}" x2="${50+Math.cos(b)*40}" y2="${80+Math.sin(b)*60}"/>`}
 return `<svg viewBox="0 0 100 160"><g stroke="#F4B942" stroke-opacity=".35" stroke-width=".6">${p}</g><circle cx="50" cy="80" r="22" fill="none" stroke="#F4B942" stroke-opacity=".7"/><circle cx="50" cy="80" r="3" fill="#F4B942"/><rect x="5" y="5" width="90" height="150" rx="6" fill="none" stroke="#F4B942" stroke-opacity=".4"/></svg>`}

export {ART,backArt};

export function objectArt(slug){const paths={
 notebook:'<rect x="29" y="18" width="42" height="49" rx="3" fill="#A73342"/><path d="M36 18v49m7-36h19m-19 9h19m-19 9h14"/>',
 bell:'<path d="M35 52h30l-6-12V29a9 9 0 0 0-18 0v11z"/><path d="M46 59q4 7 8 0M50 17v5"/>',
 boat:'<path d="M24 49h52L66 63H35zM50 18v31M46 23L30 43h16M54 26l15 17H54"/>',
 paper:'<path d="M30 17h31l10 11v37H30zM61 17v12h10M38 38h25m-25 9h25m-25 9h17"/>',
 fabric:'<path d="M27 21q12 8 23 0t23 0v42q-12-8-23 0t-23 0zM36 28v26m14-24v24m14-25v27"/>',
 box:'<rect x="27" y="30" width="46" height="33" rx="3"/><path d="M24 30l5-10h42l5 10M27 39h46M46 39v9h8v-9"/>',
 cap:'<path d="M28 47q0-26 23-26t23 26zM27 47l-7 9h45l10-9M50 21v26"/>',
 key:'<circle cx="41" cy="31" r="12"/><path d="M49 40l22 22m-6-6 6-6m-13 0 6-6"/>',
 stone:'<path d="M28 49q-2-23 19-28t27 23q0 21-21 21T28 49z"/>',
 bird:'<path d="M27 52q10-4 16-19t22-10q10 4 5 13l9 2-13 7q-9 20-28 14zM46 39q10-6 15 3M48 59v8m9-10v10"/>',
 radio:'<rect x="23" y="28" width="54" height="34" rx="4"/><circle cx="42" cy="45" r="10"/><path d="M59 38h11m-11 7h11M32 27l28-13"/>',
 flower:'<path d="M50 60V35m0 15q-16 2-15-10 14-2 15 10m0-8q16 2 15-10-14-2-15 10"/><circle cx="50" cy="26" r="9"/><path d="M44 18q-8-8-11 1t10 11m13-12q8-8 11 1T57 30"/>',
 beads:'<circle cx="50" cy="42" r="21" stroke-dasharray="1 10" stroke-width="7"/>',
 shell:'<path d="M26 43q0-25 24-25t24 25L55 65H45zM50 20v39M36 25l10 34m18-34L54 59"/>',
 pen:'<path d="M31 60l8-22 24-23 9 9-25 25zM39 38l8 11m-8 3-8 8M57 21l9 9"/>',
 bag:'<rect x="29" y="26" width="42" height="40" rx="7"/><path d="M40 26v-7h20v7M37 43h26v16H37z"/>'};
 const types={'japan':'fabric','india':'bell','united-states':'cap','south-korea':'paper','china':'paper','nigeria':'notebook','taiwan':'paper','bangladesh':'beads','pakistan':'fabric','indonesia':'boat','dr-congo':'paper','ethiopia':'fabric','brazil':'notebook','egypt':'stone','tanzania':'bag','mexico':'bird','philippines':'paper','uganda':'box','sudan':'key','kenya':'radio','afghanistan':'fabric','vietnam':'pen','yemen':'box','angola':'shell','russia':'fabric','mozambique':'bag','south-africa':'paper','iran':'flower','iraq':'paper','niger':'beads'};
 return '<svg viewBox="0 0 100 80"><rect width="100" height="80" fill="#1B1715"/><g fill="none" stroke="#F4B942" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+paths[types[slug]||'box']+'</g></svg>';
}
