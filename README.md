# NextGen Server-Driven UI

NextGen is a local prototype in which a Node.js backend owns the scene graph and animation clock. A Flutter client renders the scene it receives over WebSocket and sends tap events back to the server. The backend includes 50 effect modules, from orbits and flow fields to gauges, typography, and transitions.

## Architecture

| Part | Responsibility |
| --- | --- |
| `server/server.js` | Serves the WebSocket connection and local `/push` and `/next` controls. |
| `server/director.js` | Loads effect modules, advances effects, and produces scene/frame messages. |
| `server/scene.js` | Defines the scene data sent to clients. |
| `server/effects/` | Contains 50 independently named visual effects. |
| `client/lib/` | Connects to the backend and paints the received scene in Flutter. |

The client connects to `ws://localhost:8080` by default. The server binds to `127.0.0.1:8080` unless configured otherwise. Browser WebSocket and HTTP requests are accepted from loopback origins; native clients can connect without an Origin header.

## Behavior

- On connection, the server sends the current scene to the client.
- A server-side timer drives animation frames, so the client does not choose effect state or timing.
- `POST /next` advances to the next effect. `POST /push` broadcasts a JSON scene message to connected clients.
- Tap events travel from the Flutter client to the server, which handles them and broadcasts the resulting update.

## Run and verify

The repository contains source files and dependency lockfiles. Generated Flutter platform runners and build output are omitted. See [RUN.md](RUN.md) for the exact setup commands and endpoint override.

The source passed Node syntax and import checks, `flutter analyze`, and the Flutter widget test. Local HTTP and WebSocket checks confirmed that loopback origins connect while unrelated browser origins are rejected. These checks do not establish visual correctness for every effect.

## Scope

This is a local prototype. The HTTP controls have no user authentication, so the server should remain on a trusted local machine. No production deployment or public-network security model is included.
