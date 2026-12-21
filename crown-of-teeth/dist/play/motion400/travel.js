import {variant} from '../choices.js'

// Desired pace, step duration, heel clearance, toe roll, flight fraction,
// arm swing, trunk pitch, vertical excursion and stance width. Scale from
// the selected gait before a foot leaves the ground, never mid-flight.
const profile=(pace,period,lift,roll,air,arm,pitch,bob,width)=>({pace,period,lift,roll,air,arm,pitch,bob,width})
const walk=[
 profile(1,1,1,1,0,1,0,1,0),
 profile(.73,.92,.72,.68,-.042,.53,.065,.63,.009),
 profile(1.02,1.055,1.17,1.08,.02,1.22,-.027,1.11,-.006),
 profile(.83,.88,1.52,.83,-.031,.72,.034,.83,.03)
]
const run=[
 profile(1,1,1,1,0,1,0,1,0),
 profile(.84,.898,.73,.77,-.071,.74,-.034,.61,.007),
 profile(1.075,1.022,1.11,1.08,.078,1.18,.093,1.08,-.005),
 profile(.938,.936,1.25,.95,.036,.92,.026,1.18,.021)
]
export function travelStyle(f,sprint){
 return sprint?run[f.castaway?variant('run'):0]:walk[f.castaway?variant('walk'):0]
}
