"""Measure three unscripted exchanges in the study build. Python Playwright, Chrome."""
import os
from pathlib import Path
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'dist' / 'play'
# Same 60 Hz simulation, start positions and headings as the silent recordings.
# No alterations to hit points, damage, pathfinding or movement between steps.
probe = """
window.exchange = (mark, gap, angle) => {
 const a=herd.find(h=>h.def.mark==='quill'),b=herd.find(h=>h.def.mark===mark)
 for(const h of herd)if(h!==a&&h!==b){h.root.visible=false;h.root.position.set(-80,0,-80)}
 pos.set(0,terrain(0,15),15);S.age=10.4
 for(const h of [a,b]){
  const x=h===a?-gap/2:gap/2,z=-8.7,detail=h.detail
  h.detail=()=>detail(0);h.detail()
  h.home.x=x;h.home.z=z;h.root.visible=true;h.root.position.set(x,terrain(x,z),z)
  h.yaw=h.root.rotation.y=h===a?Math.PI/2:angle
  h.cd=0;h.time=0;h.fedAt=-55;h.sleep=0;h.speed=0;h.resetMotion=true;h.alert=0
  for(let i=0;i<6;i++)h.animate(1/60,0)
 }
 const events=[null,null],before=[a.hp,b.hp]
 let attacks=0
 for(let n=1;n<=64;n++){
  motion(1/60)
  if(a.hunt)attacks++
  for(const [i,h] of [a,b].entries()){
   if(!Number.isFinite(h.yaw+h.hp+h.face.position.y+h.root.position.x))throw Error('Invalid pose')
   if(events[i]==null&&h.hp<before[i])events[i]=n
  }
 }
 return {events,attacks}
}
return
"""

def route(r):
    path=(root/unquote(urlsplit(r.request.url).path[1:])).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        return r.abort()
    if path.name=='survive.js':
        return r.fulfill(content_type='text/javascript',body=path.read_text().replace('/* tests */',probe))
    r.fulfill(path=path)

with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage']) as chrome:
        for mark, gap, yaw in [('pipe',2.05,0), ('scythe',3.78,-1.570796327), ('plume',2.19,1.52)]:
            p=chrome.new_page(viewport=dict(width=830,height=488))
            p.route('**/*',route)
            p.on('pageerror',lambda e: print(e,flush=True))
            p.goto('https://unit.test/index.html?test=shore&ecology=15',wait_until='domcontentloaded',timeout=150000)
            p.wait_for_function('!!window.exchange',timeout=210000)
            p.click('#land',timeout=90000)
            res=p.evaluate('params=>exchange(...params)',[mark,gap,yaw])
            print(mark, res, flush=True)
            # A larger browser can interrupt before the first bite.
            if mark!='scythe':
                assert res['attacks'] > 0
            hunter,prey=res['events']
            if mark=='pipe':
                assert hunter is None and 10 < prey <= 22
            elif mark=='scythe':
                assert 17 <= hunter <= 29 and prey is None
            else:
                assert hunter is None and prey is None
            p.close()
