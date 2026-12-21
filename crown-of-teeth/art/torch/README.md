# The rush torch

Compare the game default, body 1 and flame 1. The wrapped bulb at index 0 has a different construction. The rush torch retains the V30 shaft, cord grip, paired ties, dry tinder profile, left-hand attachment and strike reach.

## Visual reference

M. Á. Medina-Alcaide et al. (2021), [The conquest of the dark spaces](https://doi.org/10.1371/journal.pone.0250497), PLOS ONE 16(6), e0250497. See [the Hallstatt specimen in Fig. 1C](https://doi.org/10.1371/journal.pone.0250497.g001) and [the experimental bundle and char in Fig. 6](https://doi.org/10.1371/journal.pone.0250497.g006). The uneven lengths, tight bindings, and broken char influenced this pass. The plant material and construction remain a game design. The paper describes other fuels. No photographs or external model assets are included.

## Implementation and review

The geometry in `dist/play/fire.js` builds directly in Three.js. Twenty-seven outer rushes have staggered nodes, split hollow tips and torn sheaths. Thirteen shorter pieces sit in the center. Crossings, knots, and the frayed ends of the wraps are modeled. The material uses the existing noise texture for grain, twisted cord relief, and the charcoal and ash that break up the glow. The handheld tinder flame keeps its draft response and adds fine filaments.

The paired studio captures use Chrome WebGL, the game mesh and flame shader, a 29° vertical field of view, and a 930 × 720 frame. The lit view uses the gameplay point light at the same time and draft for both versions. The inspection view hides embers and flame to expose the bindings and tips. These are isolated asset comparisons.

In those captures the rush torch took one draw unlit and four lit, the same count as V30. Lit geometry rose from 11,364 to 18,980 triangles. Render counts exclude the rest of the world. The software renderer cannot establish hardware frame time.
