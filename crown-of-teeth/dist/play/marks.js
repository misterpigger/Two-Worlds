import {combinations,carvedTitle} from './carved.js'
import {jawTitle} from './lettering.js'
const designs=['Bone crown','Red hand','Fossil king','Flint & sinew','Sinew king','Ochre sun','Tusk circlet','Ash crown','Relic','Blood rite','Red earth','Jawbone','Cairn','Ruin','Fang','Oath','Flint','Cairn serif','Notch']
const count=designs.length+combinations.length
export function chooseMark(dawn,logo){
 const key='crown-title-34',row=document.createElement('nav')
 row.setAttribute('aria-label','Title design')
 row.id='imprint'
 const label=document.createElement('span')
 label.setAttribute('aria-live','polite')
 row.append(label)
 let i=designs.length+combinations.findIndex(c=>c.code==='A1')
 try{
  const saved=localStorage.getItem(key)
  if(saved!==null&&Number.isInteger(+saved)&&+saved>=0&&+saved<count)i=+saved
 }catch{}
 const preset=new URLSearchParams(location.search).get('title')
 const choice=combinations.findIndex(c=>c.code===preset)
 if(choice>=0)i=designs.length+choice
 function show(n){
  i=(n+count)%count
  const mix=combinations[i-designs.length]
  const words='<span>CROWN <em>of</em> TEETH</span>'
  logo.innerHTML=mix?carvedTitle(mix):i<12?'':i<16?'<img src="./diadem.webp" alt="">'+words:
   '<div aria-hidden="true"></div>'+(i===17?words:jawTitle(i))
  logo.style.backgroundImage=i>=12?'none':'url(./'+['marks','crowns','ash'][Math.floor(i/4)]+'.webp)'
  logo.style.backgroundPosition=(i%2*100)+'% '+(i%4>1?100:0)+'%'
  logo.dataset.design=i
  label.textContent=mix?mix.code+' / '+mix.face:'ABCDEFGHIJKLMNOPSTU'[i]+'  /  '+designs[i]
 }
 for(const dir of [-1,1]){
  const b=document.createElement('button')
  b.type='button';b.textContent=dir===1?'›':'‹';b.setAttribute('aria-label',dir===1?'Next title':'Previous title')
  b.onclick=()=>{
   show(i+dir)
   try{
    localStorage.setItem(key,i)
    const url=new URL(location.href)
    if(url.searchParams.has('title')){
     url.searchParams.delete('title')
     history.replaceState(history.state,'',url)
    }
   }catch{}
  }
  if(dir>0)row.append(b);else row.prepend(b)
 }
 dawn.append(row);show(i)
}
