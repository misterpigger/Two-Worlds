# Five skull studies for Crown of Teeth

The Blender source is `Crania.blend`. The cheek and dentary profiles,
the pigment field and the profile unwrapping are in `model.py`. Each
pair shares a coordinate system centered between the orbits. To see the
paint in Blender, use Solid shading and set Color to Attribute. The game's
facial details, eyelids, wet materials and soft mouth folds are fitted in
`dist/play/visage.js`. The blend file contains the bones' outer soft-tissue
envelopes. It omits those runtime additions and the rest of the animals.

Run from the study directory with Blender 4.3 and Python with NumPy,
SciPy and Pillow. Regenerating the mesh also overwrites the blend file.

```sh
blender -t 1 -b -Y --python-exit-code 1 -P art/visage/model.py
OPENBLAS_NUM_THREADS=1 python art/visage/relief.py
```

The game reads ten meshes in species order. Each record contains vertex
count and index count as little-endian uint32, then eight signed 16-bit
values per vertex for XYZ, UV and linear RGB, and a uint16 triangle list.
The gzip payload is fetched once. Each animal gets writable skin data
for pigmentation and injury. Animals of the same species share the finer
detail geometry and can blink and open the jaw independently.

## Anatomy references

- [Deinonychus cast](https://commons.wikimedia.org/wiki/File:Deinonychus_cast.jpg) for the rostral slope and proportions of the jaws.
- [Utahraptor skull mount](https://commons.wikimedia.org/wiki/File:Utahraptor_skull_mount.webp) for the deeper, heavier muzzle. Parts of this mount are reconstructed.
- [Caudipteryx at the Natural History Museum](https://www.nhm.ac.uk/discover/dino-directory/caudipteryx.html) and the [Beijing fossil](https://commons.wikimedia.org/wiki/File:Caudipteryx-Geological_Museum_of_China.jpg) for a short head with small teeth restricted to the front of the upper jaw.
- [Gallimimus at the Natural History Museum](https://commons.wikimedia.org/wiki/File:Gallimimus_bullatus.002_-_Natural_History_Museum_of_London_(white_background).JPG) for a shallow toothless bill, large orbits and narrow skull.
- [Therizinosaurus reconstruction](https://commons.wikimedia.org/wiki/File:Therizinosaurus_Restoration.png) for the profile. Its skull is unknown. The hooked bill and small head on a long neck are an interpretation.

These are original model profiles made by eye. Skin color, markings, lid
shape, exposed tissues, precise tooth count, tooth spacing and movement
are artistic interpretations. The illustrations and museum photographs
were used for study only.
