# Bloodmoor & Crown of Teeth

Two games in separate folders. Open this entire folder in Claude Code or Codex. The included local Git repository has a main branch and named snapshots. No account or hosting settings are included. Keep this project private while reviewing assets and voice licensing.

## Play locally
From the top folder run the following in two terminals. Use Python 3 (on Windows you can use py instead of python3). Separate ports keep browser saves apart. Leave the servers running while playing.

    python3 -m http.server 8042 --bind 127.0.0.1 --directory bloodmoor/dist
    python3 -m http.server 8043 --bind 127.0.0.1 --directory crown-of-teeth/dist

- [Bloodmoor 428 game](http://127.0.0.1:8042/play.html) · [Fighter studies](http://127.0.0.1:8042/)
- [Crown of Teeth survival](http://127.0.0.1:8043/play/index.html) · [Flight practice](http://127.0.0.1:8043/play/index.html?run=soar) · [Comparison gallery](http://127.0.0.1:8043/)

Use a WebGL2 browser. Some resources such as web fonts may need internet. A fresh origin starts with fresh browser storage. Browser saves and private site access do not travel with the source.

## Work together

Use a new empty **private** GitHub repository. Keep the existing Bloodmoor Pages repository separate. A person signed into GitHub can create the private repository, then run these commands from this folder, substituting its real URL.

    git remote add origin https://github.com/OWNER/REPOSITORY.git
    git push -u origin main
    git push origin --tags

Connect both coding tools to that repository and use separate checkouts. For example, start Claude on claude/shore and Codex on codex/duel. Before each task pull main, create a fresh branch and record the game, files and intended change in the PR. Review the diff, tests and captures before merging. Each assistant needs to fetch the latest main to see merged work. Chats are separate.

## Restore a checkpoint without overwriting current work

    git worktree add --detach ../bloodmoor-428 bloodmoor-428
    git worktree add --detach ../crown-basalt crown-basalt
    git worktree add --detach ../crown-whitewake crown-whitewake

The first snapshot holds Bloodmoor alone. The other two retain it alongside successive survival builds. In crown-basalt, serve crown-of-teeth/dist and open /index.html. The older survival build has extra modeling scripts and fieldwork material. The current survival entry moved to /play/index.html. Do not mix asset trees between versions. These are curated source snapshots, not the original upstream commit graph.
