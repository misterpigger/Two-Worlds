export async function resolve(specifier,ctx,next) {
 if(specifier=='three'||specifier.startsWith('three/addons/'))return {url:new URL('../dist/play/vendor/three/'+(specifier==='three'?'build/three.module.js':specifier.replace('three/addons/','examples/jsm/')),import.meta.url).href,shortCircuit:true}
 return next(specifier,ctx)
}
