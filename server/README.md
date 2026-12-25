# Server

The multiplayer server: Node.js and Socket.IO, running the same `shared/sim/` simulation as
the game. Start it with `npm run server` (port 8790), or let `./run.sh` do it.

- `index.js`: connections, crew codes, limits and the 60-steps-a-second clock.
- `room.js`: one crew in one building. Clients send key presses, never positions.

Putting it online (free): `render.yaml` in the project root describes it to Render. Then set the
GitHub Actions variable `SERVER_URL` to its address and publish again.
