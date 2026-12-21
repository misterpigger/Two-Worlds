"""Reproduce the six synchronized A/B/C/D animal studies from the production rig.
CHROME_PATH=/path/to/chrome python tests/comparison.py /tmp/studies probe
CHROME_PATH=/path/to/chrome python tests/comparison.py /tmp/studies
"""
import sys,time,os,base64,json
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
base=Path(__file__).parent.resolve()
dist=(base.parent/'dist').resolve()
directory=Path(sys.argv[1])
directory.mkdir(exist_ok=True,parents=True)
probe='probe' in sys.argv
alltypes=['free','bite','tear','blood','wound','reaction','fall']
selected=[x for x in sys.argv[2:] if x in alltypes] or alltypes
with sync_playwright() as pw:
 opts={} if 'CHROME_PATH' not in os.environ else {'executable_path':os.environ['CHROME_PATH']}
 browser=pw.chromium.launch(**opts,args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':660,'height':408})
 def serve(r):
  f=(dist/unquote(urlsplit(r.request.url).path).lstrip('/')).resolve()
  if not f.is_relative_to(dist) or not f.is_file():
   print('Unavailable',f)
   return r.abort()
  if f.name=='index.html':
   return r.fulfill(content_type='text/html',body=f.read_text().replace('antialias:false,powerPreference','antialias:false,preserveDrawingBuffer:true,powerPreference').replace('await textured();survive({','window.testDrops=[bloodMesh,decals];window.cleanDrops=()=>{dI=bI=0;bL.fill(0);for(let i=0;i<DEC_N;i++)decals.setMatrixAt(i,_zero);decals.instanceMatrix.needsUpdate=true};await textured();survive({'))
  if f.name=='survive.js':
   code=(base/'controls.js').read_text().replace('window.D={','window.D={bleed,updateBlood,')
   return r.fulfill(content_type='text/javascript',body=f.read_text().replace('/* tests */',code))
  r.fulfill(path=f)
 page.route('**/*',serve)
 page.on('pageerror',lambda e: print(e,e.stack,flush=True))
 page.on('console',lambda m:print(m.text[:340],flush=True) if m.type=='error' else None)
 page.goto('https://unit.test/index.html?test=rex',wait_until='domcontentloaded',timeout=200000)
 page.wait_for_function('!!window.D',timeout=180000)
 page.evaluate("document.getElementById('land').click()")
 print('ready',page.evaluate((base/'comparison.js').read_text()),flush=True)
 for key in selected:
  brief=probe or key in os.environ.get('PROBE_ONLY','').split(',')
  for i in ([0] if brief else range(4)):
   t=time.monotonic()
   ends=page.evaluate("([key,i])=>study.start(key,i)",[key,i])
   data=[]
   print('start',key,i,ends,flush=True)
   for j,when in enumerate(ends):
    save=not brief or j in {1,len(ends)//2,len(ends)-1}
    stat,out=page.evaluate("([t,save])=>study.frame(t,save)",[when,save])
    if save:
     (directory/f'{key}{i}-{j:02d}.jpg').write_bytes(base64.b64decode(out.split(',')[1]))
    data.append(stat)
   (directory/f'{key}{i}.json').write_text(json.dumps(data,indent=2))
   print('done',key,i,round(time.monotonic()-t,1),data[-1],flush=True)
 browser.close()
