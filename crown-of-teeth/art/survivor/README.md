### Survivor study

The source is the existing CC0 MakeHuman hm08 body A with its blink, jaw and pain morphs, skin indices, weights, facial hair proxies, photographic skin maps and UVs. See the [MakeHuman asset packs](https://static.makehumancommunity.org/assets/assetpacks.html). The game's existing CC0 leather and cloth scans provide the normal layers for the equipment.

Run from `dist/play` in the study tree with Blender 4.3.2 installed.

    blender -b -t 2 -Y --python-exit-code 1 -P ../../art/survivor/sculpt.py
    blender -b -t 2 -Y --python-exit-code 1 -P ../../art/survivor/groom.py

The sculpt reshapes facial planes, scapulae, neck, forearms, hands and shoulders. It estimates local sky visibility with 36 cosine-weighted rays per vertex. Blender writes Survivor.blend beside the source and an 8-byte record per vertex to survivor/exposure.bin. The palms.js module applies the delta before adding the hand displacement and selectively refining the hand, head and shoulder silhouette. The castaway.js module fits the woven shorts and cord waistband. The kit.js module samples skinned shell triangles to attach garment retainers to the actual body shape.

### Hair and eyes

Blender projects the underlayer, combed locks, flyaways and whisker cards onto the head using a triangle BVH in bind space. Groom.blend contains the generated geometry, UVs and scalp reference. The positions, normals, tint, UV, secondary motion and indices are packed into survivor/groom.bin. The 24,120 triangles share the head joint. The game builds the strand atlas once in coast-groom.js and uses the existing hard and soft transparency passes. The atlas and lighting are created in the browser, so Blender's solid view only shows the construction mesh.

[NVIDIA's Nalu study](https://developer.nvidia.com/gpugems/gpugems2/part-iii-high-quality-rendering/chapter-23-hair-animation-and-rendering-nalu-demo) informed the use of local strand direction for highlights. The game retains its two-lobe shader and uses texture opacity for the finer strands. The eye treatment takes its cues from [Disney Research's eye capture](https://studios.disneyresearch.com/2014/11/19/high-quality-capture-of-eyes/) and [the National Eye Institute's anatomical guide](https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work). It shades the pupil, iris fibres, edge of the iris, sclera and reflection separately on the existing mesh. Corneal refraction and iris deformation remain approximations.
