"""Run with CHROME_PATH set to a local Chrome binary and Python Playwright installed."""
import os
from pathlib import Path
import sys
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

DIST = (Path(__file__).resolve().parents[1] / 'dist' / 'play').resolve()
PROBE = """
window.testRide = () => {
 const key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
 const tap=code=>{key(code);key(code,false)}
 const turn=yaw=>canvas.dispatchEvent(new MouseEvent('mousemove',{
   buttons:2,movementX:Math.round((p.yaw-yaw)/.0027),movementY:48,bubbles:true
 }))
 function step(n){
   for(let i=0;i<n;i++){
     if(dead||book||!playing)throw Error('simulation stopped')
     motion(1/60)
   }
 }
 const at=name=>p.bones[name].getWorldPosition(v())
 const heading=name=>{
   const r=at('Left'+name).sub(at('Right'+name))
   return Math.atan2(-r.z,r.x)
 }
 const wrap=r=>Math.atan2(Math.sin(r),Math.cos(r))
 const peak={root:0,hips:0,torso:0,foot:0}
 function check(landing){
   const f=v(0,0,1).applyQuaternion(p.root.quaternion)
   peak.root=Math.max(peak.root,Math.abs(wrap(Math.atan2(f.x,f.z)-p.yaw)))
   if(landing){
     peak.hips=Math.max(peak.hips,Math.abs(wrap(heading('UpLeg')-p.yaw)))
     peak.torso=Math.max(peak.torso,Math.abs(wrap(heading('Arm')-heading('UpLeg'))))
     for(const [i,name] of ['LeftFoot','RightFoot'].entries()){
       peak.foot=Math.max(peak.foot,p.duel.feet[i].p.distanceTo(at(name)))
     }
   }
   if(!(peak.root<1e-5&&peak.hips<.36&&peak.torso<.45&&peak.foot<.11)){
     throw Error('unstable landing '+JSON.stringify(peak))
   }
 }
 step(25)
 const species=social.riding?.def.ref||'Pteranodon'
 if(trial==='flight'){
   turn(.05);step(6);tap('KeyG');key('KeyW');key('Space')
   step(58);key('Space',false);turn(3.12);step(60);key('KeyW',false)
   if(!wings.air)throw Error('failed to fly')
   tap('KeyG')
   for(let i=0;i<420&&wings.air;i++){if(i===23)turn(-2.2);step(1)}
   if(wings.air)throw Error('failed to land')
 }else{
   if(!social.riding)throw Error('failed to mount')
   if(trial==='rex'){
     key('KeyA');step(160);key('KeyA',false)
   }else{
     turn(choice('ride')==='a'?-3.1:3.1);step(165)
     key('KeyW');step(13);key('KeyW',false)
   }
   step(12)
   const facing=social.riding.yaw
   if(Math.cos(facing)>0)throw Error('must turn beyond 90 degrees '+facing)
   tap('KeyJ');step(16);tap('KeyJ');step(7)
   if(!social.riding)throw Error('failed to sit back down')
   tap('KeyJ');step(34);turn(choice('ride')==='b'?2.9:facing+2.86);step(14)
   for(const side of (choice('ride')==='a'?['KeyD','KeyA']:['KeyA','KeyD'])){
     if(!social.perch)break
     key(side);if(choice('ride')==='c')key('Space')
     step(8);key(side,false);key('Space',false)
     for(let i=0;i<125&&social.perch;i++)step(1)
   }
   if(social.riding||social.perch)throw Error('failed to step off '+msg)
   check(false);step(1)
 }
 for(let i=0;i<12;i++){check(true);step(1)}
 key('KeyW')
 for(const angle of [p.yaw,-1.3,.1,2.4,-3.06]){
   turn(angle)
   for(let i=0;i<24;i++){step(1);check(false)}
 }
 key('KeyW',false);step(40);check(true)
 render()
 return {species,...peak}
}
return
"""

def serve(route):
    path = (DIST / unquote(urlsplit(route.request.url).path).lstrip('/')).resolve()
    if not path.is_relative_to(DIST) or not path.is_file():
        return route.abort()
    if path.name == 'survive.js':
        return route.fulfill(content_type='text/javascript', body=path.read_text().replace('/* tests */', PROBE))
    route.fulfill(path=path)

if __name__ == '__main__':
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),
            args=['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
        for case in sys.argv[1:] or ['ride&ride=b', 'flight', 'ride&ride=a', 'ride&ride=c', 'rex&run=timber']:
            print('Testing', case, flush=True)
            page = browser.new_page(viewport={'width': 830, 'height': 488})
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.route('**/*', serve)
            try:
                page.goto('https://unit.test/index.html?test=' + case,
                          wait_until='domcontentloaded', timeout=120000)
                page.wait_for_function('!!window.testRide', timeout=120000)
                page.locator('#land').click(timeout=90000)
                print(page.evaluate('testRide()'), flush=True)
            except Exception as exc:
                print(str(exc), flush=True)
                errors.append(str(exc))
            finally:
                page.close()
        browser.close()
    if errors:
        raise AssertionError(errors)
