# Nine new mainland profiles

The review build uses nine new sets of body, skull and lower jaw meshes. The trunk and hip volumes are joined and smoothed in Blender. Two lightweight attributes carry the pigment and the knee, ankle and toe binding into the browser. The forelimbs, toes, teeth, horns and eyelids are built in game. The Blender file contains the 27 surface meshes for inspection, with skulls and jaws separated from the trunks.

## Visual references

These were inspected for morphology. No artwork or third-party models are included.

| Animal | Anatomical reference | What changed |
|---|---|---|
| Deinonychus | [Restoration](https://commons.wikimedia.org/wiki/File:Deinonychus_Restoration.png) | Narrow muzzle, short S-shaped neck and a more lightly built hip. Barred forelimb and tail feathers. |
| Utahraptor | [Restoration](https://commons.wikimedia.org/wiki/File:Utahraptor_Restoration.png) | Deeper cheek and chest, muscular hindlimb and heavier forearm with overlapping coverts. |
| Gallimimus | [Restoration](https://commons.wikimedia.org/wiki/File:Gallimimus_Restoration.png) | High, fine neck, shallow bill, lighter legs and narrow feet. |
| Caudipteryx | [Specimen STM4-3](https://commons.wikimedia.org/wiki/File:Caudipteryx_STM4-3.png) | Short tail with a raised, flared fan and shorter hooked beak. |
| Therizinosaurus | [Restoration](https://commons.wikimedia.org/wiki/File:Therizinosaurus_Restoration.png) | Tilted torso with deep abdomen, a very long neck and a short tail. Long clawed forelimbs sit higher. |
| Dilophosaurus | [Life reconstruction](https://commons.wikimedia.org/wiki/File:Life_reconstruction_of_Dilophosaurus_wetherilli.png) | Lighter cervical curve and lengthened upper and lower jaws, with a notch under the paired crests. |
| Carnotaurus | [Reconstruction](https://commons.wikimedia.org/wiki/File:Carnotaurus_Reconstruction_(2022).png) | High blunt skull, much shorter bite, broad neck, thick tail base and small arms. |
| Pachycephalosaurus | [Reconstruction](https://commons.wikimedia.org/wiki/File:Pachycephalosaurus_Reconstruction.jpg) | Broad flanks and deep neck taper into a short cropping beak. |
| Stygimoloch | [Skull](https://commons.wikimedia.org/wiki/File:Stygimoloch_skull.png) | Smaller body, lower brow and smaller beak behind the longer spikes. This may represent a growth stage of Pachycephalosaurus. |

## Limits and rebuilding

These are interpretations from reference art and specimens. Feather distribution, coloration and soft tissue volume are artistic choices. The two pachycephalosaurs share the game's biped movement family for technical reasons. This does not classify them as theropods. The procedural arms and feet still use a common digital layout with a fourth low medial toe on Therizinosaurus. The runtime binds and gait fitting are in the browser source.

Use Blender 4.3.2 in background mode with the script beside this file. It reads the parent study’s original dist/animals/coast.bin if present or uses the packed study as a base, reads the current species names in show/dist/play/range.js and writes show/dist/play/animals/coast.bin. The existing Basalt assets are separate.
