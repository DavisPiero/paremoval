# PAREMOVAL: decisions

One line each: date, decision, reason.

- 2026-12-24: Vite build (not NIGHTSHIFT's no-build approach). Rapier, Socket.IO and a shared client/server folder need a bundler; Vite is the lightest standard one.
- 2026-12-24: One simulation in `shared/sim/`, run by client, server and benches. This is the brief's "single-player uses the same systems", and it lets single-player run on Pages with no server.
- 2026-12-24: Player is a Rapier kinematic character controller with our own velocity, not a dynamic rigid body. Predictable, cheap and easy to replay on the server for prediction.
- 2026-12-24: The simulation runs at 60 steps a second. It matches most screens, and later network ticks can be a divisor (20 or 30 Hz).
- 2026-12-24: Wall contacts remove only the velocity pushing into the wall, and contacts below step height are ignored. Zeroing speed on any hit made players stall on tiny snags and stopped auto-step from working.
- 2026-12-24: The Rapier "compat" build (physics engine embedded in the JavaScript) for now. One file, works in Node and the browser. Switch to the separate .wasm build when download size matters.
- 2026-12-24: Folders are created only when they hold real code, not the brief's full empty tree. Empty folders pretend to be progress, and git can't store them anyway.
- 2026-12-24: Playwright pinned at 1.49.1, which matches the Chromium already cached on this Mac, so no browser download.
- 2026-12-25: Repo public, game on GitHub Pages, built by GitHub Actions (David). Pages from a private repo needs a paid plan.
- 2026-12-25: Free hosting only for the multiplayer server, and the server sleeping is fine (David). The client will say when it is waking the server.
- 2026-12-25: Pages publishes from the Phase 1 branch until it is merged, so the site could go live without merging before sign-off. Removed at the merge, same day.
- 2026-12-25: Phase 1 signed off (David).
