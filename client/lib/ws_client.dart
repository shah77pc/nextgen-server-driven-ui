import 'dart:async';
import 'dart:convert';

import 'package:web_socket_channel/web_socket_channel.dart';
import 'package:web_socket_channel/status.dart' as status;

import 'scene.dart';

/// Holds the connection to the backend and the current scene.
/// Applies `scene`, `patch` and `remove` messages the server pushes.
/// The client makes no layout decisions here — it only merges server state.
class SceneClient {
  final Uri url;
  SceneClient(this.url);

  WebSocketChannel? _ch;
  StreamSubscription? _sub;
  Timer? _retry;

  final _sceneCtrl = StreamController<Scene>.broadcast();
  Stream<Scene> get scenes => _sceneCtrl.stream;

  double _cw = 900, _ch0 = 600;
  final Map<String, Comp> _byId = {};
  final List<String> _order = []; // stable stacking order

  bool get connected => _ch != null;

  void connect() {
    _retry?.cancel();
    try {
      final ch = WebSocketChannel.connect(url);
      _ch = ch;
      _sub = ch.stream.listen(
        _onMessage,
        onDone: _scheduleReconnect,
        onError: (_) => _scheduleReconnect(),
        cancelOnError: true,
      );
    } catch (_) {
      _scheduleReconnect();
    }
  }

  void _scheduleReconnect() {
    _sub?.cancel();
    _ch = null;
    _retry?.cancel();
    _retry = Timer(const Duration(seconds: 1), connect);
  }

  void _onMessage(dynamic raw) {
    Map<String, dynamic> msg;
    try {
      msg = jsonDecode(raw as String) as Map<String, dynamic>;
    } catch (_) {
      return;
    }
    switch (msg['t']) {
      case 'scene':
        _byId.clear();
        _order.clear();
        final canvas = msg['canvas'] as Map<String, dynamic>?;
        _cw = (canvas?['w'] as num?)?.toDouble() ?? _cw;
        _ch0 = (canvas?['h'] as num?)?.toDouble() ?? _ch0;
        for (final c in (msg['components'] as List? ?? [])) {
          final comp = Comp.fromJson(c as Map<String, dynamic>);
          _byId[comp.id] = comp;
          _order.add(comp.id);
        }
        break;
      case 'patch':
        for (final c in (msg['components'] as List? ?? [])) {
          final j = c as Map<String, dynamic>;
          final id = j['id'] as String;
          final comp = Comp.fromJson(j, base: _byId[id]);
          if (!_byId.containsKey(id)) _order.add(id);
          _byId[id] = comp;
        }
        break;
      case 'remove':
        for (final id in (msg['ids'] as List? ?? [])) {
          _byId.remove(id);
          _order.remove(id);
        }
        break;
      default:
        return;
    }
    _emit();
  }

  void _emit() {
    _sceneCtrl.add(Scene(_cw, _ch0, [for (final id in _order) _byId[id]!]));
  }

  /// Tell the backend a component was tapped. Backend decides the reaction.
  void sendTap(String id) {
    _ch?.sink.add(jsonEncode({'t': 'tap', 'id': id}));
  }

  void dispose() {
    _retry?.cancel();
    _sub?.cancel();
    _ch?.sink.close(status.goingAway);
    _sceneCtrl.close();
  }
}
