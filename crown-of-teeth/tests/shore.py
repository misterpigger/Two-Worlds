"""Chrome regression run. Requires Python Playwright and CHROME_PATH or installed Chrome.
Run from anywhere with python tests/shore.py [pickup|workshop|grip|survival|gait|field|interior|wall|bond|mounts|riding|jobs|escape|glide|knuckles|release|tissue|point|brace|shaft|carry|jaws|mauling|canopy|grade|trail|dismount|companion|pivot]. Survival, wall and bond runs start empty. The mounts scenario uses a gear fixture. Render selected frames.
"""
import base64
import json
import os
import sys
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright

HERE=Path(__file__).resolve().parent
DIST=HERE.parent/'dist'
def test(path='survival'):
    with sync_playwright() as pw:
        engine={'executable_path':os.environ['CHROME_PATH']} if 'CHROME_PATH' in os.environ else {'channel':'chrome'}
        with pw.chromium.launch(**engine,args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage']) as chrome:
            page=chrome.new_page(viewport={'width':800,'height':500})
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:errors.append(m.text[:400]) if 'Shader Error' in m.text else None)
            def asset(r):
                f=(DIST/unquote(urlsplit(r.request.url).path).lstrip('/')).resolve()
                if not f.is_file() or not f.is_relative_to(DIST):return r.abort()
                if f.name=='survive.js':
                    code=f.read_text().replace('/* tests */',(HERE/'controls.js').read_text())
                    return r.fulfill(content_type='text/javascript',body=code)
                r.fulfill(path=f)
            page.route('**/*',asset)
            def load(query=''):
                page.goto('https://unit.test/index.html'+query,wait_until='domcontentloaded',timeout=120000)
                page.wait_for_function('!!window.D',timeout=120000)
                page.locator('#land').click(timeout=90000)
            def run(src):
                return page.evaluate('()=>{const {take,tap,step,walk,hit,make,turn,info,trees,items,S,herd}=D;'+src+'}')
            def check():
                state=run('return info()')
                print(json.dumps(state),flush=True)
                assert not state['dead'] and not state['book'] and not errors,errors
                return float(state['age'])
            def capture(name):
                if dest:=os.environ.get('SHOTS'):
                    data=page.evaluate('D.shot()')
                    (Path(dest)/(name+'.jpg')).write_bytes(base64.b64decode(data.split(',')[1]))
            def wait(hour):
                for _ in range(32):
                    age=check()
                    if age>=hour:return
                    run('step('+str(min(3500,int((hour-age)*3600)+4))+')')
                raise AssertionError('Time did not advance')
            if path=='pickup':
                load('?test=shore&ecology=15&run=workshop')
                run('''tap("KeyP");step(4);tap("Digit1");step(6);
                    if(S.tool!=="axe")throw Error("axe")
                    tap("Digit0");step(3)
                    if(S.tool!=="hands"||S.lit)throw Error("stow axe")
                    tap("Digit7");step(10);if(!S.lit)throw Error("torch")
                    tap("Digit0");step(5);if(S.lit||S.tool!=="hands")throw Error("stow torch")
                    tap("KeyZ");step(4);if(S.tool!=="axe")throw Error("redraw")
                    tap("KeyZ");step(5);if(S.tool!=="hands")throw Error("stow")
                    S.eyes=true;D.mouse("mousemove",0,1600);turn(0);step(8);D.key("KeyE");step(42)''')
                for mode in ('eyes','wide','high','close'):
                    dot=run('''S.eyes="MODE"==="eyes";S.view=S.eyes?"close":"MODE";D.render()
                        const d=D.camera.getWorldDirection(D.p.pos.clone())
                        if(!D.hands.held)throw Error("missing reach")
                        return d.z*Math.cos(D.p.yaw)+d.x*Math.sin(D.p.yaw)'''.replace('MODE',mode))
                    assert dot>.04,(mode,dot)
                    capture('pickup-'+mode)
                assert run('''for(let i=0;i<12;i++){D.mouse("mousemove",0,-16);step(2)}
                    step(12);D.key("KeyE",false);step(90);return S.bag.stone===5&&!D.hands.held''')
                check()
                return
            if path=='grip':
                load('?test=shore&ecology=15&run=workshop')
                result=page.evaluate("""async()=>{
                 const {p,S,key,step,tap,scene,mouse,camera,renderer}=D
                 const {palmPoint}=await import('./wrist.js')
                 const report={}
                 function equip(id){
                  const el=document.getElementById('topic22')
                  el.value=id
                  el.dispatchEvent(new Event('change'))
                  tap('KeyP');step(116)
                  if(!S.eyes||S.tool!==id)throw Error('wrong tool '+id)
                 }
                 for(const id of ['axe','pick','spear','bow']){
                  equip(id)
                  const b=p.bones
                  const palm=()=>palmPoint(b[id==='bow'||id==='spear'?'LeftHand':'RightHand'],id==='bow'||id==='spear'?-1:1,true)
                  const {H,axis}=p.sword
                  const gap=()=>palm().sub(H).cross(axis).length()
                  const draw=renderer.render;renderer.render=()=>{};D.render();renderer.render=draw
                  camera.updateMatrixWorld()
                  const q=palm().project(camera)
                  const offset=id==='bow'?0:gap()
                  report[id]=[+offset.toFixed(5),q.x,q.y,p.offW]
                  if(offset>.008||!Number.isFinite(q.x+q.y)||Math.abs(q.x)>1||Math.abs(q.y)>1.05)throw Error('out of reach '+JSON.stringify(report))
                  if(id==='bow'){
                   mouse('mousedown')
                   let max=0
                   for(let i=0;i<60;i++){
                    step(1)
                    const g=scene.getObjectByName('Field kit · grip')
                    max=Math.max(max,g.getWorldPosition(p.pos.clone()).distanceTo(palm()))
                   }
                   if(max>.003)throw Error('separated bow '+max)
                   mouse('mouseup');step(25)
                   report.draw=max
                  }
                  tap('KeyP')
                 }
                 equip('spear')
                 key('KeyQ');step(36)
                 if(!p.throwHold)throw Error('no overarm')
                 key('KeyQ',false);step(110)
                 if(!S.cast.spear)throw Error('no thrown spear')
                 return report
                }""")
                print(result,flush=True)
                check()
                return
            if path=='workshop':
                load('?test=shore&ecology=15&run=workshop')
                result=page.evaluate("""async()=>{
                    const {subjects}=await import('./trials22.js')
                    const {variant}=await import('./choices.js')
                    const box=id=>document.getElementById(id)
                    const set=(id,v)=>{const a=box(id);a.value=v;a.dispatchEvent(new Event('change'))}
                    const take=i=>document.querySelector('[data-take="'+i+'"]')
                    if(new Set(subjects.map(x=>x.id)).size!==subjects.length)throw Error('subject collision')
                    for(const o of subjects){
                        set('group22',o.section);set('topic22',o.id)
                        if(o.options.length!==4||new Set(o.options).size!==4)throw Error(o.id)
                        for(let n=0;n<4;n++){
                            take(n).click()
                            if(variant(o.id)!==n||take(n).getAttribute('aria-pressed')!=='true')throw Error(o.id)
                        }
                    }
                    set('group22','Tools & weapons')
                    box('examine22').click();D.render()
                    box('scale22').click();D.render()
                    box('examine22').click()
                    box('marks22').children[8].click()
                    const result=JSON.parse(localStorage['shore-review-25'])
                    D.tap('KeyP');D.tap('BracketRight');D.step(6)
                    return [subjects.length,result.ratings.axe3,variant('axe'),D.info().book]
                }""")
                assert result[0]>=94 and result[1:]==[8,0,False],result
                check()
                return
            if path=='grade':
                load('?test=shore')
                state=run("""const {key,mouse,render,p,renderer,camera,terrain}=D
                 step(33)
                 const a=herd.find(a=>a.big),q=p.pos,center=a.root.position,draw=renderer.render
                 let zoomOut=0,heading=0
                 // Run the real camera update without rasterizing 384 times.
                 renderer.render=()=>{}
                 try{
                  for(const view of ['close','wide','high']){
                   S.view=view
                   for(let i=0;i<64;i++){
                    mouse('mousemove',37,0);step(2)
                    const original=center.clone()
                    a.root.visible=true;center.set(-30,2,20);render()
                    const base=camera.position.distanceTo(q)
                    center.set(q.x+3,terrain(q.x+3,q.z),q.z);render()
                    const d=camera.getWorldDirection(q.clone()),yaw=Math.atan2(d.x,d.z)
                    heading=Math.max(heading,Math.abs(Math.atan2(Math.sin(p.yaw-yaw),Math.cos(p.yaw-yaw))))
                    zoomOut=Math.max(zoomOut,camera.position.distanceTo(q)-base)
                    center.copy(original)
                   }
                  }
                 }finally{renderer.render=draw}
                 // Isolate an uninterrupted ascent on the inland ridge.
                 q.set(-28,terrain(-28,-24),-24);p.yaw=0;p.vel.setScalar(0);p.vy=0
                 for(const b of herd)if(b.root.position.distanceTo(q)<9){
                   const t=b.root.position
                   t.x+=12;t.y=terrain(t.x,t.z);b.home.copy(t);b.trialRest=300
                 }
                 p.root.position.copy(q);p.duel.grounded=false;step(25)
                 key('KeyW');key('ShiftLeft')
                 let gap=0,height=0,jerk=0,rise=q.y
                 for(let i=0;i<90;i++){
                  step(1)
                  const hip=p.bones.Hips.getWorldPosition(q.clone()).y-q.y
                  if(i>=24){
                   jerk=Math.max(jerk,Math.abs(hip-height))
                   for(const [index,name] of ['LeftFoot','RightFoot'].entries()){
                    const foot=p.duel.feet[index]
                    if(foot.phase===1)gap=Math.max(gap,foot.p.distanceTo(p.bones[name].getWorldPosition(q.clone())))
                   }
                  }
                  height=hip
                 }
                 key('KeyW',false);key('ShiftLeft',false)
                 return {heading,zoomOut,gap,jerk,rise:q.y-rise}""")
                print(state,flush=True)
                assert state['heading']<.001 and state['zoomOut']<.001
                assert state['rise']>.4 and state['gap']<.2 and state['jerk']<.065
                check()
                return
            if path=='dismount':
                load('?test=rex&run=timber')
                run("step(33);D.key('KeyI');D.mouse('mousemove',0,70);D.key('KeyI',false)")
                assert run("return !S.follow && !!D.social.riding")
                run("tap('KeyJ');step(32)")
                assert run("const q=D.p.pos;return !D.social.riding && !!D.social.perch && q.y>D.terrain(q.x,q.z)+2.5")
                capture('standing')
                run("D.key('KeyA');step(8);D.key('KeyA',false);step(85)")
                check()
                assert run("const q=D.p.pos;return !D.social.perch && !D.social.riding && Math.abs(q.y-D.terrain(q.x,q.z))<.1")
                return
            if path=='companion':
                load('?test=shore&ecology=15')
                run("""step(40);const a=herd[2];a.trialRest=300
                 a.yaw=a.root.rotation.y=1.57;a.root.position.set(.03,D.terrain(0,-6.83),-6.83);a.home.copy(a.root.position);step(15)""")
                for side in [0,2]:
                    health=run('return herd[2].hp')
                    run(f"D.mouse('mousedown',0,0,{side});D.mouse('mouseup',0,0,{side});step(3)")
                    assert run('return herd[2].hp')==health
                    state=run("""const a=herd[2];let crossed=0
                      for(let i=0;i<14;i++){
                       step(1)
                       for(const side of ['Left','Right']){
                        const point=k=>D.p.bones[side+k].getWorldPosition(D.p.pos.clone())
                        if(D.trace(a,point('Arm'),point('Hand')))crossed++
                       }
                      }
                      return [a.hp,crossed,info().msg]""")
                    print(state,flush=True)
                    assert 0<state[0]<health and not state[1]
                    run('step(14)')
                run("""const a=herd[2];a.trialRest=0;D.trained(2,0,-6);S.saddle=true;D.social.saddle(a);
                    Object.assign(S.bag,{wood:26,frond:5,stone:3,fruit:2,hide:1});step(3);tap('KeyI')""")
                def select(css):
                    page.locator(css).click(timeout=5000)
                select('[data-order="Wait"]')
                select('[data-order="Passive"]')
                select('#amount')
                select('[data-goods=wood][data-put=true]')
                assert run("return S.bag.wood===9&&!S.follow&&Object.values(S.trained)[0].stance==='Passive'")
                if dest:=os.environ.get('SHOTS'):page.screenshot(path=dest+'/packs.jpg')
                select('[data-goods=wood][data-put=false]')
                select('[data-order="Come"]')
                select('[data-order="Guard"]')
                assert run("return S.bag.wood===26&&S.follow")
                run("tap('KeyI');tap('KeyJ');step(8);tap('KeyI');tap('KeyI');step(5)")
                assert run("return D.social.riding?.id===2")
                run("tap('KeyJ');step(10);S.age=22;make('torch');step(10)")
                assert run("return S.lit&&S.torch&&S.bag.frond===3&&S.bag.wood===25")
                capture('torch')
                check()
                return
            if path=='canopy':
                for mount in ('rex&run=timber','ride&ride=c&run=timber'):
                    for sprint in (False,True):
                        load('?test='+mount)
                        state=run("""const {p,social,terrain,key}=D,a=social.riding,o=trees[0]
                        const z=o.z-9.7
                        for(const b of herd)if(a!==b)b.root.visible=false
                        a.root.position.set(o.x,terrain(o.x,z),z)
                        p.yaw=a.yaw=a.root.rotation.y=0
                        a.speed=0;step(31)
                        tap('KeyJ'); step(4)
                        if(social.riding)throw Error('dismount')
                        tap('KeyJ');step(4)
                        if(social.riding!==a)throw Error('mount')
                        key("ShiftLeft","""+str(sprint).lower()+""");key("KeyW")
                        const seen=new Set()
                        let first=0,flex=0,peak=0;const sprint="""+str(sprint).lower()+"""
                        for(let i=0;i<(sprint?470:340);i++){
                          step(1);seen.add(o.kind);flex=Math.max(flex,Math.hypot(o.bx||0,o.bz||0));peak=Math.max(peak,a.speed)
                          if(o.kind==='falling'&&!first)first=i
                          if(o.kind==="felled")break
                        }
                        key("KeyW",false);key("ShiftLeft",false)
                        return [Array.from(seen),a.def.ref,items.filter(x=>x.trunk===o&&x.kind==="log").length,first,a.root.position.z,flex,peak]""")
                        print(state,flush=True)
                        if sprint:
                            assert state[0]==['palm','falling','felled'] and state[2]==3
                        else:
                            assert state[0]==['palm'] and state[2]==0 and state[5]>.02
                        check()
                return
            if path=='pivot':
                load('?test=shore&ecology=15')
                state=run('''const {key,mouse,p}=D
                    S.spear=true;tap("Digit2");step(37);key("KeyW");key("ShiftLeft");mouse("mousedown")
                    const {Neck,Head}=p.bones
                    const rest=Neck.quaternion.clone().fromArray(Neck.userData.bq).multiply(Head.quaternion.clone().fromArray(Head.userData.bq))
                    let peak=0
                    for(let i=0;i<140;i++){
                     mouse("mousemove",i%20<10?146:-146,i%20<10?3:-3);step(1)
                     peak=Math.max(peak,Neck.quaternion.clone().multiply(Head.quaternion).angleTo(rest))
                    }
                    mouse("mouseup");key("KeyW",false);key("ShiftLeft",false)
                    return [peak,S.tool,herd.map(a=>a.def.ref)]''')
                print(state,flush=True)
                assert state[0]<1.26 and state[1]=='spear' and len(set(state[2]))==9
                capture('pivot')
                check()
                return
            if path=='escape':
                load('?test=observe&animal=1')
                assert run('''const {p,terrain}=D,a=herd[2],q=a.root.position
                    step(12);a.trialRest=0;a.yaw=a.root.rotation.y=1.42
                    p.pos.set(q.x-1.6,terrain(q.x-1.6,q.z),q.z)
                    p.root.position.copy(p.pos);turn(1.42)
                    step(60)
                    return a.sprint>.8 && a.legs.some(l=>l.loaded&&!l.front)''')
                capture('burst')
                assert run('step(128);return herd[2].sprint<.1')
                check()
                return
            if path=='shaft':
                load('?test=shore')
                state=run('''const {p,terrain,mouse}=D
                    const a=herd[2],q=a.root.position
                    q.set(p.pos.x,terrain(p.pos.x,p.pos.z+3.4),p.pos.z+3.4)
                    a.home.copy(q);a.yaw=a.root.rotation.y=Math.PI/2;a.trialRest=500;a.speed=0
                    S.bow=true;S.bag.arrow=1;S.sleepAmmo=false;tap('Digit4')
                    step(63);mouse("mousedown");step(58);mouse("mouseup");step(22)
                    const shaft=items.find(o=>o.kind==='shaft')
                    return [a.hp,shaft?.bound,!!shaft?.follow,S.bag.arrow,info()]''')
                print(state,flush=True)
                assert 0<state[0]<51 and state[1:4]==[True,True,0] and run('return !herd[2].cuts?.length')
                state=run('''const a=herd[2],o=items.find(o=>o.kind==='shaft')
                    a.sleep=40;step(5);walk(o.x,o.z-.57);turn(0);step(8)
                    let kind=D.near();take();step(30)
                    return [kind,o.gone,S.bag.arrow,S.shafts.length,info()]''')
                print(state,flush=True)
                assert state[:4]==['shaft',True,1,0]
                check()
                return
            if path=='knuckles':
                load('?test=shore')
                assert run("""step(30);D.mouse('mousedown');step(14)
                    return D.fists.busy&&!D.hands.busy&&!S.bag.stone&&D.near()==='stone' """)
                assert run("""D.mouse('mouseup');step(16);tap('KeyG');step(32)
                    return D.fists.open&&!D.fists.held&&!D.hands.busy""")
                assert run("""D.mouse('mousedown');step(18);D.mouse('mouseup');step(24)
                    return !D.fists.held&&!D.hands.busy&&!S.bag.stone""")
                assert run("""D.mouse('mousedown');step(60);D.mouse('mousemove',0,-128);D.mouse('mouseup');step(74)
                    return D.fists.held?.kind==='stone'&&!S.bag.stone""")
                assert run("""const o=D.fists.held;tap('KeyB');tap('KeyB');step(13)
                    tap('KeyX');step(22);const left=D.fists.buttonName;tap('KeyX');step(22)
                    return left==='right'&&D.fists.held===o&&D.fists.buttonName==='left'""")
                assert run("""D.mouse('mousedown');step(18);D.mouse('mousemove',131,-9);step(17)
                    D.mouse('mouseup');step(22);tap('KeyE');step(22)
                    return S.bag.stone===2&&!D.fists.held""")
                assert run("""walk(1.42,-6.27);turn(.37);step(17);tap('KeyG');
                    D.mouse('mousedown',0,0,2);step(55);D.mouse('mousemove',0,-130);D.mouse('mouseup',0,0,2);step(110)
                    return D.fists.held?.kind==='wood'&&D.fists.buttonName==='right'&&!S.bag.wood""")
                capture('driftwood')
                assert run("""const o=D.fists.held;D.mouse('mousedown',0,0,2);step(14)
                    D.mouse('mousemove',-175,9);step(4);tap('KeyG');D.mouse('mouseup',0,0,2);step(145)
                    return !o.gone&&!o.inHand&&!S.bag.wood&&!D.fists.held&&Math.abs(D.terrain(o.x,o.z)-o.root.position.y)<.06""")
                check()
                return
            if path=='brace':
                load('?test=shore')
                assert run("""step(33)
                    const a=herd[2],p=D.p,q=a.root.position
                    q.set(p.pos.x,D.terrain(p.pos.x,p.pos.z+6),p.pos.z+6)
                    a.yaw=a.root.rotation.y=Math.PI;a.home.copy(q);a.trialRest=500;a.speed=0;a.hp=200
                    S.spear=true;tap('Digit2');step(52)
                    D.key('AltLeft');step(65);const wait=a.hp
                    for(let i=0;i<83&&a.hp===wait;i++){q.z-=.051;a.speed=3;step(1)}
                    D.key('AltLeft',false)
                    return wait===200&&a.hp<wait""")
                check()
                return
            if path=='tissue':
                load('?test=shore')
                state=run("""const a=herd[2];step(12)
                    const results=[]
                    for(const force of [6,10,14]){
                        const from=a.body.localToWorld(a.heart.clone().add(D.p.pos.clone().set(4,0,0)))
                        const to=a.body.localToWorld(a.heart.clone())
                        results.push(D.injury(a,D.trace(a,from,to),'crush',force,items).stage)
                        a.animate(1/60,1)
                    }
                    D.save()
                    return [results,a.hp,a.wounds.length,a.cuts?.length]""")
                print('fresh',state,flush=True)
                assert state[0]==['hide','muscle','exposed bone'] and state[2:]==[1,1]
                load('?test=shore')
                restored=run("""const a=herd[2];return [a.hp,a.wounds?.length,a.cuts?.length,a.cuts?.[0].exposed]""")
                print('restored',restored,flush=True)
                assert restored==[state[1],1,1,True]
                assert run("""const a=herd[2],hp=a.hp;S.age+=24;step(5)
                    return a.hp>hp&&a.hp<a.maxHealth&&!a.cuts[0].exposed""")
                assert run("""const a=herd[2];S.age+=96;step(4);D.save()
                    return a.hp===a.maxHealth&&!a.cuts&&!a.wounds.length&&!S.injuries[2]""")
                check()
                return
            if path=='release':
                load('?test=shore')
                assert run("""const {key,mouse}=D
                    step(33);S.spear=true;tap('Digit2');step(50)
                    mouse('mousedown');mouse('mousemove',-90,-80);step(13);key('KeyQ')
                    mouse('mousemove',145,88);step(3);key('KeyQ',false);mouse('mouseup');step(112)
                    return !S.spear&&S.tool==='hands'&&S.cast.spear&&items.filter(o=>o.gear==='spear').length===1""")
                assert run("""const o=items.find(o=>o.gear==='spear')
                    walk(o.x,o.z-.63);turn(0);step(16);take()
                    return S.spear&&!S.cast.spear&&!items.includes(o)""")
                assert run("""const {p,terrain}=D,a=herd[2],q=a.root.position
                    q.set(p.pos.x,terrain(p.pos.x,p.pos.z+1.32),p.pos.z+1.32)
                    a.home.copy(q);a.yaw=a.root.rotation.y=Math.PI/2;a.trialRest=500;a.speed=0;a.hp=200
                    step(13);tap('KeyF');step(28);const h=a.hp;step(35)
                    return h<200&&h===a.hp""")
                check()
                return
            if path=='point':
                load('?test=shore')
                assert run("""const a=herd[2],p=D.p;step(32);S.spear=true;tap('Digit2');step(42)
                    a.root.position.set(p.pos.x,p.pos.y,p.pos.z+2.42);a.yaw=a.root.rotation.y=Math.PI/2
                    a.trialRest=500;a.home.copy(a.root.position);step(25)
                    const h=a.hp;D.mouse('mousedown');step(15);D.mouse('mouseup')
                    if(a.hp!==h)return false
                    D.key('AltLeft');step(12);D.key('AltLeft',false)
                    return a.hp<h&&p.ctrl.z>.58""")
                assert run("""step(48);const u=D.p.ctrl.z, x=D.p.ctrl.x
                    dispatchEvent(new WheelEvent('wheel',{deltaY:-120}));step(6)
                    D.mouse('mousedown',0,0,2);D.mouse('mousemove',75,18);D.mouse('mouseup',0,0,2)
                    return D.p.ctrl.z>u+.1&&Math.abs(D.p.ctrl.x-x)<.01&&Math.abs(D.p.yaw)>.08""")
                check()
                return
            if path=='carry':
                load('?test=rex&run=lift')
                result=run("""const a=herd[6],b=herd[2]
                    step(49);D.mouse('mousedown');step(23);D.mouse('mousemove',-34,-312)
                    step(50)
                    const z=b.root.position.z
                    D.key('KeyS')
                    let left=0,right=0,roll=0,lean=0,drive=0
                    for(let i=0;i<99;i++){
                        step(1)
                        if(!b.fight||b.legs.some(l=>l.loaded))throw Error('Airborne foot took load')
                        const dz=b.legs[0].foot.position.z-b.legs[1].foot.position.z
                        left=Math.min(left,dz);right=Math.max(right,dz)
                        roll=Math.max(roll,b.fight.bank);lean=Math.min(lean,b.fight.bank)
                        drive=Math.max(drive,Math.abs(a.control.tug))
                    }
                    if(!(left<-.2&&right>.2&&roll-lean>.078&&drive>.003))
                        throw Error('Suspended struggle lost motion '+[left,right,lean,roll,drive])
                    D.key('KeyS',false);step(28)
                    if(z-b.root.position.z<.49)throw Error('Grip did not travel with the mount')
                    const lift=b.haul?.h,held=D.teeth.engaged,feet=b.legs.some(l=>l.loaded)
                    D.mouse('mouseup');step(4);const falling=b.haul?.h
                    let absorbed=0
                    for(let i=0;i<65;i++){
                        step(1)
                        if(!b.haul)absorbed=Math.max(absorbed,b.fight?.dip||0)
                    }
                    if(!(absorbed>.085&&absorbed<=.25))throw Error('No landing compression '+absorbed)
                    const landed=!b.haul&&!D.teeth.engaged&&b.hp>0
                    tap('KeyJ');let grazing=false
                    for(let i=0;i<240;i++){step(1);grazing ||= !!(a.grazing||a.browse)}
                    return [b.def.ref,lift,held,feet,falling,landed,grazing]""")
                print(result,flush=True)
                assert result[0]=='Deinonychus' and result[1]>1.2 and result[2:4]==[True,False]
                assert 0<result[4]<result[1] and result[5:]==[True,False]
                check()
                load('?test=rex')
                result=run("""const a=herd[6],b=herd[2]
                    step(49);D.mouse('mousedown');step(23)
                    const before=b.root.position.clone()
                    D.key('KeyS')
                    let resistance=0,slip=0,plants=0
                    for(let i=0;i<91;i++){
                        step(1)
                        if(!b.grapple||b.haul)throw Error('Lost heavy grip')
                        resistance=Math.max(resistance,b.grapple.load)
                        for(const l of b.legs)if(l.loaded){
                            const pt=l.foot.getWorldPosition(b.root.position.clone())
                            slip=Math.max(slip,Math.hypot(pt.x-l.plant.x,pt.z-l.plant.z))
                            plants++
                        }
                    }
                    if(!(resistance>.2&&plants>=150&&slip<.015))
                        throw Error('Lost planted support '+[resistance,plants,slip])
                    D.key('KeyS',false)
                    const drag=before.z-b.root.position.z,held=D.teeth.engaged
                    D.mouse('mousemove',0,-209);step(16)
                    const height=b.root.position.y-D.terrain(b.root.position.x,b.root.position.z)
                    D.mouse('mouseup');step(4)
                    return [b.def.ref,drag,held,height,!!b.haul,D.teeth.engaged]""")
                print(result,flush=True)
                assert result[0]=='Parasaurolophus' and result[1]>.32 and result[2]
                assert result[3:] == [0,False,False]
                check()
                return
            if path=='jaws':
                load('?test=rex')
                assert run("""step(33);D.mouse('mousemove',230,-210);step(31)
                    return herd[6].control.x<-.8&&herd[6].control.gape>.7&&herd[2].hp===51""")
                assert run("""D.mouse('mousedown');D.mouse('mouseup');step(72);return herd[2].hp===51""")
                check()
                assert run("""D.mouse('mousedown');step(111)
                    return D.teeth.held&&herd[6].control.gape<.01&&herd[2].hp===51""")
                assert run("""D.mouse('mouseup');step(29);return herd[6].control.gape>.69""")
                for action in ('pull','resist','tap'):
                    load('?test=rex')
                    assert run("""step(49);D.mouse('mousedown');step(8)
                        return herd[2].hp>0&&herd[2].hp<51&&D.teeth.engaged""")
                    if action=='pull':
                        assert run("""step(16);D.mouse('mousemove',-131,-66);step(13)
                            return D.teeth.eating&&herd[2].cuts?.length===1""")
                        capture('pull')
                    if action=='tap':run("D.mouse('mouseup')")
                    print(action,run("step(110);return [herd[2].hp,info().msg,herd[6].control.gape]"))
                    if action!='tap':
                        # An unopposed hold lets a planted duckbill wrench free.
                        # Check the gape through swallowing, then full closure.
                        assert run("""const c=herd[6].control
                            for(let i=0;i<60&&D.teeth.eating;i++){
                              if(c.gape>.139)return false
                              step(1)
                            }
                            step(6)
                            return !D.teeth.eating&&D.teeth.held&&c.gape<.01""")
                    run("D.mouse('mouseup')")
                    assert run("""return !D.teeth.engaged&&!D.teeth.eating&&herd[2].hp>0&&!herd[2].fall""")
                    if action=='tap':assert run("return !herd[2].cuts?.length")
                    elif action=='resist':assert run("return !herd[2].cuts?.length&&herd[2].breakSide&&herd[2].hp<51&&info().msg.includes('broke free')")
                    else:assert run("const a=herd[2];return a.cuts?.length===1&&a.load<.7&&a.legs.some(l=>l.hurt>.3)")
                    check()
                return
            if path=='mauling':
                load('?test=hunt')
                state=run('''step(145);return step(820)''')
                print(state,flush=True)
                assert state['hp']<100 and not errors,errors
                capture('mauling')
                return
            if path=='glide':
                load('?test=flight&pass=c&v=11')
                assert run('''const {wings,key}=D
                    step(32);turn(.05);step(6);tap('KeyG');key('KeyW');key('Space')
                    let roll=0
                    for(let i=0;i<90;i++){
                     if(i===44)key('Space',false)
                     if(i>=32&&i<=57)turn(.05-(i-32)*.068)
                     if(i===69)key('KeyC')
                     if(i===78)key('KeyC',false)
                     step(4);roll=Math.max(roll,Math.abs(wings.bank))
                     if(i===55)D.shot()
                     if(!wings.air||i>28&&wings.speed<.5)return false
                    }
                    key('KeyW',false)
                    return roll>.48 && roll<1.1 && D.camera.matrixWorld.elements.every(Number.isFinite)''')
                capture('glide')
                assert run("tap('KeyG');step(465);return !D.wings.air")
                check()
                return
            if path=='riding':
                for mode,species,goal in [
                    ('a','Deinonychus',"herd.find(a=>a.def.ref==='Gallimimus').hp<37"),
                    ('b','Triceratops',"trees[0].kind==='falling'"),
                    ('c','Brachiosaurus',"S.bag.frond>=3&&S.bag.fruit>=4")]:
                    load('?test=ride&ride='+mode)
                    assert run("step(70);return D.social.riding?.def.ref")==species
                    capture('ride-'+mode)
                    assert run("D.mouse('mousedown');D.mouse('mouseup');step(65);return "+goal)
                    assert run("tap('KeyJ');step(2);return !D.social.riding")
                    assert run("tap('KeyJ');step(1);return D.social.riding?.def.ref")==species
                    check()
                return
            load()
            run('step(20)')
            if path=='interior':
                # Inspect real habitat positions at each migration. Isolate
                # traversal from wandering animals for the route checks.
                for age in [9,31,55]:
                    positions=run('S.age='+str(age)+';step(1);return herd.filter(a=>a.pred).map(a=>[a.def.ref,a.root.position.x,a.root.position.z])')
                    print('Hunting grounds',positions)
                    assert positions and all(x < -13 for _,x,z in positions)
                run("""S.age=9;step(1);S.pick=true;tap('Digit3')
                    for(const a of herd)a.root.visible=false
                    S.food=S.water=100
                    walk(-4.3,-11.65);walk(-11,-11.25);walk(-17,-11.43);walk(-22,-11.67)""")
                capture('crossing')
                run("""walk(-25,-12.6);walk(-27,-13.49);walk(-29,-12.25)
                    walk(-30.1,-11.98);turn(-Math.PI/2);step(32)""")
                assert run("return info().near==='vein'")
                capture('quarry')
                assert run("hit();return items.filter(x=>x.kind==='flint').length") == 3
                run("""D.p.pos.set(-5.3,D.terrain(-5.3,8),8);D.p.vel.setScalar(0)
                    turn(0);step(32);walk(-6.3,10);walk(-9.8,13)
                    walk(-15.15,16);walk(-17.96,19);walk(-18,24.7)""")
                assert run("return info().near==='vein'")
                capture('cave')
                check()
                return
            if path=='field':
                # Force unlocked input including the first mouse event after crafting.
                page.evaluate("document.exitPointerLock?.();HTMLElement.prototype.requestPointerLock=()=>Promise.reject(Error('unsupported'));void 0")
                page.wait_for_function('!document.pointerLockElement')
                def look():
                    assert run("""const before=D.p.yaw
                        D.renderer.domElement.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX:40}))
                        const delta=D.p.yaw-before;turn(0)
                        return Math.abs(delta+.108)<.00001""")
                look()
                spacing=run("""let gap=100
                    for(const a of herd)for(const b of herd)if(a!==b)gap=Math.min(gap,a.root.position.distanceTo(b.root.position))
                    return [gap,herd.map(a=>[a.type,...a.root.position.toArray().map(x=>+x.toFixed(2))])]""")
                print('Spawn separation',spacing)
                assert spacing[0]>6
                run("Object.assign(S.bag,{wood:7,stone:7,frond:5});tap('KeyB')")
                page.locator('[data-plan=axe]').click()
                for item in ['wood','stone','frond']:
                    page.locator('[data-fit='+item+']').click()
                assert run("return S.axe && S.bag.wood===6 && S.bag.stone===6 && S.bag.frond===4")
                run("tap('KeyB');step(28)")
                look()
                for tool,slot in [('axe','Digit1'),('pick','Digit3'),('spear','Digit2')]:
                    # A Threehorn turns to face a threat and holds its ground.
                    result=run("""const a=herd[3],p=D.p
                        S['"""+tool+"""']=true;tap('"""+slot+"""');turn(0);step(24)
                        a.sleep=0;a.hp=80;a.time=0;a.speed=0;a.warning=0;a.disengage=0;a.yaw=Math.PI*.5
                        a.root.position.set(p.pos.x-.12,p.pos.y,p.pos.z+1.48)
                        a.home.copy(a.root.position);step(3)
                        D.mouse('mousedown');step(16)
                        const wait=a.hp
                        D.mouse('mouseup');step(14);hit()
                        const result=[wait,a.hp,info(),a.root.position.toArray()]
                        a.root.position.set(-15,D.terrain(-15,11),11);a.home.copy(a.root.position)
                        return result""")
                    print(tool,result)
                    assert result[0]==80
                    assert result[1]<80,tool
                check()
                return
            if path=='gait':
                # Force a pivot, reverse it, accelerate, then come to rest.
                series=run("""
                    step(90);let rec=[];
                     for(let a of herd.filter(a=>a.legs)){
                     let count=0,both=0,minX=4,slide=0,maxLeap=0,prev=[],q=a.root.position;
                     for(let j=0;j<600;j++){
                     let dt=1/60,y=a.yaw+=dt*(j<190?0:j<330?1.13:j<465?-1.44:0),speed=j<70?0:j<465?(a.big?.9:1.7):j<545?(a.big?1.23:3.8):0;
                     q.x+=Math.sin(y)*dt*speed;q.z+=Math.cos(y)*dt*speed;q.y=D.terrain(q.x,q.z);a.root.rotation.y=y;
                     a.animate(dt,j*dt);
                     if(a.legs.length===4&&a.legs.every(b=>b.f<1))both++;
                     for(let b of a.legs){
                     minX=Math.min(minX,b.foot.position.x*b.sg);
                     if(prev[b.index]){
                     let m=prev[b.index],d=b.plant.distanceTo(m.pt); if(b.f===1&&m.f===1)slide=Math.max(slide,d);
                     if(m.f===1&&b.f<1)count++;maxLeap=Math.max(maxLeap,d);
                     }
                     prev[b.index]={pt:b.plant.clone(),f:b.f}
                     }}
                     rec.push([a.id,a.type,count,both,minX,slide,maxLeap].map(v=>typeof v==="number"?+v.toFixed(3):v))
                     }
                     return rec
                """)
                print(series)
                assert len(series)>=12 and not errors,errors
                for id,species,steps,air,clearance,slide,travel in series:
                    assert steps>10 and not air and clearance>0 and slide==0 and travel<.48,species
                return
            if path=='trail':
                run("step(90);D.shot()")
                before=run("return D.camera.position.distanceTo(D.p.pos)")
                run("for(let i=0;i<5;i++)D.renderer.domElement.dispatchEvent(new WheelEvent('wheel',{deltaY:-90,bubbles:true}));step(45);D.shot()")
                assert run("return D.camera.position.distanceTo(D.p.pos)") < before-.6
                run("step(180);D.key('KeyC');step(47)")
                assert run("return D.p.crouch && D.tracks.records.length>0")
                assert run('''const tr=D.tracks,rec=tr.records[tr.records.length-1]
                    const tag=tr.read(rec,rec.yaw)
                    if(!tag.includes('tracks'))return false
                    tr.tick(herd,10,true,D.p.pos)
                    return !tr.read(rec,rec.yaw)''')
                run("D.key('KeyC',false);take();step(35)")
                assert run("return S.bag.stone===2")
                check()
                return
            if path=='recovery':
                run("Object.assign(S.bag,{stone:7,wood:2,frond:1});walk(.1,-6);S.food=0;D.p.hp=.1;step(24)")
                assert run('return info().dead')
                with page.expect_navigation(wait_until='domcontentloaded',timeout=90000):
                    page.locator('#land').click()
                page.wait_for_function('!!window.D',timeout=90000)
                page.locator('#land').click(timeout=90000)
                run("step(40)")
                assert run("return S.bag.stone===4&&S.bag.wood===1&&S.pouches.length===1"),check()
                run("const o=S.pouches[0];walk(o.x,o.z-.6);turn(0);step(19);take()")
                assert run("return !S.pouches.length&&S.bag.stone===7&&S.bag.wood===2&&S.bag.frond===1"),check()
                check()
                return
            if path in ('test','shoreline') and os.environ.get('EYES'):
                run("if(!S.eyes)tap('KeyN');step(8)")
                assert run("return S.eyes")
            if path=='shoreline':
                # Fists no longer vacuum up loose resources. Deliberately reach to gather.
                run("D.mouse('mousedown');step(15);D.mouse('mouseup');step(25)")
                assert run("return S.bag.stone===0")
                run("take();step(20)")
                assert run("return S.bag.stone===2"),run("return info()")
                run("Object.assign(S.bag,{wood:4,frond:2,stone:3});make('pick');make('cup');walk(2.76,-5.14);turn(Math.PI/2);step(33)")
                print(run("hit();if(!S.seams?.basalt0?.drops.length)hit();step(42);return [info(),S.picked,S.seams]"))
                assert run("return S.seams.basalt0.stock>0 && S.seams.basalt0.drops.length>=1 && !S.bag.stone")
                run("take();step(20)")
                assert run("return S.bag.stone===2"),run("return info()")
                run("walk(.2,-6);walk(.1,1);walk(-5,2);walk(-8,2);turn(-Math.PI/2);step(18);tap('Digit5');step(90)")
                assert run("return S.sips===1"),run("return info()")
                run("walk(-4,2);tap('Digit5');step(12)")
                assert run("return S.sips===1")
                run("step(60);D.key('KeyC');step(80)")
                assert run("return S.sips===0&&S.water>68&&!D.p.prone"),run('return info()')
                check()
                return
            if path=='test':
                capture('start')
                print(run("""take();walk(1.7,-5.4);take();walk(-1.6,-6.45);take();return [S.tool,info()]"""))
                run("make('axe');make('cup');walk(-1.25,-6.92);turn(0);step(32);hit()")
                check();capture("notch2")
                run("for(let i=0;i<5&&trees[0].hp>0;i++)hit();step(132)")
                capture('timber2')
                for i in [0,2]:
                    print(run("let j=items.filter(o=>o.kind==='log')["+str(i)+"].joins[0];walk(j.x-1.23,j.z);turn(Math.PI/2);step(30);hit();hit();return [S.stumps,info()]"))
                run("for(let o of items.filter(o=>['frond','log'].includes(o.kind)&&o.stump||o.trunk)){walk(o.x,o.z);take();step(5)}")
                check()
                assert run("return S.bag.wood>=6 && S.stumps[0].joints.every(Boolean)"),run('return [info(),S.stumps]')
                run("make('weave');make('bow');make('arrow');turn(0);step(12)")
                assert run("return S.bow && S.bag.arrow>0")
                run("D.mouse('mousedown');step(64)")
                capture('archer')
                run("D.mouse('mouseup');step(55)")
                check()
                run("Object.assign(S.bag,{hide:6,flint:6,frond:7});make('vest');make('scute');step(3)")
                capture('armored')
                return
            if path=='bond':
                run("walk(-1.6,-9);take();step(12);walk(.26,1);take();step(10)")
                check()
                print(run("""let q=herd[2].root.position;walk(q.x,q.z,3.8);turn(Math.atan2(q.x-D.p.pos.x,q.z-D.p.pos.z));step(32);
                D.key('KeyG');D.mouse('mousemove',0,-145);step(98);return [info(),q.toArray(),herd[2].target]"""))
                capture('feed')
                print(run("step(280);D.key('KeyG',false);return [info(),herd[2].root.position.toArray(),herd[2].target]"))
                print(run("walk(1,-6);step(210);return [info(),herd[2].root.position.toArray(),S.friend]"))
                # With a longer following distance, walk up to the flank before fitting the saddle.
                run("const q=herd[2].root.position;walk(q.x,q.z,2.4);step(5)")
                run("Object.assign(S.bag,{hide:2,frond:4,wood:2});make('saddle');tap('KeyJ');D.key('KeyW');step(85);D.key('KeyW',false)")
                check();capture('mounted')
                assert run("return D.social.riding?.id===2 && S.friend===2")
                run("tap('KeyJ');step(15)")
                assert run("return !D.social.riding")
                return
            if path=='gear':
                print(run("""Object.assign(S.bag,{wood:8,stone:4,frond:16,seed:2,fruit:2,hide:5,flint:5,roast:1});make('bow');make('arrow');make('resin');make('dart');make('vest');make('scute');step(50);return [info(),S.tool,S.sleepAmmo]"""))
                print(run("""const a=herd[6];a.root.position.set(.13,D.p.pos.y,-1.7);a.yaw=3.14;D.mouse('mousemove',0,-70);D.mouse('mousedown');step(60);return ['LeftHand','RightHand','Spine2'].map(n=>D.p.bones[n].getWorldPosition(D.p.pos.clone()).sub(D.p.pos).toArray())"""))
                capture('draw2')
                print(run("let aiming=D.bow.aiming;D.mouse('mouseup');step(43);return [aiming,info(),herd[6].root.position.toArray(),herd[6].sleep,herd[6].drowsy]"))
                run("step(48)")
                assert run('return herd[6].sleep>0 && S.bag.dart===2 && S.scute')
                capture("asleep")
                print(run("""let q=herd[6].root.position;walk(q.x,q.z,3.8);turn(Math.atan2(q.x-D.p.pos.x,q.z-D.p.pos.z));step(15);D.key('KeyG');D.mouse('mousemove',0,-150);step(360);D.key('KeyG',false);return [info(),herd[6].sleep]"""))
                capture("lure")
                assert run('return S.bag.roast===0 && !herd[6].sleep')
                return
            if path=='craft':
                run("take();walk(1.7,-5.4);take();walk(-1.6,-6.45);take();tap('KeyB')")
                if dest:=os.environ.get('SHOTS'):
                    page.screenshot(path=dest+'/pack.jpg')
                page.locator('[data-plan=axe]').click()
                for piece in page.locator('[data-piece]').all():
                    slot=page.locator('[data-fit='+piece.get_attribute('data-piece')+']')
                    piece.drag_to(slot,timeout=6000)
                assert run("return S.axe")
                run("tap('KeyB');step(8)")
                check()
                return
            if path=='jobs':
                # Isolate job navigation with an already bonded animal beside each node.
                run("D.key('KeyE');D.mouse('mousemove',64,-50);step(83);D.key('KeyE',false);step(72)")
                assert run('return S.bag.stone===0&&Object.keys(S.drops).length===1')
                run("walk(-1.25,-7.1);turn(0);step(8);D.trained(3,-3.9,-5.8);tap('KeyT');step(445)")
                check()
                assert run("return trees[0].hp===0&&items.some(o=>o.kind==='log')")
                capture('horn')
                run("tap('KeyY');D.p.pos.set(-18,0,24.9);turn(0);D.trained(4,-18,22.34);tap('KeyT');step(494)")
                check()
                assert run("return items.filter(o=>o.kind==='flint').length===3")
                return
            if path=='mounts':
                def bind(plan):
                    run("tap('KeyB')")
                    page.locator('#plans button').last.click()
                    page.locator('[data-plan='+plan+']').click(timeout=8000)
                    if os.environ.get('SHOTS'):
                        page.screenshot(path=os.environ['SHOTS']+'/mat'+plan+'.jpg')
                    for piece in page.locator('[data-piece]').all():
                        slot=page.locator('[data-fit='+piece.get_attribute('data-piece')+']')
                        piece.drag_to(slot,timeout=6000)
                    assert run("return !!S."+plan)
                    run("tap('KeyB');step(6)")
                run("Object.assign(S.bag,{hide:5,roast:1,fruit:4,frond:14});walk(3.4,-13.4,2.05);D.key('KeyG');D.mouse('mousemove',0,-150);step(227);D.key('KeyG',false)")
                check()
                assert run('return S.fed')
                capture('perch')
                bind('rig')
                run("turn(0);tap('KeyG');D.key('Space');step(107);D.key('Space',false)")
                check()
                capture('rider')
                assert run('return D.p.pos.y>4')
                run("tap('KeyG');step(180)")
                check()
                assert run('return !!S.perch&&D.p.pos.y<2')
                run('''S.bag.wood=13;let q=herd[0].root.position
                    walk(2,7);walk(q.x,q.z,3.4)
                    turn(Math.atan2(q.x-D.p.pos.x,q.z-D.p.pos.z));step(15);D.key('KeyG');D.mouse('mousemove',0,-145);step(780);D.key('KeyG',false);walk(1,0);step(280)
                    return info()''')
                print(run('return [S.friend,S.trust,info()]'))
                assert run('return S.friend===0')
                run("let q=herd[0].root.position;walk(q.x,q.z,2.6)")
                bind('deck')
                bind('awning')
                capture('canopy')
                run('''tap('KeyB');document.querySelector('[data-stow=wood]').click();tap('KeyB');step(12)''')
                load()
                assert run('return S.mobile[5].wood===2&&herd[0].roof.visible&&S.rig&&S.friend===0')
                check()
                return
            assert run("tap('KeyE');step(3);return S.bag.stone===0")
            run("""take();walk(1.7,-5.4);take();walk(-1.6,-6.45);take();make('axe');walk(-1.25,-6.92);turn(0);step(33);
            D.mouse('mousedown');step(145);D.mouse('mouseup');tap('KeyE');step(45)""")
            assert run("return trees[0].hp===3"),'Auto-swing regression'
            run("""for(let i=0;i<5&&trees[0].hp>0;i++)hit();step(132);
            for(let i of [0,2]){
             let j=items.filter(o=>o.kind==='log')[i].joins[0];walk(j.x-1.23,j.z);turn(Math.PI/2);step(30);hit();hit()
            }
            for(let o of items.filter(o=>o.trunk||o.stump)){walk(o.x,o.z);take();step(5)}""")
            assert run('return S.bag.frond>=4')
            if path=='wall':
                run("""walk(.14,-7.4);turn(0);step(16);make('fence');take();step(10);
                walk(2.27,-7.4);turn(0);step(16);make('fence');take();step(10)""")
                assert run('return Math.abs(S.built[1][1]-S.built[0][1]-2.18)<.001')
                assert run("return !!D.yard.check('shelter',36,0,0).reason")
                run("walk(2.27,-6.88);turn(0);step(12);for(let i=0;i<18&&S.built.length>1;i++)hit();step(163)")
                assert run('return S.built.length===1'),run('return [info(),S.built]')
                load()
                assert run('return D.built.length===1&&trees[0].hp===0')
                return
            run("""for(let [x,z] of [[-1,-2.9],[2,-2],[.4,-6.4],[-1.6,-9]]){walk(x,z);take();step(8)}
            walk(-1.25,-6.75);turn(0);make('shelter');take();step(18)""")
            run("walk(1.5,-7);turn(0);make('fire');take();step(24)")
            capture('camp')
            run("step(923);walk(.14,1);take();step(8);walk(.1,5);turn(.8);step(60)")
            run("walk(.3,-5.55);walk(-1.2,-5.22);turn(0);step(20)")
            wait(15)
            capture('rain')
            run("""tap('KeyB');document.querySelector('[data-stow=fruit]').click()
                if(!S.built[0][5].fruit)throw Error('Cache empty')
                document.querySelector('[data-fetch=fruit]').click();tap('KeyB');step(8)""")
            wait(17.1)
            run("tap('KeyL');tap('KeyH');step(60);tap('KeyH');step(60);take();step(44)")
            assert check()>30
            run("walk(.4,-5.5);walk(.15,2);walk(-5,2);walk(-8,2);take();step(12)")
            capture('river')
            run("""walk(-5,2);walk(.1,2);walk(.1,1);take();step(2);walk(2,-2);take();step(5);
                walk(1.7,-5.4);take();step(5);walk(-1.6,-9);take();tap('KeyH');step(60);step(6)
                walk(-1.2,-5);turn(0);step(10)""")
            wait(42.1)
            run("tap('KeyH');step(60);take();step(10)")
            assert check()>54
            run("""walk(1.7,-5.4);take();step(5);walk(2,-2);take();step(5);walk(.2,1);take();step(8);
                walk(-5,2);walk(-8,2);take();tap('KeyH');step(60);step(12)
                walk(-5,2);walk(.1,2);walk(2.2,-1);walk(2.2,-6);walk(-1.22,-5.24);turn(0);step(10)""")
            wait(68.2)
            capture('dusk')
            run("tap('KeyH');step(60);take();step(24)")
            assert check()>=78 and run('return !!S.milestone&&S.built.length===2')
            capture('day4')
if __name__=='__main__':
    test(*sys.argv[1:])
