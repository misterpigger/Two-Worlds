# Handoff for Claude Code and Codex

The owner originally developed Bloodmoor with Claude and then iterated on combat and forked a dinosaur survival game with Codex. Keep both playable and independently deployable. Start by reading README.md, inspecting git status and running the smoke checks. Ask which game to work on if unspecified. Leave the other game's folder alone unless explicitly asked to port a change. Never deploy from this copy without a release request.

## Bloodmoor
The latest local fighter study is 428 at c5978df. The main game is bloodmoor/dist/play.html with substantial inline code, trials.js, motion400 modules for stance, load, footwork and contact, and local art and vendor files. Preserve mouse-driven swings, control bindings, grapple and throw momentum and the existing look of armor. Test with a moving opponent, including close contact, fast turns and recovery. No claim that this is identical to GitHub Pages.

## Crown of Teeth
Formerly Brinewild. The Basalt survival snapshot 9261c11 includes rider dismount and flight harness fixes. Whitewake 68f0a35 is the latest private field study. The owner wants comparisons in motion before promoting new animal assets. Preserve the Basalt rex and existing builds. No changes were made to public releases during this handoff.

Edit crown-of-teeth/dist/play directly. The browser serves ES modules. survive.js ties input, motion and saves together. Inspect fauna.js and fauna-b.js for animal variants, camp.js for placement, journal.js for the pack, lore.js for progression, frontier.js for regional workshops and chart.js for guidance. The Divide uses divide.js, wilds.js, flightline.js and whitewake.js. Look under art for editable study sources. Keep old save IDs and existing deterministic spawns stable.

Priorities are physical contact, accurate scale and anatomy, intentional pickup and tool motion, natural foot planting, a legible survival economy and a reason to explore. Keep first and third person and touch usable. Compare changes in the real game camera. No automatic public rollout of studies. Long-term multiplayer remains open.

The last work covered five animal motion comparisons, large animal steps, reduced turn shuffling, settlement building, Three Hearths, the Long Walk, and the Great Divide. In survival B opens the pack and M opens the chart. Travel gear unlocks at 7, 9 and 10. After the Long Walk follow Sheet III to fletch at Kite Meadow, coat arrows at Whitewake Bank and land inside the meadow via both gates for a five-drink waterskin.

## Verification and next task
Run from the root with modern Node.

    node bloodmoor/tests/activation.mjs
    cd crown-of-teeth
    node --experimental-loader ./tests/three.mjs tests/longwalk.mjs
    node --experimental-loader ./tests/three.mjs tests/jobs.mjs

With Python Playwright and Chromium installed, from crown-of-teeth run python3 tests/footing.py and python3 tests/divide.py. CHROME_PATH can point at an installed Chrome. Read the fixtures before interpreting results. The previous flight integration test used prepared materials, crafted travel gear, placed workshops and simulated inputs at fixed timesteps. It did not establish the balance of a fresh run or hardware FPS. Next useful independent check is a fresh no-grants run through both routes, logging resource bottlenecks and any loss of progress after reload. Report bottlenecks before changing progression.

See CHECKPOINTS.md for historical source IDs and summaries. This handoff excludes personal conversations, site credentials, untracked scratch work and generated caches. It is not a license grant for third-party content. Retain credits and check asset terms before publishing.
