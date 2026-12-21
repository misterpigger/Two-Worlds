"""Decode every bank and inspect actual sound events in headless Chromium.

CHROME_PATH=/path/to/chrome python tests/foley.py
"""
from pathlib import Path
import os,json
from urllib.parse import unquote,urlsplit
from playwright.sync_api import sync_playwright
base=Path(__file__).parent.resolve()
dist=base.parent/'dist'
with sync_playwright() as pw:
 opts={} if 'CHROME_PATH' not in os.environ else {'executable_path':os.environ['CHROME_PATH']}
 browser=pw.chromium.launch(**opts,args=['--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 page=browser.new_page()
 def serve(r):
  name=unquote(urlsplit(r.request.url).path).lstrip('/')
  if not name:return r.fulfill(content_type='text/html',body='<title>Sound test</title>')
  f=(dist/name).resolve()
  if not f.is_file() or not f.is_relative_to(dist):return r.abort()
  r.fulfill(path=f)
 page.route('**/*',serve)
 errors=[]
 page.on('pageerror',lambda e: (print(e.message,e.stack),errors.append(e.message)))
 page.goto('https://unit.test/')
 result=page.evaluate("""async()=>{
  const {choose}=await import('./choices.js')
  const {playSound,initSound,soundScene,coastMix,previewSound,soundOptions}=await import('./foley.js')
  const nodes=[],pans=[],gains=[],filters=[]
  const ok=(b,msg)=>{if(!b)throw Error(msg)}
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const proto=AudioContext.prototype
  const keep=(name,list)=>{
   const fn=proto[name]
   proto[name]=function(...args){
    const node=fn.apply(this,args);list.push(node);return node
   }
  }
  keep('createPanner',pans);keep('createGain',gains);keep('createBiquadFilter',filters)
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(t,off,len){
   nodes.push({buf:this.buffer,off,len,style:Math.floor((off/(len+.008)+.001)/3),rate:this.playbackRate.value,gain:gains.at(-1).gain.value})
   return start.call(this,t,off,len)
  }
  const pos={x:7,y:0,z:0},balances=[[1,0],[0,1],[.5,.5],[.4,.4]]
  const camera={matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}}
  soundScene({pos,camera,bank:()=>8,river:()=>-11,terrain:x=>x>8?-.2:1,track:()=>8,solids:[{x:2,z:0,r:1}]})
  choose('ambience',1)
  ok(coastMix(balances,false)[0]===1,'shore mix')
  ok(coastMix(balances,true)[1]===1,'review mix')
  pos.x=-22;ok(coastMix(balances,false)[1]===1,'forest mix')
  ok(initSound(),'context not initialized')
  let peak=0,takes=0
  for(const [id] of soundOptions){
   const count=nodes.length
   choose(id,3);previewSound(id)
   for(let i=0;i<500&&nodes.length===count;i++)await wait(10)
   ok(nodes.length===count+1,id+' failed to decode')
   const {style,buf,len}=nodes.at(-1)
   ok(style===3,id+' preview picked wrong take')
   const num=id==='sound-step'?15:12, span=len+.008
   ok(Math.abs(buf.duration-num*span)<.08,id+' length mismatch')
   const x=buf.getChannelData(0)
   for(let i=0;i<num;i++){
    let max=0,tail=0
    const a=Math.round(i*span*buf.sampleRate),b=Math.round((i+1)*span*buf.sampleRate)
    for(let n=a;n<b;n++)max=Math.max(max,Math.abs(x[n]||0))
    for(let n=b-200;n<b;n++)tail=Math.max(tail,Math.abs(x[n]||0))
    ok(max>.1&&max<1,id+' clipped or silent slot '+i+' peak '+max)
    ok(tail<.015,id+' loud boundary '+i+' level '+tail)
    peak=Math.max(peak,max);takes++
   }
  }
  async function check(name,event,expect){
   const n=nodes.length
   playSound(name,.25,event)
   await wait(75)
   ok(nodes.length===n+1,name+' missing event')
   const node=nodes.at(-1)
   ok(node.style===expect,name+' '+node.style+' expected '+expect)
   return node
  }
  for(const [x,expected] of [[7,0],[-10,1],[-22,2],[9,4]]){pos.x=x;await check('stepDirt',{},expected)}
  pos.x=-32;pos.z=-12;await check('stepDirt',{},3)
  pos.x=0;pos.z=0
  await check('fall',{speed:4},0)
  await check('fall',{animal:{scale:1.04}},1)
  await check('fall',{animal:{scale:1.8}},3)
  for(const [i,recipe] of ['bow','weave','edge','deck'].entries())await check('craft',{recipe},i)
  const weak=await check('string',{draw:.26},3),strong=await check('string',{draw:1},3)
  ok(strong.gain>weak.gain&&strong.rate>weak.rate,'draw tension')
  const animal={scale:1.02,def:{ref:'Parasaurolophus'},root:{position:{x:5,y:1,z:0}}}
  await check('call',{animal},2)
  ok(pans.length===1&&pans[0].panningModel==='HRTF'&&pans[0].positionX.value>4&&filters[0].frequency.value===1750,'animal localization')
  animal.root.position.x=-6
  coastMix(balances,false);await wait(100)
  ok(pans[0].positionX.value<-4,'source moved')
  return {takes,peak,events:nodes.length,drawRate:[weak.rate,strong.rate],animalX:pans[0].positionX.value}
 }""")
 browser.close()
 assert not errors,errors
 print(json.dumps(result,indent=2))
