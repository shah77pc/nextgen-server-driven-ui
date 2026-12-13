# NextGen Server-Driven UI

NextGen is a local prototype for rendering a scene whose layout and animation updates are decided by a Node.js backend. A Flutter client receives full scenes and incremental patches over WebSocket, draws the components, and reports taps. The server contains 50 effect modules and rotates through them automatically or on a Next tap.

## Architecture

```mermaid
flowchart LR
  E[Effect modules] -->|init and step| D[Director state and snapshot]
  D -->|scene and patch JSON| W[WebSocket server]
  W --> C[Flutter SceneClient]
  C -->|ordered components| V[Animated Flutter widgets]
  V -->|tap ID| C
  C -->|tap JSON| W
  W --> D
  H[HTTP /next and /push] --> W
```

The director keeps the current effect, tick count, and a snapshot keyed by component ID. Each effect exports `meta`, `init(state)`, and `step(state, tick)`. `init` returns a full component list; `step` returns changed components. The director merges each patch into its snapshot so a client that reconnects receives the current full state. Effects are loaded in filename order from `server/effects/*.js`.

The design canvas is 1000 × 680 logical pixels. The Flutter screen scales that canvas to fit with `FittedBox`; it does not calculate element positions. Flutter's `AnimatedPositioned`, `AnimatedContainer`, `AnimatedRotation`, and `AnimatedOpacity` interpolate to values supplied by the server. The client does perform the interpolation between server updates.

## Message protocol

Messages are JSON objects with a `t` type. The server sends a full `scene` immediately when a WebSocket connects:

```json
{
  "t": "scene",
  "canvas": { "w": 1000, "h": 680 },
  "components": [
    { "id": "title", "widget": "text", "x": 40, "y": 30, "w": 400, "h": 40, "text": "Example", "color": "#ffffff", "fontSize": 28 }
  ]
}
```

`patch` carries partial component objects. The client merges each object into the component with the same `id`, or appends a new component when its ID is new. `remove` carries an `ids` array and removes those components from the client scene. The current effect director emits `scene` and `patch`; the client also implements `remove` for pushed messages.

```json
{ "t": "patch", "components": [{ "id": "title", "x": 60, "duration": 600, "curve": "easeOut" }] }
```

Client taps are sent as `{ "t": "tap", "id": "__next" }`. The server handles `__next`, `btn`, and `next` as effect-advance IDs; other tap IDs currently have no server response.

Components use `id` and `widget` (`box`, `text`, `button`, or `icon`) plus optional server-controlled fields: `x`, `y`, `w`, `h`, `color`, `textColor`, `text`, `fontSize`, `icon`, `gradient`, `radius`, `opacity`, `angle`, `shadow`, `borderWidth`, `borderColor`, `duration`, and `curve`. `duration` is milliseconds; `angle` is turns. The client recognizes `easeInOut`, `easeOut`, `linear`, `bounceOut`, and `elastic` curves. Component defaults and JSON parsing are defined in `client/lib/scene.dart`.

## Control endpoints and configuration

The Node server exposes the WebSocket on the same HTTP listener as two local control endpoints:

| Control | Behavior |
| --- | --- |
| `POST /next` | Advance to the next effect and broadcast a full scene. |
| `POST /push` | Broadcast a JSON message to connected clients. If `t` is absent, wrap the object as one component in a `patch` message. |

`/push` accepts arbitrary JSON without schema validation. A pushed message only changes the director's stored snapshot if it also passes through the director; direct broadcasts from `/push` do not update that snapshot, so a reconnect may return to the director's current state. This is a prototype control path.

| Setting | Default | Purpose |
| --- | --- | --- |
| Server `HOST` | `127.0.0.1` | Listener interface. |
| Server `PORT` | `8080` | HTTP and WebSocket port. |
| Server `FRAME_MS` | `700` | Milliseconds between server frame calls. |
| Flutter `WS_URL` | `ws://localhost:8080` | Backend endpoint, set with `--dart-define`. |

The director switches effects after more than 20 frames on one effect. The server permits browser Origin values for localhost and loopback addresses. Native clients can connect without an Origin header. These checks do not authenticate a caller; keep the listener on a trusted local machine.

## Run locally

With Node.js, npm, and a compatible Flutter SDK installed, start the backend:

```sh
cd server
npm ci
npm start
```

In a second terminal, generate the Flutter platform runners and launch the client:

```sh
cd client
flutter create . --platforms=web,windows
flutter pub get
flutter run -d chrome
```

For a different endpoint, add `--dart-define=WS_URL=ws://host:port` to `flutter run`. A local control example is `curl -X POST http://127.0.0.1:8080/next`. [RUN.md](RUN.md) contains the short command reference.

For a release web build, run `flutter build web --release --no-tree-shake-icons`. The scene protocol supplies icon codepoints at runtime, so Flutter needs the Material Icons font available in the build.

## Source map

| Path | Role |
| --- | --- |
| `server/server.js` | HTTP controls, WebSocket connections, broadcast loop, and frame timer. |
| `server/director.js` | Effect loader, authoritative snapshot, patch merge, auto-advance, and tap handling. |
| `server/effects/` | 50 modules defining scene initialization and frame updates. |
| `server/scene.js` | Separate scene-building helpers; the current server imports the director, not this file. |
| `client/lib/ws_client.dart` | WebSocket connection, one-second reconnect timer, scene/patch/remove merge, and tap send. |
| `client/lib/scene.dart` | Component model, JSON defaults, color/curve parsing. |
| `client/lib/main.dart` | Flutter entry point, fitted canvas, and animated component rendering. |
| `client/test/widget_test.dart` | Widget smoke test with network connection disabled. |

## Verification

Node syntax checks passed for all 53 server JavaScript files, and the director imported all 50 effect modules. `flutter analyze` and `flutter test` passed. Local HTTP checks confirmed that `/push` accepted a loopback browser origin and rejected an unrelated origin; a local WebSocket connected while an unrelated browser origin was rejected. The widget test covers application startup without a network connection.

Run the server on a trusted local machine. Its HTTP controls accept requests from local clients without authentication or request-size enforcement.
