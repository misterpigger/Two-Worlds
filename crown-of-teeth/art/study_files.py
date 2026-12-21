"""Pack only the five editable scene files used in the workshop notes."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path(__file__).resolve().parents[1]
dst=root/'dist/fieldwork/24/workshop-blender.zip'
with ZipFile(dst,'w',compression=ZIP_DEFLATED) as z:
 for name in ['hands','toolsmith','camp','strand_seed','sea-stack']:
  f=root/'art'/(name+'.blend')
  z.write(f,f.name)
 z.writestr('Read me.txt',"""Crown of Teeth   /   Shore workshop 24

Open these authoring files with Blender 4.3 or later. These are models for
editing, before the game's lighting, animation and runtime shading.

toolsmith     Tool sets and packed wood, fibre and stone atlas
hands         Hand relief shape and baked material channels, in bind pose
camp          Fire ring, timber frame, wall, roof and doorway meshes
strand_seed   Open seed pods
sea-stack     Offshore formation with a live Boolean wave cut

On the hands the vertex channels store cavity, circulation, pad and nail
weights. They are data for the game shader. Use the Palm and digit relief
shape key at 0 and 1 to compare the profiles.

The hands derive from the MakeHuman hm08 mesh. Scans used on the tools
include Poly Haven's rough wood and ash veneer. Source links are in the
credits and field notes.
""")
 z.write(root/'dist/CREDITS.md','Credits.md')
 z.write(root/'FIELDWORK.md','Notes.md')
print(dst.stat().st_size)
