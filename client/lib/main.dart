import 'package:flutter/material.dart';

import 'scene.dart';
import 'ws_client.dart';

// Backend endpoint. Override at build/run time with:
//   --dart-define=WS_URL=ws://host:port
const _wsUrl = String.fromEnvironment('WS_URL', defaultValue: 'ws://localhost:8080');

void main() => runApp(const NextGenApp());

class NextGenApp extends StatelessWidget {
  const NextGenApp({super.key, this.connectToServer = true});

  final bool connectToServer;
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'nextgen',
      debugShowCheckedModeBanner: false,
      home: SceneScreen(connectToServer: connectToServer),
    );
  }
}

class SceneScreen extends StatefulWidget {
  const SceneScreen({super.key, this.connectToServer = true});

  final bool connectToServer;
  @override
  State<SceneScreen> createState() => _SceneScreenState();
}

class _SceneScreenState extends State<SceneScreen> {
  late final SceneClient _client;
  Scene _scene = Scene.empty;

  @override
  void initState() {
    super.initState();
    _client = SceneClient(Uri.parse(_wsUrl));
    _client.scenes.listen((s) => setState(() => _scene = s));
    if (widget.connectToServer) _client.connect();
  }

  @override
  void dispose() {
    _client.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF010409),
      body: Center(
        // The whole design canvas scales to fit the window. Component
        // coordinates stay exactly as the server sent them.
        child: FittedBox(
          fit: BoxFit.contain,
          child: SizedBox(
            width: _scene.canvasW,
            height: _scene.canvasH,
            child: Stack(
              clipBehavior: Clip.hardEdge,
              children: [
                for (final c in _scene.components)
                  _AnimatedComp(
                    key: ValueKey(c.id),
                    comp: c,
                    onTap: () => _client.sendTap(c.id),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Renders one component. Position/size animate via [AnimatedPositioned];
/// color/radius via [AnimatedContainer]. Duration and curve both come from
/// the server, so the backend owns the animation, not the client.
class _AnimatedComp extends StatelessWidget {
  final Comp comp;
  final VoidCallback onTap;
  const _AnimatedComp({super.key, required this.comp, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final d = Duration(milliseconds: comp.durationMs);
    return AnimatedPositioned(
      duration: d,
      curve: comp.curve,
      left: comp.x,
      top: comp.y,
      width: comp.w,
      height: comp.h,
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedRotation(
          duration: d,
          curve: comp.curve,
          turns: comp.angle,
          child: AnimatedOpacity(
            duration: d,
            curve: comp.curve,
            opacity: comp.opacity.clamp(0.0, 1.0),
            child: _body(d),
          ),
        ),
      ),
    );
  }

  // Shared box decoration used by box/button/icon: fill or gradient, radius,
  // optional border and drop shadow — all server-controlled, all animatable.
  BoxDecoration _decoration() {
    final g = comp.gradient;
    return BoxDecoration(
      color: g == null ? comp.color : null,
      gradient: g == null
          ? null
          : LinearGradient(
              colors: g,
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
      borderRadius: BorderRadius.circular(comp.radius),
      border: comp.borderWidth > 0
          ? Border.all(color: comp.borderColor, width: comp.borderWidth)
          : null,
      boxShadow: comp.shadow > 0
          ? [
              BoxShadow(
                color: (g == null ? comp.color : g.last).withValues(alpha: 0.55),
                blurRadius: comp.shadow,
                spreadRadius: comp.shadow / 6,
              ),
            ]
          : null,
    );
  }

  Widget _body(Duration d) {
    switch (comp.widget) {
      case 'text':
        return Align(
          alignment: Alignment.centerLeft,
          child: Text(
            comp.text ?? '',
            style: TextStyle(
              color: comp.color,
              fontSize: comp.fontSize,
              fontWeight: FontWeight.w600,
            ),
          ),
        );
      case 'icon':
        {
          // Codepoint is chosen by the backend at runtime, so this cannot be const.
          // ignore: non_const_argument_for_const_parameter
          final icon = IconData(comp.iconCode ?? 0xe3af, fontFamily: 'MaterialIcons');
          return Center(
            child: Icon(icon, color: comp.color, size: comp.fontSize),
          );
        }
      case 'button':
        return AnimatedContainer(
          duration: d,
          curve: comp.curve,
          decoration: _decoration(),
          alignment: Alignment.center,
          child: Text(
            comp.text ?? '',
            style: TextStyle(
              color: comp.textColor,
              fontSize: comp.fontSize,
              fontWeight: FontWeight.w600,
            ),
          ),
        );
      case 'box':
      default:
        return AnimatedContainer(
          duration: d,
          curve: comp.curve,
          decoration: _decoration(),
        );
    }
  }
}
