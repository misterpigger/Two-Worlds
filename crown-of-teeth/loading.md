# Tyrannosaurus handling prey

The game uses three separate limits. Closing the jaws determines the initial injury. Holding the bite loads the patch of skin between the teeth. Raising that patch may lift the body if the neck has enough leverage. A bite that penetrates bone need not lift the animal.

## Evidence

* [Gignac and Erickson, 2017](https://www.nature.com/articles/s41598-017-02161-w) modeled adult bite forces of 8,526–34,522 N across the tooth row. These values concern jaw closure.
* [Snively and Russell, 2007, neck muscle reconstructions](https://doi.org/10.1002/ar.20563) found evidence for large muscles raising the head and powerful puncture-and-pull feeding. [Their dynamic model](https://doi.org/10.1666/06059.1) supports rapid movement and tearing with an extended neck. Neither paper supplies a safe carrying capacity for a moving animal.
* The Natural History Museum lists [Tyrannosaurus](https://www.nhm.ac.uk/discover/dino-directory/tyrannosaurus.html) at 7,000 kg, [Parasaurolophus](https://www.nhm.ac.uk/discover/dino-directory/parasaurolophus.html) at 5,000 kg and [Deinonychus](https://www.nhm.ac.uk/discover/dino-directory/deinonychus.html) at 100 kg. These are representative estimates. Brinewild deliberately mixes animals from different times and places. The trials explore the mechanics of hypothetical encounters.

## Game assumptions

For the mounted Rex, the model budgets 0.094 m times body weight for the extra moment available at the shoulder after holding up its own head. At full stamina that comes to about 6.46 kN·m. The game divides that by gravity and the distance from the base of the neck to the bite when it lands. At a three-metre reach this permits about 219 kg with a good grip. Holding a 5,000 kg animal at the same reach would take about 147 kN·m even before it struggles. The moment allowance and grip coefficients are tuning choices. They are open to revision as evidence improves.

A limb or tail grip reduces the allowance to 58%. Armour can prevent a grip. Initial stamina affects the lift decision, which stays fixed through the bite. Continued exertion drains stamina. Once the grip fails, gravity takes over. The simulation transfers movement through a triangle of the prey's skin, with a damped body swing and unloaded feet. Drag depends on the mass ratio, the number and condition of planted feet, obstructions and head movement. It approximates traction. The body uses procedural animation to articulate its joints.

The other mass entries in dist/purchase.js use the [museum directory](https://www.nhm.ac.uk/discover/dino-directory.html) where available. Values for Apatosaurus, Carnotaurus, Corythosaurus, Kentrosaurus, Miragaia, Ouranosaurus, Sauropelta, Stegosaurus, Stygimoloch and Therizinosaurus are provisional gameplay estimates. The older response weights in anatomy.js still govern wound response and locomotion.


## Resistance and release

The simulated pull depends on the feet carrying weight. A lifted animal twists about the bite with a lag from accelerating the jaw. It gathers one leg while extending the other, reaches for the surface on descent and compresses its legs according to landing speed. The speed at the teeth is sampled in world space. A release keeps part of that velocity, capped by the available lifting capacity. Reversing a loaded stroke builds shear over the same wound. Turning slowly gives that load time to dissipate.

The tooth, skin and solid jaw tests are separate. A local displacement of the hide approximates compression. The carcass check compares overlapping skull and jaw sections with vertices of the fallen skin. Small intersections between samples can still occur. These are game approximations. The damage thresholds and times for struggling or losing a grip are tuning values.

Scutes transmit some crush force. Repeated hits build stress near the impact in body coordinates. This is a local damage state with surface wear. Plates do not fracture into individually simulated fragments. Legs can lose support or sever below the knee. Severing remains fatal in this build.
