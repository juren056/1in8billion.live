// 声音提示（WebAudio 合成，0 个音频文件）。首次用户手势后才创建 AudioContext；柔和模式下全部静音。
// 提示表见 DESIGN-SYSTEM.md「声音」：每个提示对应一个固定的交互语义，不随场景乱用。
const Snd=(()=>{let ctx=null,on=true,soft=false;
const ac=()=>ctx||(ctx=new (window.AudioContext||window.webkitAudioContext)());
const ok=()=>on&&!soft;
function tone(f,d,type='sine',g=.15,t0=0,f2){if(!ok())return;const c=ac(),o=c.createOscillator(),v=c.createGain();o.type=type;o.frequency.setValueAtTime(f,c.currentTime+t0);if(f2)o.frequency.exponentialRampToValueAtTime(f2,c.currentTime+t0+d);v.gain.setValueAtTime(0,c.currentTime+t0);v.gain.linearRampToValueAtTime(g,c.currentTime+t0+.01);v.gain.exponentialRampToValueAtTime(.0001,c.currentTime+t0+d);o.connect(v).connect(c.destination);o.start(c.currentTime+t0);o.stop(c.currentTime+t0+d+.05)}
function noise(d,f=800,g=.3){if(!ok())return;const c=ac(),b=c.createBuffer(1,c.sampleRate*d|0,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3);const s=c.createBufferSource(),fl=c.createBiquadFilter(),v=c.createGain();fl.type='lowpass';fl.frequency.value=f;v.gain.value=g;s.buffer=b;s.connect(fl).connect(v).connect(c.destination);s.start()}
return{
 tick(){tone(1800,.03,'sine',.03)},                        // 城市滚动、悬停
 whoosh(){noise(.9,1200,.12)},                             // 镜头推进
 heartbeat(){tone(55,.18,'sine',.5);tone(48,.22,'sine',.4,.22)}, // 出生、长按开始
 flip(){noise(.08,4000,.15)},                               // 翻牌、滑卡
 chime(){[660,880,1320].forEach((f,i)=>tone(f,.6,'sine',.06,i*.07))}, // 关键抉择确认
 echo(){tone(520,.9,'sine',.05);tone(780,1.1,'sine',.04,.12)}, // 过去的选择回响
 river(){tone(220,.5,'sine',.04,0,330)},                    // 河流延伸
 star(){tone(1200+Math.random()*600,.25,'sine',.02)},       // 星座点亮
 stamp(){noise(.25,500,.6);tone(90,.15,'triangle',.3)},     // 护照盖章
 page(){noise(.35,2500,.12)},                               // 翻护照页
 setSoft(v){soft=v}, toggle(){on=!on;return on}, get on(){return on}};})();
