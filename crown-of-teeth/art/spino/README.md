# Spinosaurus study

This model is an original interpretation of *Spinosaurus aegyptiacus*. The length is roughly 14 m at the game scale. Proportions and soft tissues are uncertain. The ochre markings, display colours and precise sail margin are artistic choices.

## Reference observations

- The [composite skeleton](https://commons.wikimedia.org/wiki/File:Digital_skeletal_reconstruction_of_Spinosaurus.png) informed the relationship between the hips, very short hindlimbs, base of the neck and low forelimbs.
- The [FSAC-KK-11888 tail](https://commons.wikimedia.org/wiki/File:FSAC-KK-11888.jpg) guided the tall distal profile, including the shallow tip. See also Ibrahim et al. (2020), [Tail-propelled aquatic locomotion in a theropod dinosaur](https://doi.org/10.1038/s41586-020-2190-3).
- [Jaw musculature](https://commons.wikimedia.org/wiki/File:Spinosaurus_muscles.jpg) informed the inset hinge and the amount of visible cheek behind the conical tooth row.
- A [life reconstruction](https://commons.wikimedia.org/wiki/File:Spinosaurus_aegyptiacus_life_reconstruction.png) provided a check on the silhouette at a distance. No source artwork is distributed as a texture.

## Rebuild

Run from the study root. The synthesizer uses NumPy, SciPy and scikit-image. Blender 4.3 reduces the dense signed fields while preserving their colors and leg weights.

```
mkdir -p tmp/spino dist/play/spino
python art/spino/sculpt.py tmp/spino
blender -t 3 -b -noaudio -P art/spino/bake.py -- tmp/spino dist/play/spino
```

The binary meshes hold 38,000, 17,000 and 8,900 triangles. Positions are signed int16 at 6,000 steps per local unit. Colors are square-root RGB. The last byte per vertex is the coordinate along the leg chain. Faces are uint16 triples. Gzip is internal to the asset.

The runtime adds independent GPU-skinned forelimbs, foot pads, claws, a mobile cheek, eyes, tooth rows and a 12-section cervical rig. The torso, hips and tail use the existing game's dynamic tissue surface and foot solver, so existing injury and collapse systems still have real meshes to query. The arm and eye details are visual and do not add independent damage zones. This is a land gait study and does not model swimming hydrodynamics. The installer targets a clean copy of the experiment's fauna.js. Integrated copies need no installer.

Spinosaurus.blend contains the final trunk, skull and mandible from the web payload at their neutral attachment points, with the baked pigment layer. Run assemble.py from the site root to reimport those surfaces. The motion, additional eye and tooth geometry, armature and weights are evaluated at runtime in spino.js, fauna.js and stride.js.
