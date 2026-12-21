"""Replay forward travel, mouse-steered bends and a steep bank in the actual game.
Run with CHROME_PATH set if using a system Chrome. Time is 60 Hz simulation ticks.
"""
import json
import os
from statistics import median
from playwright.sync_api import sync_playwright
import harness

harness.CONTROLS = """
window.routeTest=()=>{
 const key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
 const tick=()=>motion(1/60), results={}
 for(const [name,x,z,yaw,run,bend,hz] of [
   ['straight',0,-8,0],['bank',-12,-6,1.57],['uphill',0,-8,-1.57,true],
   ['turn',0,-8,0,false,true,60],['sprint',0,-8,0,true,true,60],
   ['sprint30',0,-8,0,true,true,30],['straightRun',0,-8,0,true]]){
   key('KeyW',false);key('ShiftLeft',false)
   pos.set(x,terrain(x,z),z);p.yaw=yaw;p.vel.setScalar(0)
   for(let i=0;i<32;i++)tick()
   key('KeyW');if(run)key('ShiftLeft')
   let last=0,maxReach=0,steps=[],previous=[1,1],maxSlope=0
   for(let i=0;i<237;i++){
    if(bend&&i%(60/hz)===0){
     const movementX=Math.round((p.yaw-.75*Math.sin(.043*i))/.0027)
     canvas.dispatchEvent(new MouseEvent('mousemove',{buttons:2,movementX,bubbles:true}))
    }
    tick()
    const m=p.duel
    if(!m||!Number.isFinite(pos.x+p.hp))throw Error('lost player')
    maxSlope=Math.max(maxSlope,Math.abs(m.hill))
    const offset=p.bones.LeftFoot.getWorldPosition(v()).sub(p.bones.RightFoot.getWorldPosition(v()))
    maxReach=Math.max(maxReach,Math.abs(offset.dot(p.vel.clone().normalize())))
    if(m.feet.some((a,j)=>a.phase<previous[j])){
      if(last>=24)steps.push([i-last,Number(maxReach.toFixed(2))])
      last=i;maxReach=0
    }
    previous=m.feet.map(a=>a.phase)
   }
   results[name]={steps,maxSlope,end:pos.toArray(),heading:p.yaw}
 }
 return results
}
return
"""

def route(r):
    if r.request.url.endswith('/survive.js'):
        data=(harness.DIST/'survive.js').read_text().replace('scan();ui.title();render()','scan();ui.title()')
        return r.fulfill(content_type='text/javascript',body=data.replace('/* tests */',harness.CONTROLS))
    return harness.serve(r)

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        page=browser.new_page(viewport=dict(width=830,height=488))
        page.route('**/*',route)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto('https://unit.test/index.html?test=shore&ecology=15',wait_until='domcontentloaded',timeout=150000)
        page.wait_for_function('!!window.routeTest',timeout=150000)
        page.evaluate("document.getElementById('land').click()")
        data=page.evaluate('routeTest()')
        print(json.dumps(data),flush=True)
        assert not errors,errors
        for name,run in data.items():
            ticks,reach=zip(*run['steps'])
            print(name,len(ticks),min(ticks),median(ticks),max(ticks),median(reach),flush=True)
            assert len(ticks)>=7 and min(ticks)>=12 and median(ticks)>=15 and median(reach)>.51,(name,run)
        assert data['bank']['maxSlope']>.45
        assert data['sprint']['heading']<-.4
        browser.close()
