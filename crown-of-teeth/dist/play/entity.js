// Local IDs survive save/load and don't depend on array order. A future host
// can allocate the same fields when accepting build and drop commands.
export function entityId(type){
 const uid=globalThis.crypto?.randomUUID?.()??(Date.now().toString(36)+'-'+Math.random().toString(36).slice(2))
 return type+'-'+uid
}
