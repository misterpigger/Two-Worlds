# Crown of Teeth

Build 24 follows 51 subjects that had at least one score or written comment. Crown of Teeth is the preferred working title. The expedition still uses its existing save. The workshop uses a temporary inventory.

**Reading the slider.** The left side shows build 23 and the right side shows build 24. The in-hand captures use the same camera inputs and action sequence in the two releases. The inspection camera focuses on the edge and bindings. The light, animal poses and waves can differ slightly between runs. The comparison images come directly from the game in Chrome. The cliffs, hand close-ups and fire still show some hard edges.

**What changed and what stayed.** The preferred natural flax wrap, cord bag, thorn barricade, old shore stone, walking style and left-hand reed torch with dry tinder remain in use. The shelter and fence previews remain available. The frame, wall, entrance and roof system is a separate way to build. The six animal studies show the existing alternatives so they can be judged fairly. The 43 subjects with no scores or comments include most coats. This release does not replace those animals.

## Hands, materials and impact

I used the [thenar and hypothenar muscles, interossei and lumbricals](https://teachmeanatomy.info/upper-limb/muscles/hand/) and [dorsal and palmar views](https://en.wikipedia.org/wiki/Hand) to place relief on the existing hand rig. The editable Blender mesh has a rest shape and a palm relief shape. An offline 24-ray local occlusion bake follows the finger gaps. Fine flexion lines, roughness and short-range highlights run in the material. The [GPU Gems skin chapter](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-14-advanced-techniques-realistic-real-time-skin) informed the difference between surface highlights and tissue color. This skin uses local shading and baked masks. It does not simulate light diffusion through multiple tissue layers.

A tool hit now leaves an opening in the palm trunk. Face and opposing cuts accumulate separately and survive reloads. The mesh follows the local bend in the stem. A log split uses the joint nearest the blade contact and remembers partial work. [OSHA felling terminology](https://www.osha.gov/etools/logging/manual-operations/felling/cuts) informed the distinction between face, hinge and back cuts. Timing, strength and palm fibre failure remain game approximations.

Mining projects damage onto the outcrop along the contact normal. The four designs emphasize a focused strike, a steep impact, working under the edge or connecting hits along a line. Each tracks up to five recent marks. The angular game shards and marks suggest brittle failure. [Conchoidal fracture](https://en.wikipedia.org/wiki/Conchoidal_fracture) is a useful comparison for chipped flint edges. Basalt, antler and flint have different fracture behaviour.

## Light and distance

[Olympic National Park’s Hole-in-the-Wall photo](https://www.nps.gov/olym/learn/nature/coast.htm) and [the Giant’s Causeway](https://whc.unesco.org/en/list/369/) informed the undercut opening, broken basalt caps and rocky shelves in the offshore arch. This landmark sits beyond the walking limit.

[Bruneton’s atmospheric scattering work](https://ebruneton.github.io/precomputed_atmospheric_scattering/) informed a lower-cost sky approximation. The sky combines panoramas with angular scattering, directional sun, lunar phase, advancing cloud cover and fog. High cumulus follows the day, heavy cloud builds before the rain and the other sky selections remain fixed for review. Rain uses moving streaks. The same weather affects lighting on the sea and shore.

The browser path uses Three.js WebGL, directional shadow maps, local fire lights, image-based lighting, material normals and roughness, triplanar projections, layered terrain, instanced vegetation and culling. Blender supplies mesh construction and offline bakes. This release does not use real-time path tracing, Lumen, Nanite, DLSS or frame generation. Screen effects such as strong lens blur and chromatic aberration would obscure small tool edges.

**Performance.** Press F3 in play for frame intervals, render size, triangle and draw counts. A GPU median appears if Chrome exposes the [WebGL timer extension](https://developer.mozilla.org/en-US/docs/Web/API/EXT_disjoint_timer_query). Timing stays on the device. Chrome tests used software WebGL. These captures cannot establish desktop or mobile GPU frame rates.


## Tool surfaces and construction

The ratings singled out blunt edges, rope placement and weak wood grain. The versions below follow the written notes where the last selection and the preferred design differed.

| Try in the workshop | Reference and what to look for |
| --- | --- |
| Split oak axe, D | Compare the [Spang Ådal and Staby axe hoards](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-neolithic-period/polished-axes-of-flint/the-axe-hoards/) with the [surviving shafted axe from Sigerslev Bog](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-neolithic-period/polished-axes-of-flint/the-polished-axes/). Look down the new convex cutting edge. The working edge is thin and ground smoother than the older flake scars behind it. The rounder socket, sleeve and grooved heads remain separate alternatives. |
| Stone pick, B, then antler A | [English Heritage on Grime’s Graves](https://www.english-heritage.org.uk/visit/places/grimes-graves-prehistoric-flint-mine/history/) describes red deer antler picks. A keeps the tine and directional grooves. B uses the requested stone head, with a darker pecked surface, a tapered point and strips wrapping back around the shaft. This particular stone pick is a game design. |
| Willow leaf spear and triangular arrow, A | [South Tyrol Museum of Archaeology, Ötzi’s equipment](https://www.iceman.it/en/equipment/) shows stripped shafts, bound flint points and birch tar. Compare the narrow chipped edge against the smoother central faces, the thin edges of the bindings and the rawhide under the finer tie. The triangular and side-notch choices use the same shaft colour, as requested. |
| Black locust flatbow, B | [The Holmegaard bows](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-mesolithic-period/the-stone-age-hunters-bow-and-arrow/the-worlds-oldest-bows/) are a reference for broad wooden limbs. B retains the earlier mixed shape and contrasting leather grip. This pass affects the timber grain and surface response of all four bows. |

The photos informed shape and construction. The meshes are original interpretations constrained by the existing game grips and impact positions. No museum photos are embedded. The stone patterns, timber and fibre surfaces use procedural detail with the project’s existing scans. Blender bakes contact darkening around sockets and lashings. A second atlas stores tangent-space surface direction and roughness for six materials. Both the Blender file and browser use it. The ribbons are modeled in place and do not simulate knot tension. The materials approximate stone and antler without simulating light transmission through thin edges.

**Checks.** All four variants of every fitted part passed the grip and impact anchor tests. The geometry tests also check normal lengths, UV margins and whether any triangle crosses a material boundary. All 20 selector thumbnails were re-rendered from the Blender file. The browser assets for the tools grew by 272,212 bytes in total, including the new surface map. Decoded texture memory grows more than the download. With uncompressed RGBA8 and full mip chains, both atlases together use about 16 MiB, up from 5.3 MiB. The draw count per fitted part is unchanged.

**What remains visible.** The tool study inspected all 20 choices in Chrome using the workshop camera and software WebGL. In direct light some flake ridges on the shoulder of a spear and on the jasper point still show polygonal highlights. Some folds lift slightly from the curved tops of the stones. The simulator does not demonstrate hardware frame rates or establish that a render is indistinguishable from its reference.


## Motion and handling

The review export contains five movement topics. The preferred walk stays as it was. The revised trail run, adaptive punches, spear wind and plucking motion need fresh ratings. The human clips below informed the motion study. No video frames or third-party animation data ship in the game.

| Topic | What informed the change | What to check in play |
| --- | --- | --- |
| Walking and running | [Running form, video](https://commons.wikimedia.org/wiki/File:Running_form.ogv) shows the heel rising while the forefoot still bears weight, followed by knee flexion. [Running biomechanics](https://www.physio-pedia.com/Running_Biomechanics) describes the gap in ground contact between running steps. | Run straight across the ridge, then reverse downhill. The old solver shortened travel speed, step timing, flight and lead on the same slope. The revised solver preserves more of the timing and rolls a little further off the trailing foot. Sharp cuts and actual losses of balance keep the short recovery steps. |
| Punches | [Leonard–Cushing fight, film](https://commons.wikimedia.org/wiki/File:Leonard-Cushing_fight_(1894).webm) shows the guard shifting as each arm loads. [Punch families](https://en.wikipedia.org/wiki/Boxing_styles_and_technique#Punches) distinguish the straight path from a bent elbow hook and a rising uppercut. | In A, tap from a neutral stance or begin a stroke inward or upward. A low tucked wrist or open elbow can change the choice before the blow. The striking side mirrors the direction. The choice locks before contact so a late correction cannot switch to another punch. |
| Throw | [Javelin mechanics](https://en.wikipedia.org/wiki/Javelin_throw#Technique_and_training) and [overhead throwing phases](https://www.physio-pedia.com/Throwing_Biomechanics) separate preparation from forward acceleration. | Hold Q with a spear in either camera view. Follow the handle from its actual location as it rises outside the head and the support hand clears the shaft. Check a short tap as well. A manual swing still uses the measured momentum release. |
| Grip and picking | [Anatomy of the hand](https://teachmeanatomy.info/upper-limb/muscles/hand/) and [grip types](https://www.physio-pedia.com/Hand_Function) informed the palm and wrist study. [University of Minnesota Extension](https://extension.umn.edu/fruit/growing-apples) describes lifting and turning the fruit together. The game applies that motion more broadly to three plant types. | In B, lift a fruit, frond or pod and turn the mouse to either side as the grip closes. The forearm turns with the item and both rotate around the grip point. The player can step away while finishing the lift. |

The timings and movement limits are game tuning. Neither clip provides measured joint angles for the game character.

## Headless Chrome checks

The game simulation ran in Chrome with fixed 1/60 s steps. These checks cover selected situations and do not measure display frame rate.

- Five short terrain passes included both directions across a ridge. Takeoffs alternated without any loss of grounded state. From the third takeoff onward the average ankle target at toe release moved from 44.6 cm behind the root to 46.5 cm behind it. The shortest forward landing lead increased from 19 to 24 cm. Step timing still varied during acceleration.
- Both buttons selected straight, hook and uppercut in response to the three opening strokes. A follow-up check showed the largest wrist movement over the first two ticks fell from about 27 cm to 20 cm for the right arm.
- Over a 28-tick spear preparation, peak third-person handle displacement per tick fell from about 12 to 7 cm. In first person the peak rose from 4 to 5 cm, while peak support wrist movement fell from 10 to 6 cm. The spear released and appeared in the world.
- Fruit, fibre and pods each twisted about 50 degrees during a moving lift. Each one reached the pack and released the hand. The test began within reach of each item.


## The shoreline

The exported ratings favor the forked stick and driftwood equally. They also favor reef swell at the surface and deeper offshore colors, a different rock for each region, local mixtures of understory plants, dune sedge and the star pod. Reference choices and scores are distinct. Selecting the first wood style now puts washed branches on the strand and stream banks, with forked branches farther inland. The two starter sticks have different silhouettes. The other three choices still show one style everywhere. The pickup ID, hand contact and reach stay the same.

* **Rock and sand.** Project the existing scans in world space with three normal projections to prevent the stretched triangles seen on the side of the mineable boulder. Lichen concentrates in damp ravines, iron-colored rock along the dry ridge and chalky rock on the outer stacks. Wet faces darken and reflect more near water. A moving film crosses the sand, with broken tide marks and shifting light on the shallow bed.
* **Water.** A denser mesh near the shore carries the wave shape. The foam follows a height texture sampled from the actual ground triangles. A four-ring buffer adds overlapping wakes triggered by the player and moving animals in shallows. Incoming light, reflection angle and the sun shadow map affect the surface. The ocean uses the sky colors, not planar or ray-traced reflections. Wave trains, caustics and foam are approximations. The new water has no buoyancy solver.
* **Plant cover.** Reed fans concentrate along the river. Split leaves and cycads occupy the wetter slopes and short spiky plants the exposed edges. Palm fronds vary by age, dry tips curl, the stem flares at the base and UV-anchored leaf scars stay attached as the trunk bends. Small plants fade near the camera and transmit directional light. The dune-grass atlas now has nodding seed heads and finer blade folds.
* **Seed pods.** The third model is an original Blender mesh with two clusters of opening woody follicles, pale inner lips and recessed seeds. The size is deliberately exaggerated for visibility. This is a fictional game resource. The reference species is toxic. The source and rebuild script are in art/strand_seed.blend and art/strand_seed.py. The new runtime asset is dist/grove/star.json, about 76 KiB. Existing plant and rock scans are reused. The wet film, waves, grass and foliage shading run in the browser.

### Sources consulted

* [National Park Service, coastal landforms](https://www.nps.gov/subjects/geology/coastal-landforms.htm) distinguishes sedimentary beaches and rocky erosional shores. [Hawai‘i Volcanoes, lava](https://www.nps.gov/havo/learn/nature/lava.htm) describes smooth and fractured surfaces. These inform the transitions between terrain types.
* [Purdue, Cocos nucifera](https://www.hort.purdue.edu/newcrop/duke_energy/Cocos_nucifera.html) describes the swollen stem base, leaf-scar rings, feathered leaves and three-sided fruit.
* [NC State Extension, sea oats](https://plants.ces.ncsu.edu/plants/uniola-paniculata/) describes dune habitat and flat spikelets. [Florida star-anise](https://plants.ces.ncsu.edu/plants/illicium-floridanum/) illustrates the radial fruit arrangement and identifies the follicles.
* [GPU Gems, Effective Water Simulation from Physical Models](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) describes different scales of wave motion and surface normals.
* The existing CC0 [Rock 07](https://polyhaven.com/a/rock_07), [Rock Face 03](https://polyhaven.com/a/rock_face_03), [Mossy Rock](https://polyhaven.com/a/mossy_rock) and [Rock Boulder Dry](https://polyhaven.com/a/rock_boulder_dry) scans remain credited in dist/CREDITS.md.

### Verification limits

The study checked live third-person beach, grove and river renders and first-person pickup views in headless Chrome using SwiftShader. Camera positions were scripted in the actual game. The two starter branches use distinct geometry and the star pods are readable alongside the river. A close-up of the mineable rock exposed a UV seam, which prompted the final change to world-space projections. The camera looking steeply down also exposed a band of the player's upper chest. Real GPU and phone performance remain unverified. These are stylized approximations and close-up quality still varies.


## Camp, shelter and dropped supplies

The review export uses zero-based IDs. Pouch 53 selects B. Campfire 58 keeps the stone-circle idea from A but now uses a fresh Blender sculpt. The lean-to selected for shelter 59 and barricade D selected for 60 remain available. No old score should be applied to the new fire.

**How to try construction.** In B → Camp, fit the wood and palm fibre for **Timber frame**. Find dry ground with a green preview. R rotates the first frame and E places it. Aiming near a neighbouring bay locks the posts to a 2.4 m grid aligned with that bay. Fit **Wattle wall**, **Doorway** and **Palm roof** independently. R cycles free edges for walls and entrances. Place the fire outside. Regular survival consumes supplies on placement. In the non-saving workshop the four modular recipes reuse the material samples.

An open timber frame carries the roof. Roofed bays give cover in rain, sleep, storage and collected drinking water. The entrance has solid jambs with an open centre. Posts and walls use the existing camp damage system. Breaking the supporting frame removes its attached panels and roof. The system prevents a fourth solid wall from sealing a single bay. It does not solve every possible multi-bay escape route. There is no hinged door, multi-storey building, structural engineering simulation or physical tent-fabric model. Loose resources keep their IDs. Rooted forage within the new footprint is relocated to clear soil at its edge where possible.

**What informed the models**

- [English Heritage, Neolithic houses at Stonehenge](https://www.english-heritage.org.uk/visit/places/stonehenge/things-to-do/neolithic-houses/) describes woven hazel frames and secured thatch. Those joints informed the alternating split strips, uprights and lashings.
- [Bahay kubo construction](https://en.wikipedia.org/wiki/Bahay_kubo) describes layered nipa leaf thatch. The roof has overlapping courses, a bound hip and exposed ends. The fictional camp borrows material principles and does not reconstruct a specific culture or site.
- [National Park Service, Campfires](https://www.nps.gov/articles/campfires.htm) illustrates the logic of crisscross fuel and kindling with air space. The campfire has individually shaped fieldstones, a recessed ash bed, staggered burned wood and glowing cinders.
- [ARK community wiki, Building](https://ark.wiki.gg/wiki/Building) supplied a comparison for free placement and snap-linked structural pieces. All geometry and construction logic here are original.

**Implementation and verification.** Run `blender -t 2 -b --factory-startup --python-exit-code 1 --python art/camp.py` from the project root to regenerate `art/camp.blend` and `dist/camp-forms.bin`. The latter contains 727,473 bytes of quantized mesh, UV, normal and colour data. Blender casts short-range rays from each vertex for contact shading. The runtime shares geometry and existing bark, foliage and stone maps. One hut with three woven walls, an entrance and roof uses 43,710 triangles nearby and 3,692 beyond the 18 m detail switch, excluding the existing chest and water butt. A return threshold reduces visible switching at the boundary.

Chrome on SwiftShader ran the crafting interface and placement controls twice through a complete six-piece hut. Walking through the entrance registered shelter access. The first run exposed chunky strips and a sparse roof. The second showed the revised weave, denser roof, hip rolls and lashings. A final refinement clears plants near the fire and keeps the spit and rack out of sight until loaded. The captures predate that last refinement and the addition of the distant mesh level. Node tests cover finite geometry, valid indices, level switching, independent placement, collision, four orientations, open doorway, recovery from saved records, support loss, four existing camp options and torch mechanics. Hardware frame rate has not been measured. No claim of photographic equivalence is made.


## Listening notes and sources

Rows 16–29 of the ratings export all informed this pass. Twelve of the thirteen action and animal banks changed. The three preferred landings use their original audio, and “Earth and leaves” is excluded from gameplay. Coastal ambience keeps the original recordings. At the water’s edge the surf dominates, changing into forest chorus as the player crosses the dunes. The panel still lets you hear each of these in isolation.

| Subject | What to listen for |
| --- | --- |
| 16 Coastal ambience | Surf and forest crossfade across a 17 m strip. The other ambience preferences remain available. |
| 17 Body impacts | Leather contact layered over a low, short impact. The pitch changes with impact strength. |
| 18 Footfalls | Separate sand, dry trail, leaves, quarry and wading sounds based on where the player stands. |
| 19 Swing | A recorded staff swish and clothing movement. The heavy rush adds a short higher pass. |
| 20 Chopping | Wood impacts, cracking fibres and the first part of a tree splitting. |
| 21 Mining | Recorded stones striking and tumbling. The second pass shortened the ringing sound to the instant of contact. |
| 22–23 Biting, tearing | Replaced the old source layers with a wet towel, soft impacts, crackles, leather, squishing material and water. No recorded speech or animal call is mixed into either bank. An animal under attack can still call out separately from its position. |
| 24 Gathering | Softer hand and grit sounds at 48% of normal playback gain. |
| 25 Bow release | Longbow and wood transients with string decay. More draw produces a louder and higher release. |
| 26 Landing | A, B and D follow the fall speed, surface or animal size. |
| 27 Crafting | Separate cord, fibre, flint and timber sounds selected by recipe. |
| 28 Torch ignition | A brief rush through tinder and two sets of campfire crackles. |
| 29 Animal calls | Large animal rumble, small alarm, crested duckbill bellow and a shorter bark. Stereo placement follows the animal relative to the player and camera. Rocks and trees reduce the upper frequencies when the call starts. |

Animal sounds are interpretations. The [Sandia and New Mexico Museum crest study](https://newsreleases.sandia.gov/scientists-use-digital-paleontology-to-produce-voice-of-parasaurolophus-dinosaur/) modeled the airways of Parasaurolophus. The low register of its [audio example](https://newsreleases.sandia.gov/app/uploads/sites/275/1997/12/dinosaur.mp3) informed the synthesized bellow. [Yoshida, Kobayashi and Norell](https://www.nature.com/articles/s42003-023-04513-x) describe evidence of vocal modulation in an ankylosaur fossil. Neither source establishes what a particular living dinosaur sounded like. Source audio from those studies is excluded from the build. Living animal textures come from real [alligator growls](https://freesound.org/people/D.jones/sounds/527844/), [crocodile calls](https://freesound.org/people/felix.blume/sounds/403373/), [crow calls](https://freesound.org/people/Setuniman/sounds/528871/) and [frog sounds](https://freesound.org/people/SpliceSound/sounds/188195/).

The mixes also use [rock impacts](https://freesound.org/people/Nox_Sound/sounds/567701/), [tree fall](https://freesound.org/people/Kinoton/sounds/494071/), [longbow recordings](https://opengameart.org/content/medieval-sound-effects-weapon-textures), [staff swings](https://freesound.org/people/Nightflame/sounds/422506/), [campfire recordings](https://freesound.org/people/SKrafft/sounds/681366/) and [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds). The source package includes CC0 samples, a detailed ledger in `art/recordings/credits.md` and the Python mixer. The runtime downloads compressed banks. Source recordings stay out of the web build.

The terrain classification is approximate. HRTF processing is limited to three simultaneous spatial sources, and the obstruction check runs once per sound. The remaining sounds use the player’s perspective. The recorded footfalls include footwear. The automated test verifies audio events in a headless Chromium page with the production sound module, independent of the full 3D game.

Run `CHROME_PATH=/usr/bin/chromium python tests/foley.py`. Chromium decoded 159 takes. The peak amplitude was 0.790 against full scale 1.0, with no silent takes, clipped takes or raised slot boundaries. Twenty-eight playback events passed, including weak and full bow draw, placement of a moving animal behind a rock and recipes. The audio code and web banks grew by 295,722 bytes in total.

The optional 20-second sound sampler plays the new and preserved clips independently in this order. Body hit, sand, dirt, leaves, rock, water, swing, chopping, mining, bite, tear, gathering, light and full draw, landing, craft, ignition, alarm, crest bellow and large animal rumble. It is assembled from the game's banks for audition, outside the live spatial mix.


## Reading the animal comparisons

Each grid shows the four current options together. A and B are above C and D. The scene uses the game’s WebGL renderer, animal models, materials, injury handling and motion code in Chrome. The camera, contact and starting pose repeat within each study. A fixed seed and 60 simulation steps per second keep the tests comparable. Playback slows the action. The label at the right shows game time or the result measured in that take.

These are isolated experiments. The test drives the game’s solvers directly and holds the rest of the world still. AI decisions, the player’s ability to land a blow, sound and the game’s live frame rate are outside these tests.

| Study | What to watch |
| --- | --- |
| Collapse | A moving Parasaurolophus loses support. Follow the pelvis and shoulder until they settle. |
| Impact response | The same blunt hit lands on a Gallimimus. Watch its chest twist and its head recover. |
| Rex bite | The free stroke took 0.22, 0.12, 0.33 and 0.17 seconds for A through D. The contact pass shows a grip on a Parasaurolophus. With 51 starting HP the first bite removed 12.4, 9.4, 15.6 and 10.8 HP for A, B, C and D respectively. |
| Tearing | Every take uses the same initial clamp, backward movement and head reversals. The number is cumulative HP lost, including the first bite. “Free” means the grip ended. The first frame after release was at 0.45 seconds for A and B and 0.90 seconds for C and D. The sampling interval is 0.05 seconds. |
| Blood | One controlled outward pull on the flank. The camera looks along the hide so drops stand out against the background. Inward hits send many particles inside the tissue and can obscure differences. |
| Wounds | One close view after three contacts at the same spot. It shows a developed wound. A single projectile would be a different test. |

## Anatomy references and limits

The fossil evidence supports checks on shape, lever arms and movement constraints. It cannot establish exact live appearance, strength at a particular skin patch, bleeding, healing or the timing of a fall. The simulation’s health and resistance values are game parameters. These sources identify specific ways to evaluate the models. Several features still require work.

| Group | Source and visual check |
| --- | --- |
| Tyrannosaurus | The Field Museum’s [SUE, FMNH PR 2081](https://www.fieldmuseum.org/blog/sue-t-rex) provides a mounted skeletal reference. [Gignac and Erickson](https://www.nature.com/articles/s41598-017-02161-w) estimate 8,526–34,522 N in their bite model and discuss localized tooth pressure and repeated bites. These numbers alone cannot tell us how much an animal could lift. |
| Parasaurolophus and other hadrosaurs | [Farke and colleagues](https://doi.org/10.7717/peerj.182) document a low juvenile crest, the long adult tube and a beak extending beyond the bone. [UC Museum of Paleontology](https://ucmp.berkeley.edu/diapsids/ornithischia/hadrosauria.html) describes padded feet and a tendon-stiffened tail. A flexible neck should remain visually distinct from that tail. |
| Fossil skin and trauma | The [Edmontosaurus specimen NDGS 2000](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0275240) preserves marks associated with carnivore activity. The authors link its deflation to decomposition and drying over time. Instant loss of body volume on death would be misleading. |
| Gallimimus and other runners | [Comparative ornithomimosaur material](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0266648) includes lower-limb and size comparisons. Check actual foot and hindlimb proportions before judging recoil on a small running theropod. |
| Deinonychus | [Fowler and colleagues](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0028964) propose restraint with the enlarged claw on the second toe. This is one proposed behavior. A grip would load the ankle and move the center of mass over the feet. |
| Carnotaurus and spinosaurids | [Carnotaurus tail musculature](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0025763) suggests strong acceleration and limited tight turning. [Spinosaurid jaw joints](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0144695) may have enabled lateral movement of the lower jaws as the mouth opened. These animals warrant distinct rigs. |
| Triceratops and dome heads | [Frill injuries in Triceratops](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0004252) and [injuries near the skull apex in pachycephalosaurs](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0068620) support different contact regions. Neither establishes an exact attack animation. |
| Stegosaurs and ankylosaurs | [Stegosaurus stenops](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0138352) documents the plates, pelvis and tail spikes. [Arbour’s ankylosaurid tail study](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0006738) distinguishes the flexible base, stiff handle and terminal knob. A club should swing mainly sideways. |
| Sauropods | [UC Museum of Paleontology](https://ucmp.berkeley.edu/diapsids/saurischia/sauropoda.html) illustrates the small skull, long neck and tail and columnar limb proportions. Check foot placement under load against a side view. |
| Pterosaurs | [UC Museum of Paleontology](https://ucmp.berkeley.edu/diapsids/pterosauria.html) and [Witton and Habib](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0013982) describe the membrane wing and flight mechanics. Bird scaling alone is unreliable for these flying reptiles. |

## Reproducing the studies

From the repository root with Python Playwright, Chrome, FFmpeg and DejaVu Sans available, set `CHROME_PATH` to the browser executable or use Playwright’s default Chromium. Run `python tests/comparison.py /tmp/studies` then `python tests/comparison_pack.py /tmp/studies /tmp/comparisons`. The test serves local game files to a fresh browser context. FFmpeg arranges the unchanged camera frames into a labeled grid and encodes the slow-motion footage. The WebGL software path can cache the stationary scene’s color and depth between draws while stepping both actors and the particle system.
