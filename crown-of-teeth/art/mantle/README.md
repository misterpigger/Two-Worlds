# Body and tail plumage

The shared feather atlas is original procedural art. The game places the individual feathers on the five Blender bodies in `art/species/field.py`. Each feather has a root on the skin and a second pin on the same surface to orient its shaft. The articulated tail carries the fan. Running narrows the spread, and pecking lifts the fan. These movements, the colours, the number of rectrices and the distribution of feathers are artistic interpretations.

## Morphology references

- [Caudipteryx zoui, specimen STM4-3](https://commons.wikimedia.org/wiki/File:Caudipteryx_STM4-3.png) and [the specimen at the Geological Museum of China](https://commons.wikimedia.org/wiki/File:Caudipteryx-Geological_Museum_of_China.jpg) informed the placement of long feathers at the end of the short tail.
- [Female common pheasant](https://commons.wikimedia.org/wiki/File:Phasianus_colchicus_-Rutland_Water_-female-8.jpg) and [common kestrel](https://commons.wikimedia.org/wiki/File:Common_kestrel_falco_tinnunculus.jpg) informed the overlapping dark and buff mantle feathers and barred tail tips.
- [Red junglefowl](https://commons.wikimedia.org/wiki/File:Red_Junglefowl.jpg) informed the narrower, more saturated neck hackles. [Emu](https://commons.wikimedia.org/wiki/File:Dromaius_novaehollandiae_(head)_Battersea_Park_Children%27s_Zoo.jpg) informed the softer filament edges on the long-necked species.

Only visual traits were studied. The atlas contains no photography, scans or external meshes.

## Rebuilding

Run `python art/mantle/vanes.py` from the directory containing `art` and `dist` with NumPy, Pillow and SciPy installed. The script draws both sides of each vane one barb at a time, then packs shaft and barb brightness, pale pigment, dark pigment and coverage into the RGBA channels of `dist/play/mantle/vanes.webp`. In a normal image viewer these four masks appear in false colour. The Three.js material in `dist/play/mantle.js` combines them with local skin colours under the scene lighting.

The old strips remain in the Blender source for comparison. The runtime verifies the expected body vertex count and that the strips are disconnected before dropping the appended legacy vertices. It keeps existing body vertex IDs for the legs, wounds and other skin bindings. Each groom draws as one indexed mesh with up to 1,094 small feathers and at most 44 larger tail feathers, or 9,808 triangles before culling.
