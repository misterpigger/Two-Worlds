export const jaws=['Original jaw','Split tusk','Half crown','High crown','Second crown']
export const faces=['Limestone','Split bone','Flint cuts','Basalt']
export const combinations=jaws.flatMap((jaw,j)=>faces.map((face,f)=>({jaw,face,j,f,code:'ABCDE'[j]+(f+1)})))
export function carvedTitle({j,f}){
 const url=name=>new URL('./'+name+'.webp',import.meta.url).href
 const crest=j===0?'<b class="original"></b>':'<b style="background-image:url('+url(j===4?'diadem':'carved/jaw'+j)+')"></b>'
 return '<section aria-hidden="true" class="carved j'+j+' f'+f+'">'+crest+'<b style="background-image:url('+url('carved/type'+f)+')"></b></section>'
}
