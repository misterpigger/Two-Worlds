# Wing and forelimb study

Run the following from the study root using Blender 4.3, Python, NumPy and Pillow.

    python art/remiges/vanes.py
    blender -b -Y --python-exit-code 1 -P art/remiges/wing.py

The blend file preserves the arm, claws, three sizes of remiges and vertex groups. The runtime binds these to six joints per side. The most proximal joint translates with the deformed body. The wrist drives the long feathers, with independent lag on the tips. The three Therizinosaurus claw tips follow the final finger transform during a rake. The narrow streaming meshes use local coordinates, packed UVs, shading and joint weights. Only the forms and skinning are shared across animals. The plumage palette, proportions and movement parameters live in play/mantle-arms.js.

The contact study changes small hunter attacks on other animals. It traces teeth and talon samples against the animated surfaces after both actors have updated. It does not resolve every feather, tooth or claw as a rigid collider. The counter, escape and flank recordings use the same positions and simulation timing as tests/encounters.py. Each recording uses a separate inspection camera and neutral lighting. See the mantle reference notes for the feathers and the in-game fieldbook for species references. Coat colours and the defensive display are reconstructions.
