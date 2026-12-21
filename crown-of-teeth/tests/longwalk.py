"""Chrome fixture. Seeds the endgame, then tests live torch contact and smoke."""
import os
import harness
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
harness.CONTROLS="""
window.bluff=()=>{
 const a=herd.find(h=>h.def.mark==='pipe'&&h.root.visible)||herd.find(h=>h.root.visible&&!h.pred)
 const x=-253,z=8
 const plant=(q,x,z)=>q.set(x,terrain(x,z),z)
 const tick=n=>{while(n-->0)motion(1/60)}
 S.lore.finished=3;S.lore.xp=938;S.run=6
 bond(a);Object.assign(cargo.kit(a).pack.bag,{resin:1,leather:1,flint:1})
 for(const [x,z] of [[-152,14],[-202,-13]]){
  plant(pos,x,z);plant(a.root.position,x,z-6)
  tick(30)
 }
 plant(pos,x,z-1.08);p.yaw=0;pitch=-.29
 plant(a.root.position,x,z-6)
 S.tool='hands';S.torch=true;S.lit=true;S.follow=false
 const rec=['fire',x,z,0];S.built.push(rec);build(rec)
 tick(36)
 const idle=!!S.lore.trail?.lit,high=lamp.position.y-terrain(x,z)
 brandish.input('mousedown',{button:0})
 brandish.input('mousemove',{movementX:0,movementY:178})
 tick(40);brandish.input('mouseup',{button:0})
 const low=lamp.position.y-terrain(x,z)
 tick(30)
 const walk=S.lore.trail,load=cargo.kit(a).load
 renderer.setSize(240,150)
 render()
 return {idle,walk,load,high,low,lit:S.lit,msg,plume:world.children.some(o=>o.geometry?.instanceCount===36)}
}
return
"""
def route(r):
    if urlsplit(r.request.url).path.endswith("/survive.js"):
        src=(harness.DIST/'survive.js').read_text()
        # Defer the expensive renderer until after the simulation probe.
        src=src.replace("scan();ui.title();render()","scan();ui.title()")
        return r.fulfill(content_type="text/javascript",body=src.replace("/* tests */",harness.CONTROLS))
    return harness.serve(r)
if __name__=="__main__":
    with sync_playwright() as pw:
        with pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"),args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage']) as browser:
            page=browser.new_page(viewport=dict(width=960,height=640))
            errors=[]
            def error(e):
                print(e,flush=True)
                errors.append(str(e))
            page.on('pageerror',error)
            page.on('console',lambda e:error(e.text) if e.type=='error' else None)
            page.route("**/*",route)
            page.goto('https://unit.test/index.html?test=shore&ecology=15',wait_until='domcontentloaded',timeout=135000)
            print("Loaded",flush=True)
            page.wait_for_function('!!window.bluff',timeout=135000)
            print("Ready",flush=True)
            page.evaluate("document.querySelector('#land').click()")
            res=page.evaluate('bluff()')
            page.wait_for_timeout(450)
            print(res)
            print('Errors',errors[:3])
            assert res['walk']['lit'] and res['plume'] and not res['load'] and not res['idle']
            assert not errors
