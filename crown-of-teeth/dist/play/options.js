const search=new URLSearchParams(location.search)
export const trial=search.get('test')||'shore'
export const choice=id=>['a','b','c'].includes(search.get(id))?search.get(id):'a'
export const startingKit=trial==='archery'||trial==='flight'
export const route=choice('route')
export const trips={
 a:{x:-25,z:-5,start:[-25,-9.6,.062],site:'Split ridge',kind:'glass',clue:'Look between the split basalt columns',reward:'Obsidian · six penetrating shots'},
 b:{x:4.7,z:-23,start:[5.05,-18.54,-3.11],site:'Tide arch',kind:'shell',clue:'Follow the tide line under the arch',reward:'Conch · carry fresh water'},
 c:{x:-15,z:12,start:[-14.65,7.76,-.22],site:'The moult',kind:'plume',clue:'Look for feathers beneath the fallen ribs',reward:'Flight feathers · six longer shots'}
}
export const trip=trips[route]
export const reserve=(x,z)=>Object.values(trips).some(t=>Math.hypot(x-t.x,z-t.z)<4.4)
