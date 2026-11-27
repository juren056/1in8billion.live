"""Exhaustive local HTML audit; optionally compare every canonical production URL."""
import argparse, collections, concurrent.futures, json, pathlib, time, urllib.request
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, unquote

ROOT = pathlib.Path(__file__).resolve().parents[1]
ORIGIN = 'https://1in8billion.live'

class Page(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.tags=[]; self.ids=[]; self.schemas=[]; self.schema=None
        self.feed(html)
    def handle_starttag(self, tag, attrs):
        a=dict(attrs); self.tags.append((tag,a))
        if 'id' in a: self.ids.append(a['id'])
        if tag=='script' and a.get('type')=='application/ld+json': self.schema=''
    def handle_data(self, data):
        if self.schema is not None: self.schema+=data
    def handle_endtag(self, tag):
        if tag=='script' and self.schema is not None:
            self.schemas.append(self.schema); self.schema=None

def run(live=False):
    routes=json.loads((ROOT/'dist/routes.json').read_text())
    pages={r:Page((ROOT/('dist'+r+'index.html')).read_text(encoding='utf-8')) for r in routes}
    results=[]
    for route,p in pages.items():
        issues=[]; warnings=[]
        for tag,a in p.tags:
            if tag=='img' and 'alt' not in a: issues.append('Image missing alt: '+str(a.get('src')))
            if tag=='img' and not all(k in a for k in ('width','height')): warnings.append('Image lacks intrinsic dimensions: '+str(a.get('src')))
            for attr in (('href',) if tag in ('a','link','use') else ('src',) if tag in ('img','script') else ()):
                href=a.get(attr,'')
                if not href or href.startswith(('mailto:','tel:','data:','javascript:')): continue
                u=urlsplit(urljoin(ORIGIN+route,href))
                if u.netloc!=urlsplit(ORIGIN).netloc: continue
                target=unquote(u.path); f=ROOT/('dist'+target)
                if f.is_dir(): f=f/'index.html'
                if not f.exists(): issues.append('Missing local target: '+href); continue
                if u.fragment and tag in ('a','use'):
                    dest=pages.get(target)
                    if dest is None and f.suffix in ('.html','.svg'): dest=Page(f.read_text(encoding='utf-8'))
                    if dest and unquote(u.fragment) not in dest.ids: issues.append('Missing fragment: '+href)
        for s in p.schemas:
            try: json.loads(s)
            except ValueError: issues.append('Invalid JSON-LD')
        ids=collections.Counter(p.ids)
        issues+=['Duplicate ID: '+i for i,n in ids.items() if n>1]
        results.append({'route':route,'issues':sorted(set(issues)),'warnings':sorted(set(warnings)),'schema_blocks':len(p.schemas)})
    if live:
        def fetch(row):
            time.sleep(1)
            try:
                req=urllib.request.Request(ORIGIN+row['route'],headers={'User-Agent':'SEOAudit/1.0 (+https://1in8billion.live)'})
                with urllib.request.urlopen(req,timeout=30) as res:
                    body=res.read().decode('utf-8'); parsed=Page(body)
                    canonical=[a.get('href') for t,a in parsed.tags if t=='link' and a.get('rel')=='canonical']
                    row['live']={'status':res.status,'url':res.url,'canonical':canonical,'matches_local':body==(ROOT/('dist'+row['route']+'index.html')).read_text(encoding='utf-8')}
                    live_issues=[]
                    for tag, attr, value in [('meta','name','description'),('meta','name','robots')]:
                        if sum(t==tag and a.get(attr)==value for t,a in parsed.tags)!=1: live_issues.append('Missing/duplicate '+value)
                    for tag in ('title','h1','main'):
                        if sum(t==tag for t,a in parsed.tags)!=1: live_issues.append('Missing/duplicate '+tag)
                    for s in parsed.schemas:
                        try: json.loads(s)
                        except ValueError: live_issues.append('Invalid JSON-LD')
                    description=next((a.get('content','') for t,a in parsed.tags if t=='meta' and a.get('name')=='description'),'')
                    row['live']['description']=description
                    row['live']['schema_blocks']=len(parsed.schemas)
                    row['live']['issues']=live_issues
                    row['issues']+=['Live: '+i for i in live_issues]
                    if res.status!=200 or canonical!=[ORIGIN+row['route']]: row['issues'].append('Live status/canonical mismatch')
            except Exception as e:
                row['live']={'error':str(e)}
                row['issues'].append('Live fetch failed: '+str(e))
        with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool: list(pool.map(fetch,results))
    report={'page_count':len(results),'issue_count':sum(len(r['issues']) for r in results),'warning_count':sum(len(r['warnings']) for r in results),'pages':results}
    out=ROOT/'1in8billion.live-audit';out.mkdir(exist_ok=True)
    (out/('pages-live.json' if live else 'pages-local.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({k:v for k,v in report.items() if k!='pages'}))
    for r in results:
        if r['issues']: print(r['route'],json.dumps(r['issues'],ensure_ascii=False))
    return report

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--live',action='store_true')
    run(parser.parse_args().live)
