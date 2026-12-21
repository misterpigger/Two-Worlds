"""Integration with the real island & 60Hz movement, on desktop and touch.

No network, no save mutation outside isolated Playwright contexts. Render checks
run independently of this deterministic simulation fixture.
"""
import os
from playwright.sync_api import sync_playwright
import harness

JS = """
window.pilot={ S,p,terrain,flightline,requires,craft,
  run(count){while(count-->0&&!book&&!dead)motion(1/60);return this.read()},
  read(){return {mode:flightline.a.mode,glass:flightline.glass,windows:S.windows,
    x:pos.x,y:pos.y,z:pos.z,hp:p.hp,book,bank:flightline.a.bank,fall:flightline.a.rise,
    clearance:pos.y-terrain(pos.x,pos.z),crossings:S.crossings,dead}},
  async outposts(){
    const {workshop,processBatch,loadBatch}=await import('./frontier.js')
    const {campTask,camps,homecoming}=await import('./whitewake.js')
    S.skin=true
    S.lore.trail={lit:true,age:S.age,fire:[-250,0]}
    S.run=8
    if(homecoming(S,0))return false
    for(const {x,z,needs,id} of camps){
      if(campTask(S,workshop).x!==x)return false
      function place(k,u,v,range){
        for(let i=0;i<600;i++){
          const r=range*Math.sqrt(i/600),a=i*2.4
          const X=u+r*Math.cos(a),Z=v+r*Math.sin(a)
          if(yard.check(k,X,Z,0).reason)continue
          const record=[k,X,Z,0,null,{}]
          S.built.push(record)
          build(record)
          return record
        }
        throw Error('No '+k+' site at '+id)
      }
      const box=place('chest',x,z,14)
      place('shelter',box[1],box[2],7.9)
      place('fire',box[1],box[2],7.9)
      if(workshop(S,box)?.d.id!==id||processBatch(S,box))return false
      for(const [k,n] of Object.entries(needs))if(k!=='arrow')S.bag[k]=n
      loadBatch(S,box)
      if(!processBatch(S,box))return false
      if(box[5].arrow>=6)S.bag.arrow=box[5].arrow
    }
    return S.whitewake.coated&&!S.whitewake.home
  },
  travel(){
    if(!requires('spyglass')||!requires('chute')||!requires('wingsuit'))return false
    S.lore.xp=578
    Object.assign(S.bag,{flint:4,wood:2,hide:2,leather:8,frond:14})
    if(!can('spyglass')||!can('chute')||can('wingsuit'))return false
    for(const k of ['spyglass','chute','wingsuit']){
      if(!can(k))return false
      craft(k)
      if(!S[k])return false
      closeBook()
    }
    return S.bag.leather===0&&S.bag.frond===0&&S.bag.flint===0&&S.bag.hide===0
  },
  hike(x,z,yaw,count){
    pos.set(x,terrain(x,z),z);p.yaw=yaw;p.vel.setScalar(0)
    resumeFooting(p);this.run(20)
    input.keys.KeyW=true
    const here=this.run(count)
    input.keys.KeyW=false
    return here
  }
}
return
"""

def serve(r):
    if r.request.url.split('?')[0].endswith('survive.js'):
        src=(harness.DIST/'survive.js').read_text()
        src=src.replace('scan();ui.title();render()','scan();ui.title()')
        return r.fulfill(content_type='text/javascript',body=src.replace('/* tests */',JS))
    harness.serve(r)

def check(browser,touch):
    page=browser.new_page(viewport=dict(width=840,height=458),has_touch=touch,is_mobile=touch)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.route('**/*',serve)
    url='https://unit.test/index.html?'+('run=soar' if touch else 'test=shore&ecology=15')
    page.goto(url,wait_until='domcontentloaded',timeout=140000)
    page.wait_for_function('!!window.pilot',timeout=140000)
    ev=page.evaluate
    ev("document.getElementById('land').click();pilot.run(8)")
    def step(n): return ev('pilot.run('+str(n)+')')
    def key(code):
        if touch:
            page.wait_for_timeout(190)
            page.locator('#touchActions [data-bind="'+code+'"]').tap(timeout=4000)
        else:
            page.keyboard.press(code)
    if touch:
        key('Space')
        assert step(80)['mode']=='wing'
        key('Chute')
        assert step(15)['mode']=='chute'
        key('KeyR')
        assert step(25)['mode']=='ground'
        assert ev('!localStorage.getItem("field-four-"+location.search)')
    else:
        assert ev('pilot.travel()')
        assert ev('pilot.outposts()')
        seam=ev('pilot.hike(-266,0,-Math.PI/2,360)')
        print('Bluff to Divide',seam,flush=True)
        assert seam['x']<-273 and seam['hp']>75
        ev('pilot.hike(-1696,0,Math.PI/2,0)')
        page.keyboard.down('n')
        assert step(30)['glass']
        page.keyboard.up('n')
        assert not step(1)['glass']
        key('Space')
        a=step(2540)
        print('Gate transit',a,flush=True)
        assert a['mode']=='wing' and a['windows']==['The High Window','Horn Gate']
        assert 14<a['clearance']<70
        key('p')
        assert step(110)['mode']=='chute'
        q=step(1400)
        assert q['mode']=='ground' and q['hp']>90 and q['crossings']==1
        print("Meadow",q,ev("pilot.S.whitewake"))
        assert ev('JSON.parse(localStorage.getItem("field-four-"+location.search)).whitewake.home.seconds>0')
        assert ev('JSON.parse(localStorage.getItem("field-four-"+location.search)).crossings===1')
        ev('pilot.hike(-1696,0,Math.PI/2,0)')
        key('Space')
        step(280)
        page.keyboard.down('d')
        assert step(37)['bank']<-.65
        page.keyboard.up('d')
        key('Space')
        assert step(8)['mode']=='free'
        key('Space')
        assert step(12)['mode']=='wing'
        key('p')
        q=step(1760)
        print('Bank, fold, reopen, bail',q,flush=True)
        assert not q['dead'] and q['mode']=='ground' and abs(q['clearance'])<.2
    assert not errors,errors
    page.close()
    print('Passed', 'touch' if touch else 'desktop',flush=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        with pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'),args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage']) as browser:
            check(browser,True)
            check(browser,False)
