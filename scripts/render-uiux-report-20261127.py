import collections,html,json,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
out=root/'handoff-report/uiux-20261127'
issues=[]
def issue(priority,kind,title,location,evidence,impact,fix,acceptance,screenshot=None):
    issues.append(dict(priority=priority,kind=kind,title=title,location=location,evidence=evidence,impact=impact,fix=fix,acceptance=acceptance,screenshot=screenshot))
issue('P1','UX','继续人生失败后的重试会替换原人生','site/js/game.js:51',
      '中英文Full人生进入阅读阶段后刷新，拦截剧情JSON使“继续人生”失败；恢复网络点击“重试”，current.id改变，回到新人生出生阶段。错误提示却声称保存记录仍保留。见advanced.json。',
      '用户以为在恢复进度，实际上未完成的人生被新建记录覆盖。',
      '将retry与start分开，保留失败前的操作意图；恢复原life并重试load/render，只有明确选择新开人生才调用newLife。',
      '故障注入后重试，current.id、wish、chapter、history及seed全部保持，仍可继续原人生。')
issue('P1','UI','手机选择项被三行截断，决定信息不完整','site/css/reference-adapter.css:30',
      '390px英文和日文UI流程的第一项选择“The voice of someone coming back for you”，clientHeight55px、scrollHeight73px，末尾被截断；中文短句未复现。见flows.json。',
      '用户在不可逆决定前看不到完整的选项含义。',
      '选择项使用完整换行与自适应高度，或先显示完整选择说明再确认；长按与普通选择使用一致的信息可见性。',
      '320/390px、最长本地化文本和200%文字情况下，所有决定文字可完整读取，不依赖hover或title。',
      'flow-en-390-choice.png')
issue('P1','UX','游戏模块加载失败后开始按钮无响应','site/js/shell.js:28',
      '拦截/assets/game.*.js后，页面保留“Start this life”按钮，点击不开始也不显示错误；动态import缺少catch。见flows.json failure-game-module。',
      '慢网、断网或资源请求失败时，用户无法识别问题和恢复。',
      '为模块加载加入明确状态、错误文案和重试；模块就绪前的开始动作应可排队或禁用并说明。',
      '阻断模块后提供可见、可读屏的失败状态；恢复网络点击重试可开始，且不损坏存档。',
      'error-game-module.png')
issue('P2','UX','同页跳转后语言切换仍指向旧页面','site/js/entry.js:3',
      '桌面从首页点击Passport进入同文档/passport/，打开语言菜单，zh-CN链接仍为/zh-cn/，而不是/zh-cn/passport/。页面只换main/head，没有同步语言菜单。',
      '切换语言会丢失当前页面上下文，用户要重新找功能。',
      '同文档切页同步语言菜单目标与其他依赖路由的公共导航；按新canonical的hreflang分组更新。',
      'home→play、home→passport、ending→passport后，每种语言都链接到对应页面，并保留既有存档。')
issue('P2','UX','异步开始过程没有可见等待反馈','site/js/game.js:27',
      '人为将剧情JSON延迟1.8秒，开始按钮disabled=false、aria-busy缺失、文案仍为Start this life。见loading.json。',
      '用户容易重复点击，误以为按钮失效；同一开始流程可能并发。',
      '增加单次请求锁、aria-busy、加载提示及失败后的恢复；保留原按钮宽度，避免文案切换引起跳动。',
      '延迟和重复点击下只创建一次人生，100ms内给出反馈，失败后按钮可恢复。')
issue('P2','UI / UX','护照备份入口埋得过深，空状态留白过多','site/css/reference-adapter.css:50',
      '390×844空护照页#collection从y309占844px；备份输入框在y2034，导出按钮在y2158。首屏有开始按钮，底部固定栏又重复开始按钮。见details.json。',
      '想导入旧记录或保护数据的用户需要滚动数屏；大片留白弱化工具页效率。',
      '空状态按内容定高；将导入/导出作为护照页明显的次操作；先解释“本机保存/如何备份”，保持主要开始按钮清晰。',
      '空护照下首屏或紧接首屏可找到导入入口；保留底部安全区，页脚与固定栏互不遮挡。',
      'passport-390.png')
issue('P2','UI / UX','图鉴30国横向列表缺少快速定位','site/js/collection.js:20',
      '手机一次只能看到少数国家，完整30国放在水平滚动条里；没有搜索、分区筛选或明确滚动提示。页面不整体横向溢出，属于组件内滚动。',
      '用户难以发现靠后的国家，也难以对照上方区域进度。',
      '提供国家选择器或搜索、区域筛选及可见滚动提示；选中状态保持明显。',
      '键盘与触屏都能快速定位任意国家；当前国家在筛选或切页后可恢复。',
      'live_zh-cn_codex_.png')
issue('P2','UX','图鉴标签和国家选择在刷新后丢失','site/js/collection.js:22',
      '选择People后刷新，重新选中Endings；selectedCountry仅为模块局部变量，初始化固定调用codex()。四个Quick测试均复现。',
      '查图鉴时返回或刷新需要重复操作，难以保存当前位置。',
      '为tab和country使用稳定查询参数或本地偏好；个人解锁数据继续仅保存在本机。',
      '刷新、浏览器前进后退、分享图鉴查看链接后保持相同公开筛选，不把私人进度塞进URL。')
issue('P2','UI / UX','完整版阅读区域的内部滚动提示不足','site/js/reference-view.js:78',
      '390px中文完整版将长段落限制在纸卡内部，初始截图能看到被截断的下一行，卡外选择控件已经出现。存在内外两层滚动，不能凭截图断言文字丢失。',
      '新用户可能把视觉裁切误认为内容结束，没读完就选。',
      '为可滚动纸卡增加渐隐边缘、“继续向下阅读”提示或阅读进度；明确全文与选择的关系，保留自然触屏滚动。',
      '长篇、横屏和大字情况下能读完全文；滚动边界明确，滑动不会意外触发选择。',
      'full-zh-cn-reader.png')
issue('P2','UI / UX','结局页同时出现过多并列的下一步','site/js/reference-view.js:46',
      '同屏依次出现9:16/1:1、分享起点、保存海报、人生护照、愿望回顾、结局、丝线、如果当时、三种传承、记忆及再次分享/图鉴。见结局截图。',
      '用户到达情绪高潮后，难以判断先保存、分享、回看还是开始下一生。',
      '先呈现结局与一个明确主操作，按“保存与分享”“回顾这生”“下一生”分组；高级传承选项逐步展开。',
      '第一次进入结局页能明确识别主操作，后续功能都仍可访问，不改变已完成的游戏记录。',
      'flow-zh-cn-390-ending.png')
issue('P2','UI','辅助文字和统计数字偏小','site/css/reference-adapter.css:89',
      '手机头部工具约11px，图鉴国家计数和tab计数11px，护照邮戳地点10px。小字号本身不是自动认定WCAG失败的依据。',
      '需要辨认进度、地点和按钮状态时较费力，国际化长文案更突出。',
      '任务相关标签优先13–14px，正文保持16px及以上；通过调整密度和分组腾出空间，装饰性MRZ可保持小字。',
      '大字模式下不裁切关键信息；不以缩小字号解决长标签问题。')
issue('P2','UI / UX','比较表在手机需要反复横向对照','site/css/reference-adapter.css:92',
      'comparison-table最小宽度760px，390px下放在可聚焦的横向滚动区域，页面本身无溢出。已提供region语义，是正确基础。',
      '横向滑动查看后面的产品时，不容易同时看到左侧指标名。',
      '移动端固定指标列或改为按指标分组的对比卡，并给出明确横向提示。',
      '三个产品均可比较，指标名始终能辨认，键盘可滚动，内容与SEO引用不丢失。')
issue('P2','UX','图鉴数据加载失败仅提示稍后再试','site/js/collection.js:9',
      '阻断国家数据请求后只显示The collection could not load. Please try again later.，区域内没有重试按钮。见flows.json。',
      '用户需要猜测刷新页面才能恢复，错误恢复与Play页不一致。',
      '提供原地重试与返回游戏入口；失败状态保留图鉴标题、说明和原筛选。',
      '恢复网络后无需整页刷新即可加载，错误通过status/alert适度宣布。',
      'error-collection-data.png')
issue('P3','维护','设计说明仍记录旧版四主题，检测器误报较多','DESIGN.md:1',
      '当前实际为星尘/纸面v2，DESIGN.md与PRODUCT.md仍记录旧版多主题和旧页面数。detector产出184项，其中173项为设计文档颜色/字号/圆角advisory；还扫描了未必进入产物的CSS。',
      '后续开发可能按旧规范修改新版，自动检测信噪比低。不能把184项都当成用户缺陷。',
      '单独同步当前品牌和表面规范、记录合理例外，再缩小检测范围到实际产物依赖；本轮只报告，不自动重写设计文档。',
      '规范与当前tokens/templates一致，实际规则告警逐项核验，原有参考档案保留。')

pages=json.loads((out/'pages.json').read_text(encoding='utf-8'))
flows=json.loads((out/'flows.json').read_text(encoding='utf-8'))
data={'date':'2026-11-27','scope':{'routes':85,'languages':11,'layout_cases':len(pages),'viewports':sorted(set((p['width'],p.get('height',844))for p in pages))},'score':{'accessibility':3,'performance':3,'theming':3,'responsive':2,'implementation_integrity':2,'total':13,'maximum':20,'note':'内部启发式技术评分，非用户满意度或第三方认证。'},'issues':issues,'counts':dict(collections.Counter(x['priority']for x in issues)), 'page_overflow_cases':[{'route':p['route'],'width':p['width']}for p in pages if p['overflow']], 'axe_checked_pages':sum('axe'in p for p in pages),'axe_violations':sum(len(p.get('axe',[]))for p in pages),'quick_runs':len(flows['flows'])}
(out/'findings.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
e=html.escape
sections=[]
for n,item in enumerate(issues,1):
    shot=item.get('screenshot');image=f'<a href="screenshots/{e(shot)}">查看截图证据</a>'if shot else ''
    sections.append(f'<article id="issue-{n}"><p class="eyebrow">{item["priority"]} · {e(item["kind"])}</p><h3>{n}. {e(item["title"])}</h3><code>{e(item["location"])}</code><p><b>证据：</b>{e(item["evidence"])}</p><p><b>影响：</b>{e(item["impact"])}</p><p><b>建议：</b>{e(item["fix"])}</p><p><b>验收：</b>{e(item["acceptance"])}</p>{image}</article>')
coverage=''.join(f'<tr><td>{e(p["route"])}</td><td>{p["width"]}×{p.get("height",844)}</td><td>{"有" if p["overflow"]else "无"}</td><td>{len(p.get("axe",[])) if "axe"in p else "未重复"}</td></tr>'for p in pages)
report=f'''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>全站 UI / UX 审计 · 2026-11-27</title><style>
body{{margin:0;background:#f5f4ef;color:#202522;font:16px/1.8 system-ui,"Microsoft YaHei",sans-serif}}main{{max-width:1020px;margin:auto;padding:48px 24px}}h1{{font-size:36px;line-height:1.3}}h2{{margin-top:56px}}h3{{margin-bottom:6px}}article{{padding:28px 0;border-top:1px solid #c8cdc7}}a{{color:#075b4f}}.eyebrow{{font-weight:700;color:#7a331b;margin:0}}.summary{{background:#e5ede7;padding:24px;border-radius:12px}}code{{font-size:13px;overflow-wrap:anywhere}}table{{border-collapse:collapse;width:100%;font-size:14px}}th,td{{padding:10px;border-bottom:1px solid #c8cdc7;text-align:left}}.table{{overflow:auto}}small{{color:#4e5d54}}@media(max-width:600px){{h1{{font-size:28px}}main{{padding:28px 18px}}}}</style><main>
<p>2026-11-27 · 当前生产 v2 · UI/UX Pro Max + Impeccable Audit + Web Interface Guidelines</p><h1>全站 UI 与 UX 检查</h1>
<div class="summary"><b>结论：</b>视觉系统具有明确的星尘地球、金色操作与纸面叙事身份。最优先处理恢复安全、选择文字完整性和资源失败状态。发现14项问题/优化项：3项P1、10项P2、1项P3；未发现普遍阻断正常开局的P0。<p>内部技术审计13/20：可访问性3、性能3、主题3、响应式2、实现完整性2。该分数由本次检查表给出，不是自动工具评分或用户满意度。</p></div>
<h2>覆盖范围和方法</h2><p>当前85页、11种语言，390/1280px逐页检查；额外320px窄屏、768px平板及844×390横屏抽测8种英文页面。共{len(pages)}个页面/视口案例。85页手机端axe检查；中英文与日文UI共4次Quick从出生到结局；中英文Full阅读及人物标签；护照导出/无效导入/ESC关闭/图鉴刷新；慢网、模块失败、数据失败、恢复失败；200%文字放大抽测。正式站另抽查中文首页、英文护照、中文图鉴。</p>
<p>浏览器：Windows Chrome headless。主批次使用系统减少动态，第三方广告与统计域名被阻断；故障仅注入隔离的本地上下文，没有修改真实用户存档或线上应用。所有页面的视觉指标经过脚本采集，人工视觉检查覆盖代表模板与关键游戏状态，未逐幅人工审阅194个截图。未在iOS Safari、Android真机或真实屏幕阅读器上验收，也未验证真实广告填充。</p>
<h2>检查通过与应保留的部分</h2><ul><li>主流程：4次Quick全部到达结局，完成人生正确进入护照，导出生成CS1备份；无效备份有错误说明，替换/清除都有确认。</li><li>85页手机axe检查共{data['axe_violations']}条违规；这不代表全部WCAG人工验收通过。</li><li>已测页面级横向溢出共{len(data['page_overflow_cases'])}例；图鉴国家条、比较表的组件内横向滚动单独作为体验问题评估。</li><li>手机语言切换实际可用，展开可见11语言。曾根据早期CSS推断缺失，经浏览器复核排除，不列为缺陷。</li><li>柔和模式、减少动态、状态aria、键盘方向键选愿望/切tab、命名控件、skip link均有实质实现。</li><li>保留品牌、真实游戏状态、SEO85网址与正文、数据概率、存档兼容、声音偏好和现有发布约束。</li></ul>
<h2>UI：视觉与布局</h2><p>保留现有视觉方向。优先让选择内容完整可读，压缩空护照的无效留白；将任务相关的10–11px辅助文字提高到合适尺寸；图鉴提供国家快速定位；比较表优化移动端对照；结局按保存、回顾、下一生建立操作层级。首页CTA在390×667测试中完整可见，不能笼统说首屏无法开始。</p>
<h2>UX：流程与恢复</h2><p>优先修复P1恢复缺陷；随后统一loading/error/retry，修正同文档切页语言目标，让图鉴筛选可恢复，把护照备份放到容易发现的位置。用户的个人进度继续留在本地，不能为了深链接而暴露存档。</p>
<h2>逐项发现</h2>{''.join(sections)}
<h2>逐页范围</h2><details><summary>展开全部{len(pages)}个页面/视口案例</summary><div class="table"><table><thead><tr><th>URL</th><th>视口</th><th>页面横向溢出</th><th>axe违规</th></tr></thead><tbody>{coverage}</tbody></table></div></details>
<h2>建议执行顺序</h2><ol><li>先用 harden 修复恢复记录、模块失败和异步开始反馈；增加真实故障回归。</li><li>用 adapt/typeset 修复手机选择文字，补查窄屏、大字和长本地化内容。</li><li>用 onboard/clarify/layout 优化护照、图鉴、阅读和结局动作层级。</li><li>单独用 document 更新旧版设计说明；后续用 polish 收尾并进行一轮针对性复验。</li></ol>
<p>这些是本次诊断建议，尚未改动应用UI或部署。若以后要调整冻结页面结构或索引规则，先遵守现有SEO约束；文字与安全恢复可以独立修复。</p>
<h2>后续机会与未验证项</h2><ul><li>9种界面语言仍使用完整英文剧情fallback，提示已存在，这是当前内容范围，不是此次翻译错误；主要市场可逐步增加人工审校的完整剧情。</li><li>广告空白只在策略明确不请求广告或确认无填充时按现有策略优化，不能为截图好看盲目删除预留高度而引入CLS。</li><li>同日先前Lighthouse记录：首页Performance96、Play修复后100、SEO100；本轮没有重跑生产Lighthouse，不能推断实际用户帧率、INP或留存提升。</li><li>200%是本地文字尺寸放大模拟，不等同所有浏览器原生缩放；触屏拖拽仅做代码审查，未声称物理真机手势全部通过。</li></ul>
<h2>检测器复核</h2><p>detector.json包含184项：173项设计文档颜色/字号/圆角advisory，11项图案/缓动/布局建议。该次CLI退出1，部分扫描状态不完整，原始JSON保留。旧DESIGN.md不匹配当前v2；强调边线、纸张弹性等也符合现有视觉意图，不能按“AI风格”规则机械判为缺陷。报告中的14项是经代码/浏览器复核的问题和建议，没有把检测条数当成用户缺陷数。</p>
<p>依据：<a href="https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md">Web Interface Guidelines</a>、UI/UX Pro Max的Web可用性清单、Impeccable Audit五维检查。命名native点击目标44pt/48dp不直接套用为Web AA失败；正文对比、24px Web目标及间距例外需要结合实际检查。</p>
<small>证据：pages.json / flows.json / advanced.json / loading.json / details.json / live.json / detector.json / screenshots。只读审计产物，不包含真实用户游戏档案。</small></main></html>'''
(out/'REPORT.html').write_text(report,encoding='utf-8')
print(json.dumps({'cases':len(pages),'issues':len(issues),'counts':data['counts'],'axe':data['axe_violations'],'overflow':data['page_overflow_cases']},ensure_ascii=True))
