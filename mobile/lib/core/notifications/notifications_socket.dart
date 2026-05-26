import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:settleau_mobile/config/env.dart';
import 'package:settleau_mobile/core/storage/token_storage.dart';
import 'package:settleau_mobile/models/notification_model.dart';
import 'package:web_socket_channel/web_socket_channel.dart';
import 'package:web_socket_channel/status.dart' as ws_status;

enum NotificationsSocketStatus { connecting, open, closed, error }

/// Long-lived WebSocket subscribed to the current user's notification
/// channel (`/ws/notifications/<user_id>/`). Auto-reconnects with
/// exponential backoff. Mirrors [ChatSocket]'s lifecycle pattern but for
/// the notifications consumer.
class NotificationsSocket {
  NotificationsSocket({
    required this.userId,
    required TokenStorage tokenStorage,
  }) : _tokenStorage = tokenStorage;

  final int userId;
  final TokenStorage _tokenStorage;

  WebSocketChannel? _channel;
  StreamSubscription<dynamic>? _sub;
  Timer? _reconnectTimer;
  int _reconnectAttempt = 0;
  bool _disposed = false;

  final _incoming = StreamController<AppNotification>.broadcast();
  final _statusController =
      StreamController<NotificationsSocketStatus>.broadcast();

  Stream<AppNotification> get incoming => _incoming.stream;
  Stream<NotificationsSocketStatus> get status => _statusController.stream;

  NotificationsSocketStatus _status = NotificationsSocketStatus.closed;
  NotificationsSocketStatus get currentStatus => _status;

  void _setStatus(NotificationsSocketStatus s) {
    if (_status == s) return;
    _status = s;
    if (!_statusController.isClosed) _statusController.add(s);
  }

  Future<void> connect() async {
    if (_disposed) return;
    _reconnectTimer?.cancel();
    _setStatus(NotificationsSocketStatus.connecting);

    final token = await _tokenStorage.readAccess();
    if (token == null || token.isEmpty) {
      _setStatus(NotificationsSocketStatus.error);
      return;
    }

    final url = '${Env.wsBaseUrl}/notifications/$userId/?token=$token';
    try {
      final channel = WebSocketChannel.connect(Uri.parse(url));
      _channel = channel;
      await channel.ready;
      _setStatus(NotificationsSocketStatus.open);
      _reconnectAttempt = 0;

      _sub = channel.stream.listen(
        _handleData,
        onDone: _handleClosed,
        onError: (Object e) {
          if (kDebugMode) debugPrint('NotificationsSocket error: $e');
          _handleClosed();
        },
        cancelOnError: true,
      );
    } catch (e) {
      if (kDebugMode) debugPrint('NotificationsSocket connect failed: $e');
      _setStatus(NotificationsSocketStatus.error);
      _scheduleReconnect();
    }
  }

  void _handleData(dynamic raw) {
    if (raw is! String) return;
    try {
      final data = jsonDecode(raw);
      if (data is! Map) return;
      // The server pushes events of shape:
      //   {"type": "notification", "message": "...", "target_url": "..."}
      // The id + created_at aren't included, so AppNotification.fromSocket
      // synthesises them.
      final notif = AppNotification.fromSocket(Map<String, dynamic>.from(data));
      if (notif.message.trim().isEmpty) return;
      if (!_incoming.isClosed) _incoming.add(notif);
    } catch (e) {
      if (kDebugMode) debugPrint('NotificationsSocket parse: $e');
    }
  }

  void _handleClosed() {
    _setStatus(NotificationsSocketStatus.closed);
    _scheduleReconnect();
  }

  void _scheduleReconnect() {
    if (_disposed) return;
    _reconnectAttempt = (_reconnectAttempt + 1).clamp(1, 6);
    final delay = Duration(seconds: 1 << (_reconnectAttempt - 1));
    _reconnectTimer?.cancel();
    _reconnectTimer = Timer(delay, () {
      if (!_disposed) connect();
    });
  }

  Future<void> dispose() async {
    _disposed = true;
    _reconnectTimer?.cancel();
    await _sub?.cancel();
    try {
      await _channel?.sink.close(ws_status.normalClosure);
    } catch (_) {}
    _channel = null;
    if (!_incoming.isClosed) await _incoming.close();
    if (!_statusController.isClosed) await _statusController.close();
  }
}
