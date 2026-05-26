import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:settleau_mobile/config/env.dart';
import 'package:settleau_mobile/core/storage/token_storage.dart';
import 'package:settleau_mobile/models/chat_model.dart';
import 'package:web_socket_channel/web_socket_channel.dart';
import 'package:web_socket_channel/status.dart' as ws_status;

enum ChatSocketStatus { connecting, open, closed, error }

/// Per-room WebSocket lifecycle. Connects to
/// `wss://<host>/ws/chat/<room>/?token=<jwt>`, exposes incoming messages
/// as a broadcast Stream, and lets callers send. Auto-reconnects on
/// transient drops with a small exponential backoff.
class ChatSocket {
  ChatSocket({
    required this.roomName,
    required this.senderName,
    required TokenStorage tokenStorage,
  }) : _tokenStorage = tokenStorage;

  final String roomName;
  final String senderName;
  final TokenStorage _tokenStorage;

  WebSocketChannel? _channel;
  StreamSubscription<dynamic>? _sub;
  Timer? _reconnectTimer;
  int _reconnectAttempt = 0;
  bool _disposed = false;

  final _incoming = StreamController<ChatMessage>.broadcast();
  final _statusController = StreamController<ChatSocketStatus>.broadcast();

  Stream<ChatMessage> get incoming => _incoming.stream;
  Stream<ChatSocketStatus> get status => _statusController.stream;

  ChatSocketStatus _status = ChatSocketStatus.closed;
  ChatSocketStatus get currentStatus => _status;

  void _setStatus(ChatSocketStatus s) {
    if (_status == s) return;
    _status = s;
    if (!_statusController.isClosed) _statusController.add(s);
  }

  Future<void> connect() async {
    if (_disposed) return;
    _reconnectTimer?.cancel();
    _setStatus(ChatSocketStatus.connecting);

    final token = await _tokenStorage.readAccess();
    if (token == null || token.isEmpty) {
      _setStatus(ChatSocketStatus.error);
      return;
    }

    final url = '${Env.wsBaseUrl}/chat/$roomName/?token=$token';
    try {
      final channel = WebSocketChannel.connect(Uri.parse(url));
      _channel = channel;
      await channel.ready;
      _setStatus(ChatSocketStatus.open);
      _reconnectAttempt = 0;

      _sub = channel.stream.listen(
        _handleData,
        onDone: _handleClosed,
        onError: (Object e) {
          if (kDebugMode) debugPrint('ChatSocket($roomName) error: $e');
          _handleClosed();
        },
        cancelOnError: true,
      );
    } catch (e) {
      if (kDebugMode) debugPrint('ChatSocket($roomName) connect failed: $e');
      _setStatus(ChatSocketStatus.error);
      _scheduleReconnect();
    }
  }

  void _handleData(dynamic raw) {
    if (raw is! String) return;
    try {
      final data = jsonDecode(raw);
      if (data is! Map) return;
      // The server sometimes sends `{"error": "..."}` envelopes (e.g.
      // unauthorised). Skip those — chat consumer closes us afterwards.
      if (data['error'] != null) return;

      // Only process actual chat messages — skip typing indicators,
      // edit/delete events, receipt updates, etc.
      final eventType = data['type']?.toString() ?? '';
      if (eventType.isNotEmpty && eventType != 'chat_message') return;

      // Parse server timestamp; fall back to now only if missing.
      DateTime ts;
      final rawTs = data['timestamp'];
      if (rawTs is String && rawTs.isNotEmpty) {
        ts = DateTime.tryParse(rawTs) ?? DateTime.now();
      } else {
        ts = DateTime.now();
      }

      final msg = ChatMessage(
        id: data['id'] as int?,
        sender: (data['sender'] ?? 'Unknown') as String,
        message: (data['message'] ?? '') as String,
        timestamp: ts,
      );
      if (!_incoming.isClosed) _incoming.add(msg);
    } catch (e) {
      if (kDebugMode) debugPrint('ChatSocket($roomName) parse: $e');
    }
  }

  void _handleClosed() {
    _setStatus(ChatSocketStatus.closed);
    _scheduleReconnect();
  }

  void _scheduleReconnect() {
    if (_disposed) return;
    _reconnectAttempt = (_reconnectAttempt + 1).clamp(1, 6);
    final delay = Duration(seconds: 1 << (_reconnectAttempt - 1)); // 1,2,4,8,16,32
    _reconnectTimer?.cancel();
    _reconnectTimer = Timer(delay, () {
      if (!_disposed) connect();
    });
  }

  /// Send a message. Returns true on a best-effort enqueue.
  bool send(String text) {
    final ch = _channel;
    if (ch == null || _status != ChatSocketStatus.open) return false;
    try {
      ch.sink.add(jsonEncode({'message': text, 'sender': senderName}));
      return true;
    } catch (e) {
      if (kDebugMode) debugPrint('ChatSocket($roomName) send: $e');
      return false;
    }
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
