# Shehryar Raza: Portfolio

A dark red portfolio that a swarm of cursor "agents" builds live, the way a design canvas would. Each agent flies to an element, draws a blue selection box with its size, and types the text in. A control bar shows agents, layers built, Touring (auto-scroll), speed (1x/2x/4x) and Skip (×). At the end it shows "Rebuilt by N agents in Xs" with Go live and Replay buttons.

## Run
Double-click `index.html`, or serve it:

    python -m http.server 5510

## Edit
- `index.html`: all content. Any element with class `L` becomes a layer the agents build.
- `style.css`: colours are at the top (`--red`, `--sel` for the selection blue).
- `script.js`: the build engine (`COLORS` = cursor colours; stage text for the pipeline tabs is in `STAGES`).
- `assets/shehryar.jpg`: photo (shown red-tinted).
