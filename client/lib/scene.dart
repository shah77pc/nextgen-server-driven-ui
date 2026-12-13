import 'package:flutter/material.dart';

/// One component in the scene. Pure data decoded from the server's JSON.
/// The client never invents any of these values.
class Comp {
  final String id;
  final String widget; // box | text | button | icon
  final double x, y, w, h;
  final Color color;
  final Color textColor;
  final String? text;
  final double fontSize;
  final double radius;
  final double opacity;
  final double angle; // rotation in turns (1.0 = 360°)
  final List<Color>? gradient; // >=2 colors -> linear gradient fill
  final double shadow; // blur radius of a drop shadow, 0 = none
  final double borderWidth;
  final Color borderColor;
  final int? iconCode; // Material icon codepoint for widget "icon"
  final int durationMs; // how long the client animates INTO this state
  final Curve curve;

  const Comp({
    required this.id,
    required this.widget,
    required this.x,
    required this.y,
    required this.w,
    required this.h,
    required this.color,
    required this.textColor,
    required this.text,
    required this.fontSize,
    required this.radius,
    required this.opacity,
    required this.angle,
    required this.gradient,
    required this.shadow,
    required this.borderWidth,
    required this.borderColor,
    required this.iconCode,
    required this.durationMs,
    required this.curve,
  });

  /// Build from JSON, falling back to [base] (the previous state of this id)
  /// so a patch only needs to carry the fields that changed.
  factory Comp.fromJson(Map<String, dynamic> j, {Comp? base}) {
    double n(String k, double d) => (j[k] as num?)?.toDouble() ?? d;
    List<Color>? grad = base?.gradient;
    if (j['gradient'] is List) {
      final list = (j['gradient'] as List)
          .map((e) => _color(e, Colors.transparent))
          .toList();
      grad = list.length >= 2 ? list : null;
    } else if (j.containsKey('gradient')) {
      grad = null; // explicit null clears it
    }
    return Comp(
      id: j['id'] as String,
      widget: (j['widget'] as String?) ?? base?.widget ?? 'box',
      x: n('x', base?.x ?? 0),
      y: n('y', base?.y ?? 0),
      w: n('w', base?.w ?? 0),
      h: n('h', base?.h ?? 0),
      color: _color(j['color'], base?.color ?? Colors.transparent),
      textColor: _color(j['textColor'], base?.textColor ?? Colors.white),
      text: (j['text'] as String?) ?? base?.text,
      fontSize: n('fontSize', base?.fontSize ?? 16),
      radius: n('radius', base?.radius ?? 0),
      opacity: n('opacity', base?.opacity ?? 1),
      angle: n('angle', base?.angle ?? 0),
      gradient: grad,
      shadow: n('shadow', base?.shadow ?? 0),
      borderWidth: n('borderWidth', base?.borderWidth ?? 0),
      borderColor: _color(j['borderColor'], base?.borderColor ?? Colors.white24),
      iconCode: (j['icon'] as num?)?.toInt() ?? base?.iconCode,
      durationMs: (j['duration'] as num?)?.toInt() ?? 300,
      curve: _curve(j['curve'] as String?),
    );
  }

  static Color _color(dynamic v, Color fallback) {
    if (v is! String || v.isEmpty) return fallback;
    var s = v.replaceFirst('#', '');
    if (s.length == 6) s = 'FF$s';
    final n = int.tryParse(s, radix: 16);
    return n == null ? fallback : Color(n);
  }

  static Curve _curve(String? name) {
    switch (name) {
      case 'linear':
        return Curves.linear;
      case 'easeOut':
        return Curves.easeOut;
      case 'bounceOut':
        return Curves.bounceOut;
      case 'elastic':
        return Curves.elasticOut;
      case 'easeInOut':
      default:
        return Curves.easeInOut;
    }
  }
}

/// The full scene: a design canvas plus an ordered list of components.
class Scene {
  final double canvasW, canvasH;
  final List<Comp> components;
  const Scene(this.canvasW, this.canvasH, this.components);

  static const empty = Scene(900, 600, []);
}
