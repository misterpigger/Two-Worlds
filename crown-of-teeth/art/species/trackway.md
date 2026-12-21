# Crown of Teeth • field study IV

The island uses metre units. The table measures the visible animal after settling for eight frames at 60 Hz with its body aligned to the Z axis. The first column links to each London Natural History Museum entry. Head angle and tail feathers can change the projected length, especially mid-stride. The museum lengths give a scale for the reconstruction. They are estimates of whole animals, not a prescription for every individual.

| Animal | Museum length | Island length | Standing hip joint |
| --- | ---: | ---: | ---: |
| [Caudipteryx](https://www.nhm.ac.uk/discover/dino-directory/caudipteryx.html) | 1 m | 1.00 m | 0.32 m |
| [Deinonychus](https://www.nhm.ac.uk/discover/dino-directory/deinonychus.html) | 3.4 m | 3.60 m | 0.85 m |
| [Utahraptor](https://www.nhm.ac.uk/discover/dino-directory/utahraptor.html) | 5.5 m | 5.50 m | 1.09 m |
| [Gallimimus](https://www.nhm.ac.uk/discover/dino-directory/gallimimus.html) | 6 m | 6.01 m | 1.42 m |
| [Therizinosaurus](https://www.nhm.ac.uk/discover/dino-directory/therizinosaurus.html) | 10 m | 9.56 m | 2.16 m |
| [Brachiosaurus](https://www.nhm.ac.uk/discover/dino-directory/brachiosaurus.html) | 22 m | 21.91 m | 4.19 m |
| [Tyrannosaurus](https://www.nhm.ac.uk/discover/dino-directory/tyrannosaurus.html) | 12–13 m | 12.51 m | 2.86 m |

The Tyrannosaurus row measures the default rig. The Basalt geometry uses the same scene scale and can differ slightly. These hip heights are animation anchors. The rider and saddle must still fit a light mount, so Deinonychus represents a large individual. The Therizinosaurus reconstruction holds its neck upright, which shortens the horizontal projection.

## Stride choices

- [Alexander, Nature 261 (1976)](https://www.nature.com/articles/261129a0) related relative stride length to dimensionless walking speed. Here a full stride runs from one left foot contact to the next. The inverse estimate is a starting point for selecting cadence, with reach and stability constraints from the actual rigs. Forward speed comes from the game.
- [Navarro-Lorbés et al., Scientific Reports 11, 23095 (2021)](https://www.nature.com/articles/s41598-021-02557-9) document long strides and close foot placement in the La Torre trackways. These trackmakers offer comparisons for fast bipedal running. Their exact identities are uncertain. The study animals use narrower tracks on a straight run, widen the stance in turns and shorten stance time as speed rises. The heavy Therizinosaurus keeps support.
- [Bishop et al., Science Advances (2021)](https://doi.org/10.1126/sciadv.abi7348) found a dynamic role for tail flexion in simulated Coelophysis runs. Here a linked tail trails pelvis turns, with reduced compliance in the raptors. Eye stabilization, shoulder motion, braking, feather response and combat are artistic reconstructions.
- For a reproducible check, run `node --experimental-loader ./tests/three.mjs tests/trackway.mjs` from the study root. The test checks the displayed lengths, heavy landing events, idle silence and five bipedal rigs on uneven ground during sprints, tight turns, reversals and stops at 30, 60 and 120 simulation steps per second. It tests animation stability independently of display or GPU speed.
