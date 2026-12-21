import {newHerd} from './frontier.js'
// Base residents and changing visitors. Slot numbers 0-7 preserve old saves.
// Profiles are original field names with real skeletal references. Values are
// scene scale, colour, trunk breadth, skull rise, and length of the snout.
export const stock=[
 ['Longneck','sauropod','high',2.16,0x334c4f,1,0,1,'Brachiosaurus'],
 ['Crownback','duckbill','pipe',1.01,0x656439,1,0,1,'Parasaurolophus'],
 ['Sickleclaw','hunter','quill',0.8,0x8a3619,1,0,1,'Deinonychus'],
 ['Whiptail','sauropod','whip',.92,0x4a6452,.84,-1.34,.86,'Diplodocus'],
 ['Threehorn','horned','trident',1.24,0x775637,1.23,-.47,1.04,'Triceratops'],
 ['Flintback','armoured','club',.92,0x514836,1.45,-.65,.78,'Ankylosaurus'],
 ['Redfan','plated','plate',1.2,0x874c32,1.19,-.61,.73,'Stegosaurus'],
 ['Reedjaw','hunter','fisher',1.37,0x46624d,1.11,.07,1.66,'Baryonyx'],
 ['Windrunner','runner','plume',1.335,0x806846,.74,.26,.87,'Gallimimus'],
 ['Stonebrow','runner','dome',.81,0x68422e,1.11,.08,.69,'Pachycephalosaurus'],
 ['Spoonbill','duckbill','bill',1.23,0x4d5d39,1.12,-.22,1.5,'Edmontosaurus'],
 ['Twincrest','hunter','twin',.94,0x665034,.88,.15,1.09,'Dilophosaurus'],
 ['Thunderfoot','sauropod','deep',1.19,0x74573c,1.21,-.48,.98,'Apatosaurus'],
 ['Needlecrown','horned','star',.98,0x824333,1.18,-.43,.94,'Styracosaurus'],
 ['Briarhide','armoured','thorn',.87,0x5a583d,1.31,-.59,.9,'Sauropelta'],
 ['Tinesail','plated','tines',1.05,0x475555,1.04,-.5,.79,'Kentrosaurus'],
 ['Bullhorn','hunter','bull',1.62,0x85392c,1.39,.02,.87,'Carnotaurus'],
 ['Redwing','runner','wing',0.304,0x9d5232,.94,.05,.63,'Caudipteryx'],
 ['Hookthumb','duckbill','thumb',1.27,0x465447,1.15,-.11,1.21,'Iguanodon'],
 ['Helmcrest','duckbill','helmet',1.05,0x936237,1.04,.09,1.14,'Corythosaurus'],
 ['Blackfin','hunter','sail',1.76,0x374843,1.21,-.02,1.83,'Spinosaurus'],
 ['Twinspine','sauropod','comb',.78,0x4a5446,.96,-1.52,.92,'Amargasaurus'],
 ['Shieldface','horned','shield',.97,0x876448,1.24,-.57,.88,'Pachyrhinosaurus'],
 ['Reefback','armoured','shieldclub',.94,0x65553e,1.39,-.7,.77,'Euoplocephalus'],
 ['Longthorn','plated','lance',1.15,0x80613b,1.09,-.11,.81,'Miragaia'],
 ['Bonejaw','hunter','jaw',2.14,0x5b472f,1.53,.17,1.035,'Tyrannosaurus'],
 ['Spurred helm','runner','spurs',.6,0x543f2e,1.02,.08,.74,'Stygimoloch'],
 ['Sickleleaf','runner','scythe',2.035,0x666348,1.53,.4,.69,'Therizinosaurus'],
 ['Sunridge','duckbill','fin',1.11,0x8b5736,1.1,-.15,1.07,'Ouranosaurus'],
 ['Ashmane','hunter','mane',1.027,0x434044,1.07,.1,1.02,'Utahraptor']
].map(([type,family,mark,size,color,width,rise,snout,ref])=>({type,family,mark,size,color,width,rise,snout,ref}))
export const routes=[[6,14,1.18],[-7,26,1.52],[-2,3.4,-1.48],[-15,11,-.89],[-13,-14,.8],[-26,6,1.2],[-28,21,2.7],[-34,-15,0],[-4,-26,1.4],[-20,-26,0],[-34,0,2.3],[-21,-21,.66]]
export function profile(slot,day){
 const resident=[0,2,6].indexOf(slot)
 return stock[resident>=0?resident:3+9*(day%3)+[1,3,4,5,7,8,9,10,11].indexOf(slot)]
}

// Stable niches in new First Shore saves. Old three-day tags still resolve
// through profile so a returning player's tame or wound can't switch bodies.
export const residents=[0,17,1,4,5,6,2,25,8,...newHerd.map(a=>a[0])]
export const territories=[[-23,20,1.18],[-3,9,-2],routes[2],routes[3],routes[4],routes[5],routes[6],[-29,-23,1.42],routes[8],...newHerd.map(([,x,z],i)=>[x,z,i*2.39])]
export const niche={
 fin:'Forage and sound a 22 m alarm',
 star:'Horn strike · strip low fruit and fibre',
 comb:'Pack up to 160 load · sweep brush',
 tines:'Light guard · swing tail spikes behind you',
 lance:'Guard the flank with a spiked tail',
 shield:'Gain speed for a harder ram',
 thorn:'Armoured flanks · shoulder spikes',
 thumb:'Canal scout · thumb spike and alarm call',
 helmet:'Crested lookout · 35 m alarm call',
 mane:'Pass hunter · close on fleeing prey',
 spurs:'Light runner · saves stamina uphill',
 deep:'Pack train · wide foraging sweep',
 shieldclub:'Armoured miner · break flint with the club',
 wing:'Small game · find ripe forage on foot with T',
 bill:'Caravan · 94 load on a low saddle',
 whip:'Fast long-haul transport · light tail sweep',
 fisher:'Reed runner · sprints through the fen',
 sail:'Reedwater ambush · hard bites in the marsh',
 twin:'Carcass dresser · extra meat from kills',
 dome:'Running charge · split flint at speed',
 bull:'Run straight to build a hard first hit',
 scythe:'Rake a fan of fibre with R',
 pipe:'Pack animal · forage and raise an alarm',
 trident:'Fell palms and gather dusk pods',
 club:'Break flint with the tail',
 plate:'Guard the camp with tail spikes',
 quill:'Light saddle · intercept hunters',
 plume:'Fast scout · call out threats',
 high:'Mobile camp · sweep fruit and fibre',
 jaw:'Heavy bridle · seize and pull prey'
}
export const ration=a=>a.weapon==='crush'?3:a.big?4:a.guard?2:1
export const heavy=a=>a.big||a.pred&&a.def.mark!=='quill'
