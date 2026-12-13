# Run the local prototype

The Node.js server owns the scene state and animation frames. A Flutter client receives scene updates over WebSocket. The source contains 50 effect modules under `server/effects`.

## Server

With Node.js and npm installed:

```sh
cd server
npm ci
npm start
```

The server listens on `127.0.0.1:8080` by default. `PORT` and `FRAME_MS` are optional environment variables. `HOST` can change the listening interface, but the control endpoints are unauthenticated; keep this demo on a trusted local machine.

`POST /next` advances the effect. `POST /push` broadcasts a JSON scene message. The Flutter client also sends tap events over WebSocket.

## Flutter client

This source-only repository omits generated platform runners. With a compatible Flutter SDK installed, generate them in `client`, then run the app:

```sh
cd client
flutter create . --platforms=web,windows
flutter pub get
flutter run -d chrome
```

The client connects to `ws://localhost:8080` by default. For a different endpoint, pass `--dart-define=WS_URL=ws://host:port` to `flutter run`. The server allows browser origins on localhost or loopback addresses; native clients may omit an Origin header.

## Checks

```sh
cd server
node --check server.js
cd ../client
flutter analyze
flutter test
```

These checks passed on the source at publication. A full visual review of every effect has not been completed.
