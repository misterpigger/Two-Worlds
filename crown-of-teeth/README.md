# Crown of Teeth • First Shore

Private survival playtest. The original host name and expedition save keys are preserved. Serve dist over HTTP. The game has no build step.

## Build 29 • Bone and ash

The regular shore save now includes permanent skill progression. B → Skills opens three branches, with one point per level up to 13. Field requirements for later skills are recorded independently of XP. Expand Hunt marks for five dressing challenges. Rewarding a carcass does not assert who made the kill. Practice runs bypass skill checks. Existing saves infer learned paths from owned equipment, structures and stored items. Recipe history is unavailable for tools already lost.

I–L are the new title treatments. Cycle the arrows at lower right to revisit all twelve. The title preference has a separate key from survival. Run node tests/lore.mjs for unlock, migration, reward and weapon checks.
## Build 28 • Eastern reaches

M shows three new settlement routes alongside the original outings. Store supplies in a chest within eight metres of a fire and a shelter or roof. Process the local recipe from the chest. Resting in a fixed shelter makes it your return point. E–H on the title are the second round of marks.

The camera looks north down +Z, so east is negative X. The island edge moved from x = -49 to -115. The former external backdrop is beyond that shore. Survival adds six resident slots after the original nine. Existing camps retain their IDs. New forage and veins use region-specific IDs. The crop and tree populations are seeded separately from the launch coast.

The local processBatch command validates the live chest, inputs, region and distance to both structures before changing contents. A multiplayer host should resolve record IDs from its own world, verify proximity and ownership, and serialize commands with replay protection. Client-side saves and distance-based wildlife updates are still for single player.

Run node tests/frontier.mjs for regional spawn tables, placement heights and inventory invariants.
## Build 27

At the title, A–D select a locally remembered design. Compare in fieldwork/27. The island clock runs one game hour per minute. Cook and cure times are independent of daylight. Fern Spring is northwest of camp, marked on M. E drinks and 5 fills a vessel.

B opens Camp. Build a chest for four wood and two fibre. E opens it. Move one item or a stack. Drop items from the pack and lift the pouch to recover them. Doors hinge with E. The palm shelter has an integrated door. P adjusts body warning audio.

Single player. Camp record slot 10 and loose pouches have persistent entity IDs. Fern Spring resources have stable names independent of spawn order. A shared world will need a host to own time, inventory, placement and simulation. The client should request actions and reconcile accepted state before sharing inventories.

## Build 24

[Fieldwork and research](FIELDWORK.md) describes the 51 reviewed subjects, tests and remaining limitations. The browser comparison page is `dist/fieldwork/24/index.html`. Use the two sliders for first-person and inspection views. In the game, P → Animal encounters opens synchronized clips. Scores live under `shore-review-24`. Older data stays on this device. A retired slot keeps its feedback under `previous`, including a nested `earlier` entry for repeat revisions.

Run Blender 4.3 in background mode from this directory with `-t 2 -b --factory-startup --python-exit-code 1 --python` followed by one of `art/palms.py`, `art/stacks.py`, `art/strand_seed.py`, `art/camp.py` or `art/toolsmith.py`. Use Python with SciPy and Pillow to run `art/skin_relief.py`. Run `python art/study_files.py` after rebuilding the five .blend files. They are for editing. The WebGL renderer consumes compact derivatives.

Run Node with `node --experimental-loader ./tests/three.mjs tests/harvest.mjs` to check the four cut styles and projected rock damage. `tests/camp.mjs` covers the new frames, snapping, shelter and occupancy. Run `python tests/fieldwork.py` and `python tests/foley.py` with CHROME_PATH set. F3 in play toggles device-local timing. GPU samples require EXT_disjoint_timer_query_webgl2.

## Build 23

Start at `index.html?test=shore&ecology=15&run=workshop` for a disposable kit, camp and four choices per subject. Choose Survival for your normal expedition at `index.html?test=shore&ecology=15`. The workshop never writes expedition progress. Preferences, scores and notes persist on this device across scenes. You can export the current ratings as JSON from Controls & ratings.

- P opens and closes the comparison panel. Use [ and ] to switch designs during play. Touch users can tap More and Compare. The workshop previews equipment, daylight and targets for the subject you select. In survival the panel pauses the expedition and preserves the camera. Shift + P opens the archive.
- Use Inspect in 3D on a tool, drag to turn it and switch between detail and full length. The inspector uses the same geometry and materials, with neutral lighting. Play returns to your usual view.
- V cycles through views. N switches first and third person. The wheel changes shoulder distance at rest. With an active grip, the wheel changes reach. It controls the point with a spear in hand.
- Tap either mouse button to punch or hold and swing. G opens your hands for a deliberate grip. Hold E and lift to gather. R can grip loose wood or stone, X transfers it, E packs it. Hold Q and release to throw. To use swing momentum, release Q during a mouse swing.
- Z stows or redraws your tool. Hold Z or middle mouse for the wheel. R recalls a tool at rest or switches arrow type while holding a bow. 0 returns to bare hands. 1–4 select axe, spear, pick or bow. 7 lights or stows a torch. Hold left and sweep to strike with it.
- B or Tab opens the pack. Choose a supply to see matching recipes, or use Ready. H eats. M opens the chart. Hold I for orders, tap for cargo. J mounts or stands up in the saddle. Use A or D and Space to leave.
- Use Open encounter on a species to try a coat in the field. The Rex combat test is at `index.html?test=rex#compare-bite`. Use the mouse to move the head and hold the primary button to clamp down.

The sources in art/hafts.py, art/points.py and art/staves.py are assembled by art/toolsmith.py. Generate the models before the inventory icons.

```sh
blender -t 3 -b --factory-startup --python-exit-code 1 --python art/toolsmith.py
blender -t 3 -b art/toolsmith.blend --python-exit-code 1 --python art/toolsmith_icons.py
node --experimental-loader ./tests/three.mjs art/toolsmith_test.mjs
node tests/rating-migration.mjs
python tests/shore.py workshop
python tests/shore.py grip
```

The Chrome tests use Playwright and CHROME_PATH or the installed Chrome channel. Additional cases include test, shoreline, grade, trail, dismount, release, knuckles, companion and jaws. Use the same Node loader for tests/shoulder.mjs, tests/reaction.mjs, tests/fire.mjs and tests/fall.mjs. Historical captures retain their original names and controls.

## Build 21

Open fieldwork/21/index.html for the gait clip and in-game frames. Use index.html?test=rex&run=timber for the ground saddle trial. J stands the rider up. Use A or D to choose a side, Space to jump or J to sit. Near a trained ground mount, hold I and point at a command, then release. Tap I for cargo. Touch users can drag from Orders / pack.

Use index.html?test=archery for tools. The Blender source and generator are in art/toolsmith.blend and art/toolsmith.py. Hit one notch with the axe, cut across the fallen trunk in two places, then lift each loose section. Strike the same fracture with a pick and collect the broken stones.

Chrome tests in tests/shore.py include dismount, companion, test (empty pack to bow), shoreline, jaws and carry. Run each as a separate argument, for example python tests/shore.py dismount. tests/fall.mjs checks mass support on death across the roster.

## Rex encounters in Build 19

In motion.html#combat, Lift, Drag, Trees, Shake and Fling replay Chrome at 15 captured frames per simulation second. Lift, Drag and Trees use inspection angles to follow the action. Shake uses the side camera and Fling uses the rider camera. Earlier clips are labelled by build. These replays show movement timing and do not measure graphics performance.

The jaw passes its measured motion to released prey. A hard reversal while holding a light animal can tear the tissue at the bite. Heavy prey takes steps against traction. Press O for the side view. Try index.html?test=rex&run=armour, index.html?test=rex&run=plates and index.html?test=rex&run=carcass to check armor hits and carcass contact. Walking into a healthy palm flexes it. A fast direct charge or an existing axe cut can break the trunk.

Use node --experimental-loader ./tests/three.mjs tests/resistance.mjs for the armor, fallen animal and release tests. The canopy test in tests/shore.py covers both walking and sprinting with both large mounts.

## Holding prey

Use index.html?test=rex&run=lift for Deinonychus or index.html?test=rex for Parasaurolophus. Hold left click, raise the head to lift, S to drag and release to drop. O toggles the side camera. The rules also apply in survival with a ridden Tyrannosaurus. See [the load model and sources](loading.md). The carry and jaws scenarios in tests/shore.py cover first contact, hauling, landing, resisting, tearing and releasing. Run tests/grip.mjs with the Three.js loader for species weights, idle feeding and skull clearance.

## Tyrannosaurus in Build 17

In motion.html#combat, compare builds 16 and 17 with the same walking, mouse and bite sequence. The first clip uses the side, overhead and full stride views. Biting shows separate gameplay with a resisting Parasaurolophus. The comparison replays 15 Chrome frames per simulation second. F3 in a trial measures real elapsed performance.

The Rex has a continuous chest-to-skull deformation in dist/cervical.js. It carries the same mantle used by the injury and contact code. The loaded walking test in tests/flex.mjs checks both edge lengths and triangle areas against the original Blender mesh. The 280-frame test forces faster changes than normal mouse steering. It also checks the lighting normals against Three.js. Use the jaws scenario in tests/shore.py to exercise bite, pull, release, misses and resistance in Chrome.

## Combat trials

Open motion.html#combat or use the following paths. New trials reset on reload. The shore still saves locally. F3 toggles a local rolling frame meter, also enabled by adding &meter=1.

* index.html?test=rex&run=timber starts a straight run at a palm. Hold W to apply steady pressure or add Shift for a faster impact. Open index.html?test=ride&ride=c&run=timber for the same approach on Brachiosaurus. A graze can flex the palm without breaking it. Trunk size and cut depth determine resistance. The tree pivots about a fixed root, with ground contacts and energy loss on rebound. Joints need an axe before the timber is loose.
* index.html?test=rex starts in the saddle. Steer with WASD. The mouse turns and lowers the head. Click to close. Hold through contact and pull sideways to tear. T also controls the bite. On touch, swipe to aim and press Bite. O toggles a side view. The default camera follows the body heading above the saddle. The wheel changes riding height. J dismounts or mounts a saddled companion within 3.5 metres. On touch use Get off and Ride. The mouse turns the head independently. Keep the button down to hold the jaws shut even after a miss or tear. A second bite low near a fallen animal collects meat and hide.
* index.html?test=hunt equips a spear with a wild rex approaching. Add &weapon=bow for the eight-arrow version of the hunt and &ground=ridge for the inland clearing.
* On foot, F uses Bloodmoor’s kick. A moving foot or knee has to reach an animal to hurt it. G opens your hands. Hold either mouse button and lift to grip a stone or stick, then swing with that hand. X transfers it and E packs it.
* For a held object or a committed tool stroke, release Q to let momentum carry the object. Tools sample the same hand and tip velocities as Bloodmoor through motion375/release.js. Q at rest swaps gear. Thrown tools stay on the ground until recovered with E and an upward mouse movement. The game saves one world copy per tool type.
* The survival rig retains Bloodmoor’s spear extension, wheel reach, right-button look and left-hand / right-hand inputs. The inventory, loose-object grasp, ballistic flight, animal collision surfaces and feeding remain survival-specific. Arena combat against human opponents and siege objectives stay in Bloodmoor.
* index.html?test=spikes and index.html?test=club start with the target behind the mount. Left click swings the tail.
* index.html?test=shore starts the survival game. On touch use Punch, Grip, Strike, Pack and Drop.

See dist/palaeontology.md for references and evidence limits. Species share body plans. The torso is rigid when falling. Leg segments are integrated separately with distance limits and ground contacts. Tagged survivors retain localized body wounds in the shore save. A wound can pass through hide, muscle and an exposed rib or limb bone. Rest allows tissue to close over several game days. Vital regions are approximations. The combat page shows six frames of a controlled injury and healing test. Full volumetric tissue destruction and digestive simulation are outside this build.

Run node --experimental-loader ./tests/three.mjs tests/trauma.mjs for the injury checks. Run tests/wounds.mjs with the same loader for repeated strikes, recovery and restoration. Chrome scenarios for tests/shore.py include tissue, release, jaws, mauling, point, brace and knuckles.

## The first day

You arrive wearing fitted linen shorts and have no equipment. Walk with WASD, move the mouse to turn (when unlocked, click the canvas to retry pointer lock), sprint with Shift, jump with Space, crouch with C and mute with U. Scroll toward the character to look over their shoulder. Reaching and feeding bring the camera back to show the hands. Watch the food and water meters.

* Find a stone ahead of the start, driftwood toward the sea and loose palm fibre beside the trees. Hold E and pull up to lift an object. Release high to pack, or move sideways and release low to drop. With empty hands, hold either button and swing to punch. Scroll to extend or bring the selected hand back. G switches to open hands. Hold either button over nearby driftwood or a stone and lift to wield it. Swing the same hand, press G to drop, or E to pack. Eat orange fruit with H. Walk inland to the stream and drink with E. A cup carries one drink and a hide waterskin carries three. 5 fills or drinks.
* Tab or B opens the pack. Choose a tab, then a recipe. Drag each material onto its matching outline or select the required ingredients individually. Select owned hand tools to equip them. For buildings, R rotates, E places and X cancels. Materials are spent on placement. E at a shelter sleeps after dusk. B close to it accesses its stash. L drinks collected rain.
* Bind the stone axe. Hold left, raise it with the mouse, then cut down. Keep hitting the notch. Step clear and move alongside the trunk. Chop across both light rings. Collect the sections and the fronds at the crown separately. Take a pick to the basalt cave upriver for flint.
* 0 puts tools away. 1 selects an axe, 2 a spear, 3 a pick, 4 a bow. Guide the spear with the mouse. Left Alt extends the point, the wheel adjusts reach, left drag swings and right drag looks around. Keep the point extended to brace against a charge. Hold left to draw the bow, move the mouse to aim and release to shoot. Arrow speed depends on draw. Pull lodged arrows with E and an upward mouse movement. Spent coatings are lost. Right click to lower without firing. R switches ammunition. A hunter may retaliate. Use two axe cuts to dress the carcass. At a fire, E starts a roast with one wood. Return in ten seconds and use E to collect.
* Woven fibre, hide and reinforced scale layers give 16%, 37% and 57% protection against bites and charges. The strongest layer replaces the earlier one. The scale coat needs the jerkin and costs extra stamina at a run.

When you die, your tools and worn gear stay with you. Half of each loose stack, rounded down, is in a tied pouch where you fell. Follow the compass bearing once hunger and thirst are under control. Lift the pouch to recover its contents. Multiple pouches can persist on the same shore.

The pick breaks stone from outcrops near the beach. Pick up the chips after the strike. Dress a carcass with an axe for more hide or a pick for more meat. Hunters can smell raw meat. A fire gives some cover if you are unladen. Crouch to approach wildlife quietly.

## Wildlife

Look for tracks in soft ground and crouch facing the prints to read which animal left them and where it went. The most recent 400 nearby footfalls can remain visible for up to 46 real-time simulation seconds, with faster erosion in rain. They clear on reload. Approach quietly from behind to reduce the distance at which a hunter notices you.

New survival saves use nine ground residents and the flyer. Old saves retain their rotation to preserve the identity of tames and wounds. Use index.html?test=shore&ecology=15 for a separate save. Find violet dusk pods by the stream. Dream gum and sleep arrows are fictional items. Several hits may be needed on heavier animals. Drowsiness wears off. A sleeping animal can wake after 55 simulation seconds.

Face a grazer with fruit, or a sleeping hunter with roast. Hold G and move the mouse up. Give it room to approach and wait until it takes the food. For a large animal keep holding G and lift again for each additional portion. A Rex needs three roasts and a Brachiosaurus needs four fruit. Release G, then walk away and let the animal follow for a few metres. Running or breaking contact can spook it. Once bonded, G switches between follow and wait. Y releases it. Craft a riding saddle beside a suitable animal. J mounts or dismounts. W rides forward, S backs up, Shift gallops, mouse steers. A heavy bridle unlocks riding hunters and sauropods. Click or press T for a mounted action. Right click or R to strip brush on Triceratops, sweep behind a Brachiosaurus or check for visible predators on Parasaurolophus. Small juveniles cannot carry a rider.

| Family | Use |
| --- | --- |
| Duckbills | A nearby pack animal offsets the cost of running with timber |
| Horned | T near a palm brings the trunk down |
| Armoured | T near a flint seam breaks off three shards |
| Plated | Defend the space around the animal |
| Hunters | Intercept nearby predators |
| Runners | Call out the range to nearby predators |
| Sauropods | Left click or T sweeps low plants behind the animal. Right click or R browses palms. Carry timber and a buildable platform. Build beside the animal in B. The platform gives a stash and the canopy allows resting |
| Pteranodon | Separate flying mount on the southern shore. Hold G and lift roast near its beak, B makes the harness, G mounts. Stash all but two wood. Steer with the mouse, W to accelerate, S to slow, Space to climb, C to descend, G to land. Rest on land between flights |

## Asset sources and limits

The full set of trials includes 30 ground profiles, a rideable flyer and two smaller airborne fishers. The ground animals share anatomy families, procedural limbs and steering. Feet and muscles can still intersect in extreme poses. The palm joints are fixed at two intervals. Collision uses swept tool tips and simple volumes. One active ground companion can work at a time. Other bonded animals can be parked. The world is a single coast. The additional Bloodmoor content in the engine is inactive.

The optional exhibit.html viewer shares the animal renderer. The Blender file contains editable body and limb surfaces with one editable body and leg rig per land family. art/cadence.py bakes 32 samples of seven body channels per stride and 33 keyed samples of leg movement into animals/cycles.json. The game applies those curves as a function of travel and turns, then solves the legs on terrain. Eye details, feet, jaw action, horns and feeding are procedural in the browser. coast.bin stores mesh channels in 16-bit fixed point.

The comparison page places two Chrome views beside early trailer frames. The review clips show three versions of the same approach in silent stepped gameplay at twelve recorded frames per second.

To regenerate from the repository root with Blender 4.3 and Python with numpy, scipy and Pillow installed, use

    python art/skin.py
    blender -b -t 4 --python art/sculpt.py -- 3

The Blender pass numbers select a base, a muscle and pigmentation study, or the finished surface. Check dist/CREDITS.md for inherited assets. Early ARK gameplay and screenshots on Steam (app 346110), its early player inventory guide (Steam item 462248459), and the Natural History Museum Dino Directory informed the design. These are stylised reconstructions with game-scale proportions.

## Rebuilding the ground assets

The game already includes the optimized models, textures and two distant tree views. To reproduce them, use the 1K glTF assets listed under Coastal vegetation in dist/CREDITS.md. Store each as ID.gltf and ID.bin, with JPG maps named ID_Diffuse.jpg, ID_Alpha.jpg and ID_nor_gl.jpg as applicable. Island Tree 02 also uses leaves_diff, leaves_alpha and branches_diff map suffixes.

    blender -b -t 4 --python art/grove.py -- SOURCE
    bash art/packGrove.sh SOURCE

## Chrome tests

Install Python Playwright, point CHROME_PATH at Chrome, then run e.g. python tests/shore.py survival. Pass field, gait, trail, shoreline, recovery, craft, test, gear, bond, mounts, jobs or wall for focused checks. Set SHOTS to an existing directory to save selected frames. The harness steps the simulation at 60 Hz. This does not measure rendered frame rates. Survival begins empty. Gear and mount checks supply materials to isolate specific interactions.

## Wildlife comparisons

Open motion.html#all to compare all 30 land profiles. The images use inspection cameras fitted to each animal. Select Meet on shore to start a separate encounter. On motion.html#pt and #pa, A replays the previous focal animal, B the intermediate one, C the current one. The trials share current controls. The Pteranodon and Parasaurolophus comparison clips use Chrome gameplay with a fixed 60 Hz simulation sampled at 15 fps. Timing in these clips does not measure rendering speed. The left panels are brief excerpts for movement analysis, credited in the viewer. Mounting a Pteranodon, pigments and soft tissue are artistic choices.

Run node --experimental-loader ./tests/three.mjs tests/creatures.mjs with Node 22 to check mesh positions, planted contacts, stepping and support on the full land roster.

## Build 11

Use motion.html#pt-motion and motion.html#pa-motion to compare the new Chrome runs with the trailer excerpts. Watch previous build replays the Build 10 recording. Both runs use the same world, with different inputs and camera positions. Flight footage starts in the air so the bank is visible. The current Parasaurolophus recording uses Shift to accelerate. The earlier mounted clip used W alone. For the new animal, compare the walk with the sprint within the same trial. To reproduce, start index.html?test=passage&pass=c&v=11, hold W and add Shift. Release Shift, brake and try a tight turn. V changes view, O toggles the side camera.

The four sauropods share a renderer and joint solver. Each now has its own axial sections, head anchor, head size and stride length. The Blender exporter reads those parameters from dist/fauna.js. The matched camera page at motion.html#giants shows the two builds without fitting the camera to each animal. These are interpretive reconstructions and the game scales are compressed.

The Parasaurolophus retains the four-footed walk. During a sprint the forefeet remain positioned for possible touchdown but carry no weight, and only the hind pair leave prints. Check loaded contacts when testing a sprint. The movement suite covers all species and runs the sprint, turn and stop sequence at 30, 60 and 120 simulation steps per second. It does not benchmark GPU performance.


## Animation and rendering

The reconstructed skull and mandible are separate from the mantle. The final neck rings follow the skull transform. A moving shoulder pivot and delayed tail response distribute turns down the body. Stance contacts use the local terrain under each toe. The Blender source is in art/rex.py and the generated editable model is in dist/animals/Brinewild.blend.

The vendored Three.js renderer advances its frame counter before scene projection. Preserve this order on upgrades. The previous shadow pass marked dynamic vertex buffers as uploaded for the following frame, so the neck could lag behind its skull even with matching CPU coordinates.

## Build 16 verification

Run `node --experimental-loader ./tests/three.mjs tests/shoulder.mjs` to check palm resistance, glancing contacts and interrupted pushes across 30, 60 and 120 Hz. The Chrome canopy test checks walking, running, getting off and getting back on with both mounts.

Use Blender 4.3 with `blender -b -t 2 --python art/field_spear.py` to rebuild the shaft, grip and chipped point. The exported mesh uses a 1.84 m forward reach in the game's grip coordinates.

`node --experimental-loader ./tests/three.mjs tests/flex.mjs` checks the neck surface through extreme steering and two types of projectile into the Parasaurolophus neck. The Chrome scenarios `pivot`, `canopy`, `shaft` and `jaws` exercise head reversals, walking and charging into a palm, recovery of a lodged arrow and the bite controls. The short comparison videos advance simulation at fixed intervals in Chrome. They do not measure display refresh rate.

## Shore playtest 20

Open `fieldwork/20/index.html` for the Chrome clips and trial links. The clips use fixed simulation steps. Open `index.html?test=shore&ecology=15` for normal play or add `&run=dusk` or `&run=moon` for separate night trials.

Press I within reach of a tame or while riding it. Transfer single supplies or stacks. Active ground companions have independent movement and combat orders. Come resumes following and Wait stops travel. The follow distance scales with animal size. Approach the flank to access the pack after it stops.

Tap either mouse button with empty hands to punch. Craft a torch from one wood and two palm fibre, then press 7 to light or stow it. In the flight trial, press G to mount or start landing, W to accelerate, S to brake, Space to climb and C to dive. Turn with the mouse or A and D.

Run `node --experimental-loader ./tests/three.mjs tests/follow.mjs` to check spacing across sizes and simulation rates. Run `python tests/shore.py companion` for ground orders, cargo, punches and torch crafting.

## Field kit 23

The reference collection guides construction and proportions. The tools are interpretations made for the existing survivor rig. No museum photos are used as textures.

- [South Tyrol Museum of Archaeology, Ötzi’s equipment](https://www.iceman.it/en/oetzi/equipment) shows a forked wooden haft with leather and birch tar, plus how arrows were secured. The museum axe has a copper head. The game adapts the haft to stone.
- [National Museum of Denmark, the Holmegaard bows](https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/the-mesolithic-period/the-stone-age-hunters-bow-and-arrow/the-worlds-oldest-bows/) informed the transition between the grip and the working limbs. The locust version borrows the profile of the elm finds.
- [English Heritage, Grime’s Graves](https://www.english-heritage.org.uk/visit/places/grimes-graves-prehistoric-flint-mine/history/) documents antler picks. The stone-headed alternative matches the resources available on the shore.
- [Schöningen spears](https://en.wikipedia.org/wiki/Sch%C3%B6ningen_spears) provide scale for the shafts. The stone points are separate design choices.

This release defaults to D axe, B pick, A spear, B bow, A arrow and B reed torch with dry tinder. Try #inspect-axe to open the inspector directly. New models start unrated. Earlier model scores and notes stay available beside the relevant letter and appear under previous in subsequent JSON exports. No ratings are uploaded by the app. Run `node tests/rating-migration.mjs` to test this flow.

## Study 25
Press P in the survival game or workshop and open Graphics & sound. The 22 controls are stored under shore-tuning-25 independently of the save and ratings. Automatic resolution uses render scale as a ceiling. On the software renderer the environment map is off. Graphics controls cannot enable a native GPU feature the browser does not provide.

Animal encounters selects impacts, collapses and wounds from contact and tissue state. Selecting A–D pins a comparison. Use automatic responses restores the selector. Tearing starts on D and blood on C. The comparison gallery is in fieldwork/25.

## Crown of Teeth · Study 26

The workshop is disposable. Survival saves and earlier ratings stay on the original origin. Use the same survival URL to resume a save. 0 or the centre belt slot clears both hands, packing a held stone or stick. Z stows or redraws a tool. Hold Z for the belt.

B → Camp → Timber frame starts a single-storey build. In the workshop use Place · Free build. In survival fit the recipe ingredients. Aim near a frame edge to extend it. R rotates or cycles edges, C or scroll changes reach, E confirms, Shift repeats and X cancels. The construction bar follows 1 frame, 2 wattle, 3 timber door, 4 window, 5 log wall, 6 palm roof, 7 fence. E operates a door. K held on an empty unsupported part recovers some materials in survival. Remove dependent pieces before a frame. Roofed frames collect rain and allow resting and storage.

Run python tests/shore.py pickup with CHROME_PATH set for the steep-camera pickup and unarmed checks. The Node cases in tests/tool-roll.mjs and tests/camp.mjs exercise tool orientation and building.

### Build 30 · Jawbone crown and expeditions

In survival, B → Skills shows the next expedition objective at level 13. Complete the three journeys in order to unlock pack space, improved flint arrow yield and improved regional workshop yield. Each subsequent expedition earns a double base yield on the next successful workshop batch. Failed attempts leave the bonus intact. Smoke hide at a fire as an alternative to dressing a predator when game is scarce.

The lower-right title arrows compare M–P against L and older designs. Font licenses are in dist/type. The Chrome run in fieldwork/30 uses regular survival inputs with a stepped clock and no XP or inventory grants. Level 13 was reached on build 29. Two expeditions were completed on that save during development of build 30.

### Build 31 · Three Hearths and the open jaw

After Black Flint, process a fresh batch in Reedwater, Ochre Downs and Cinder Shelf, in any order. Progress is by district, so two chests in the same district count once. Old ordered saves retain their completed legs. M tracks the current circuit. Each workshop needs a chest, a fire and a shelter or palm roof within 8 m of the chest. Load one batch accounts for chest inventory first. Processing is separate and leaves the output in storage.

The title arrows include Q (Almendra) and R (Alegreya). See fieldwork/31 for the Chrome captures. The automated run replayed the early shore on build 29, resumed via the ordinary autosave on build 30 and finished Three Hearths during development of build 31. No XP or supply grants.
