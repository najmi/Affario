import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

import '../api/public_api_service.dart';

/// Anonymous, best-effort counts. Deduplication lasts for this app process only.
/// No persistent identifier, retry queue, user id, query, or location is sent.
class OfferImpressionSession {
  OfferImpressionSession({Future<void> Function(String)? send})
      : _send = send ?? _sendToApi;

  static final instance = OfferImpressionSession();
  static const maxOffers = 1000;
  final Future<void> Function(String) _send;
  final Set<String> _attempted = {};

  bool isFinished(String id) =>
      _attempted.contains(id) || _attempted.length >= maxOffers;

  Future<void> record(String id) async {
    if (isFinished(id)) return;
    _attempted.add(id);
    try {
      await _send(id);
    } catch (_) {
      // Do not retry or interrupt browsing when telemetry is unavailable.
    }
  }

  static Future<void> _sendToApi(String id) async {
    final api = PublicApiService();
    try {
      await api.recordOfferImpression(id);
    } finally {
      api.close();
    }
  }
}

/// Enables measurement for the running application, not isolated previews.
class OfferImpressionScope extends InheritedWidget {
  const OfferImpressionScope(
      {super.key, required this.session, required super.child});

  final OfferImpressionSession session;

  static OfferImpressionSession? maybeOf(BuildContext context) => context
      .dependOnInheritedWidgetOfExactType<OfferImpressionScope>()
      ?.session;

  @override
  bool updateShouldNotify(OfferImpressionScope oldWidget) =>
      session != oldWidget.session;
}

/// Qualified exposure: at least half of a card for one continuous second.
/// A shared 250 ms sampler avoids a timer per card and ignores scrolling,
/// clipped/offstage cards, inactive tabs, covered routes, and background apps.
class OfferImpression extends StatefulWidget {
  const OfferImpression({
    super.key,
    required this.offerId,
    required this.child,
    this.session,
  });

  final String offerId;
  final Widget child;
  final OfferImpressionSession? session;

  @override
  State<OfferImpression> createState() => _OfferImpressionState();
}

class _OfferImpressionState extends State<OfferImpression>
    with WidgetsBindingObserver {
  static final Set<_OfferImpressionState> _pending = {};
  static Timer? _timer;
  int _visibleSamples = 0;
  OfferImpressionSession? _session;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Reusable cards outside the application scope (e.g. previews) do not send.
    final session = widget.session ?? OfferImpressionScope.maybeOf(context);
    if (session != _session) {
      _unregister();
      _visibleSamples = 0;
      _session = session;
      _register();
    }
  }

  void _register() {
    if (_session == null || _session!.isFinished(widget.offerId)) return;
    _pending.add(this);
    _timer ??= Timer.periodic(const Duration(milliseconds: 250), (_) {
      for (final state in _pending.toList()) {
        state._sample();
      }
    });
  }

  void _unregister() {
    _pending.remove(this);
    if (_pending.isEmpty) {
      _timer?.cancel();
      _timer = null;
    }
  }

  @override
  void didUpdateWidget(OfferImpression oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.offerId != oldWidget.offerId ||
        widget.session != oldWidget.session) {
      _visibleSamples = 0;
      _unregister();
      _session = widget.session ?? OfferImpressionScope.maybeOf(context);
      _register();
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    _visibleSamples = 0;
  }

  void _sample() {
    if (!mounted || _session == null || _session!.isFinished(widget.offerId)) {
      _unregister();
      return;
    }
    if (!_isVisible()) {
      _visibleSamples = 0;
      return;
    }
    // Five samples span a full second between the first and last observation.
    if (++_visibleSamples >= 5) {
      unawaited(_session!.record(widget.offerId));
      _unregister();
    }
  }

  bool _isVisible() {
    final lifecycle = WidgetsBinding.instance.lifecycleState;
    if (lifecycle != null && lifecycle != AppLifecycleState.resumed)
      return false;
    if (ModalRoute.of(context)?.isCurrent == false) return false;
    var scrolling = false;
    context.visitAncestorElements((element) {
      if (element is StatefulElement && element.state is ScrollableState) {
        scrolling |= (element.state as ScrollableState)
            .position
            .isScrollingNotifier
            .value;
      }
      return !scrolling;
    });
    if (scrolling) return false;
    final box = context.findRenderObject();
    if (box is! RenderBox ||
        !box.attached ||
        !box.hasSize ||
        box.size.isEmpty) {
      return false;
    }
    final bounds = MatrixUtils.transformRect(
        box.getTransformTo(null), Offset.zero & box.size);
    if (!bounds.isFinite || bounds.isEmpty) return false;
    var visible = bounds.intersect(Offset.zero & MediaQuery.sizeOf(context));
    RenderObject child = box;
    for (RenderObject? parent = child.parent;
        parent != null;
        parent = child.parent) {
      if (parent is RenderOffstage && parent.offstage) return false;
      if (parent is RenderOpacity && parent.opacity < 1) return false;
      if (parent is RenderAnimatedOpacity && parent.opacity.value < 1)
        return false;
      if (parent is RenderIndexedStack) {
        RenderBox? selected = parent.firstChild;
        for (var index = 0;
            index < (parent.index ?? 0) && selected != null;
            index++) {
          selected = parent.childAfter(selected);
        }
        if (parent.index == null || selected != child) return false;
      }
      final clip = parent.describeApproximatePaintClip(child);
      if (clip != null) {
        visible = visible.intersect(
            MatrixUtils.transformRect(parent.getTransformTo(null), clip));
      }
      if (visible.isEmpty) return false;
      child = parent;
    }
    return visible.width * visible.height >= bounds.width * bounds.height * 0.5;
  }

  @override
  void dispose() {
    _unregister();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
