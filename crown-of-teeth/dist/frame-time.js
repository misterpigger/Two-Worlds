// Device-local meter. Only count actual requestAnimationFrame intervals
// while playing. Restart after changing resolution or leaving the tab.
export function timings(renderer){
 const target=document.createElement('output')
 target.id='fieldMeter';target.style.cssText='position:fixed;z-index:2000100;pointer-events:none;left:8px;top:44px;background:#0b100de6;color:#eee8d6;padding:8px 11px;font:12px/1.5 monospace;white-space:pre-wrap;max-width:62vw;pointer-events:none'
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'WebGL'
 let active=new URLSearchParams(location.search).has('meter'),last=0,tick=0,frames=[],size=0
 // Optional asynchronous WebGL 2 timing. Only use the extension when
 // the meter is visible. Never busy-wait or keep an unbounded query queue.
 let ext=null,open=null,frame=0,gpuSamples=[]
 const queue=[]
 function resetGPU(){
  for(const q of queue)gl.deleteQuery(q)
  queue.length=0;gpuSamples=[]
 }
 function start(){
  if(!active||document.hidden||gl.isContextLost())return
  if(ext===null)ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')||false
  if(!ext)return
  if(queue.length){
   if(gl.getParameter(ext.GPU_DISJOINT_EXT))resetGPU()
   else if(gl.getQueryParameter(queue[0],gl.QUERY_RESULT_AVAILABLE)){
    const q=queue.shift(),ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
    gl.deleteQuery(q)
    if(ms>0&&Number.isFinite(ms))gpuSamples.push(ms)
    if(gpuSamples.length>38)gpuSamples.shift()
   }
  }
  if(frame++%5===0&&queue.length<4&&!gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){
   open=gl.createQuery()
   if(open)gl.beginQuery(ext.TIME_ELAPSED_EXT,open)
  }
 }
 function stop(){
  if(!open)return
  gl.endQuery(ext.TIME_ELAPSED_EXT);queue.push(open);open=null
 }
 gl.canvas.addEventListener('webglcontextrestored',()=>{ext=null;open=null;queue.length=0;gpuSamples=[]})
 const reset=()=>{resetGPU();last=0;frames=[];tick=0}
 const mount=()=>{reset();if(active){document.body.append(target);target.textContent='Sampling frames…'}else target.remove()}
 mount()
 window.addEventListener('keydown',e=>{if(e.code==='F3'&&!e.repeat){e.preventDefault();active=!active;mount()}},true)
 document.addEventListener('visibilitychange',reset)
 function meter(now,play){
  if(!active)return
  if(!play||document.hidden){last=0;return}
  if(size!==gl.drawingBufferWidth){reset();size=gl.drawingBufferWidth}
  if(last&&now>last)frames.push(now-last)
  last=now
  if(frames.length>180)frames.shift()
  if(now-tick<650||frames.length<4)return
  tick=now
  const sorted=frames.slice().sort((a,b)=>a-b),n=frames.length
  const fps=1000*n/frames.reduce((a,b)=>a+b,0)
  const {calls,triangles}=renderer.info.render
  target.textContent=gpu+'\n'+size+' × '+gl.drawingBufferHeight+'   '+fps.toFixed(1)+' fps   '+n+' frames\nMedian '+sorted[n>>1].toFixed(1)+' ms   p95 '+sorted[Math.ceil(n*.95)-1].toFixed(1)+' ms\n'+calls+' draws   '+triangles.toLocaleString()+' triangles'
  if(gpuSamples.length){
   const times=gpuSamples.slice().sort((a,b)=>a-b)
   target.textContent+='\nGPU median '+times[times.length>>1].toFixed(1)+' ms   60 Hz budget 16.7 ms'
  }else if(ext===false)target.textContent+='\nGPU timing unavailable'
 }
 return Object.assign(meter,{start,stop})
}
