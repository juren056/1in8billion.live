import fs from 'node:fs';
import assert from 'node:assert/strict';
const rows=[];
for(const [p,count] of [['/zh-cn/',3],['/zh-cn/codex/',2],['/zh-cn/passport/',2],['/zh-cn/play/',1],['/zh-cn/about/',2],['/zh-cn/alternatives/1in8b/',2]]){
 const r=await fetch('https://1in8billion.live'+p);const h=await r.text();
 const row={path:p,status:r.status,slots:(h.match(/data-content-ad\b/g)||[]).length,early:h.includes('data-ad-placement="early-break"')};
 rows.push(row);assert.equal(row.status,200);assert.equal(row.slots,count);assert.equal(row.early,!p.endsWith('/play/'));
}
fs.writeFileSync('handoff-report/checks/ad-forward-live-placements.json',JSON.stringify(rows,null,2));console.log(rows);
