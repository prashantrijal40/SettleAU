import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/core/chat/chat_socket.dart';
import 'package:settleau_mobile/models/chat_model.dart';
import 'package:settleau_mobile/providers/auth_controller.dart';
import 'package:settleau_mobile/providers/chat_controller.dart';
import 'package:settleau_mobile/utils/theme.dart';

class ChatRoomScreen extends ConsumerStatefulWidget {
  const ChatRoomScreen({
    super.key,
    required this.roomName,
    this.title,
  });

  final String roomName;

  /// Optional pre-known title for the appbar — passed in via go_router
  /// `extra` to avoid a "Conversation" flash before history loads.
  final String? title;

  @override
  ConsumerState<ChatRoomScreen> createState() => _ChatRoomScreenState();
}

class _ChatRoomScreenState extends ConsumerState<ChatRoomScreen> {
  final _input = TextEditingController();
  final _scrollController = ScrollController();
  final List<ChatMessage> _messages = [];

  StreamSubscription<ChatMessage>? _incomingSub;
  StreamSubscription<ChatSocketStatus>? _statusSub;
  ChatSocketStatus _status = ChatSocketStatus.connecting;
  bool _initialised = false;

  @override
  void initState() {
    super.initState();
    // History fetch + socket subscription are kicked off after the first
    // build so we have a Ref ready.
    WidgetsBinding.instance.addPostFrameCallback((_) => _bootstrap());
  }

  Future<void> _bootstrap() async {
    final socket = ref.read(chatSocketProvider(widget.roomName));
    _status = socket.currentStatus;
    _statusSub = socket.status.listen((s) {
      if (!mounted) return;
      setState(() => _status = s);
    });

    try {
      final history = await ref.read(chatHistoryProvider(widget.roomName).future);
      if (!mounted) return;
      setState(() {
        _messages.clear();
        _messages.addAll(history);
        _initialised = true;
      });
      _scrollToBottom();
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      setState(() => _initialised = true);
    } catch (_) {
      if (!mounted) return;
      setState(() => _initialised = true);
    }

    // Subscribe to incoming WebSocket messages AFTER history has loaded
    // to prevent duplicates from the race condition.
    if (mounted) {
      _incomingSub = socket.incoming.listen(_onIncoming);
    }
  }

  void _onIncoming(ChatMessage msg) {
    if (!mounted) return;
    // Deduplicate using the server-assigned message ID (primary).
    // Falls back to sender + text + timestamp window if ID is absent.
    final isDuplicate = _messages.any((m) {
      if (msg.id != null && m.id != null) return m.id == msg.id;
      return m.sender == msg.sender &&
          m.message == msg.message &&
          m.timestamp.difference(msg.timestamp).abs() <
              const Duration(seconds: 5);
    });
    if (isDuplicate) return;
    setState(() => _messages.add(msg));
    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scrollController.hasClients) return;
      _scrollController.animateTo(
        _scrollController.position.maxScrollExtent + 80,
        duration: const Duration(milliseconds: 200),
        curve: Curves.easeOut,
      );
    });
  }

  Future<void> _send() async {
    final text = _input.text.trim();
    if (text.isEmpty) return;
    final socket = ref.read(chatSocketProvider(widget.roomName));
    final ok = socket.send(text);
    if (!ok) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Not connected — message not sent.')),
      );
      return;
    }
    _input.clear();
    // The server echoes our own message back through the socket, so we
    // don't append optimistically here — avoids double-rendering the
    // bubble. The round-trip is sub-second on a healthy connection.
    setState(() {});
  }

  @override
  void dispose() {
    _incomingSub?.cancel();
    _statusSub?.cancel();
    _input.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(currentUserProvider);
    final myName = user?.displayName ?? '';

    return Scaffold(
      backgroundColor: AppTheme.backgroundColor,
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              widget.title?.trim().isNotEmpty == true ? widget.title! : 'Conversation',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 16),
            ),
            _ConnectionLabel(status: _status),
          ],
        ),
      ),
      body: Column(
        children: [
          Expanded(
            child: !_initialised
                ? const Center(child: CircularProgressIndicator())
                : _messages.isEmpty
                    ? const _EmptyConversation()
                    : ListView.builder(
                        controller: _scrollController,
                        padding: const EdgeInsets.fromLTRB(12, 16, 12, 16),
                        itemCount: _messages.length,
                        itemBuilder: (_, i) {
                          final m = _messages[i];
                          final mine = m.sender == myName;
                          final showSender =
                              i == 0 || _messages[i - 1].sender != m.sender;
                          return _MessageBubble(
                            message: m,
                            mine: mine,
                            showSender: !mine && showSender,
                          );
                        },
                      ),
          ),
          _InputBar(
            controller: _input,
            enabled: _status == ChatSocketStatus.open,
            onSend: _send,
          ),
        ],
      ),
    );
  }
}

class _ConnectionLabel extends StatelessWidget {
  const _ConnectionLabel({required this.status});
  final ChatSocketStatus status;

  @override
  Widget build(BuildContext context) {
    final (text, color) = switch (status) {
      ChatSocketStatus.open => ('Online', AppTheme.secondaryColor),
      ChatSocketStatus.connecting => ('Connecting…', Colors.orange),
      ChatSocketStatus.closed => ('Reconnecting…', Colors.orange),
      ChatSocketStatus.error => ('Offline', AppTheme.errorColor),
    };
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 8,
          height: 8,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
        const SizedBox(width: 6),
        Text(
          text,
          style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w700),
        ),
      ],
    );
  }
}

class _MessageBubble extends StatelessWidget {
  const _MessageBubble({
    required this.message,
    required this.mine,
    required this.showSender,
  });

  final ChatMessage message;
  final bool mine;
  final bool showSender;

  @override
  Widget build(BuildContext context) {
    final bg = mine ? AppTheme.primaryColor : Colors.white;
    final fg = mine ? Colors.white : Colors.black87;

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Column(
        crossAxisAlignment: mine ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        children: [
          if (showSender)
            Padding(
              padding: const EdgeInsets.only(left: 12, bottom: 2),
              child: Text(
                message.sender,
                style: const TextStyle(fontSize: 11, color: Colors.grey),
              ),
            ),
          Row(
            mainAxisAlignment: mine ? MainAxisAlignment.end : MainAxisAlignment.start,
            children: [
              ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: MediaQuery.of(context).size.width * 0.78,
                ),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color: bg,
                    borderRadius: BorderRadius.only(
                      topLeft: const Radius.circular(16),
                      topRight: const Radius.circular(16),
                      bottomLeft: Radius.circular(mine ? 16 : 4),
                      bottomRight: Radius.circular(mine ? 4 : 16),
                    ),
                    border: mine ? null : Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Text(
                    message.message,
                    style: TextStyle(color: fg, fontSize: 14, height: 1.35),
                  ),
                ),
              ),
            ],
          ),
          Padding(
            padding: EdgeInsets.only(
              top: 2,
              left: mine ? 0 : 12,
              right: mine ? 12 : 0,
            ),
            child: Text(
              DateFormat.jm().format(message.timestamp.toLocal()),
              style: const TextStyle(fontSize: 10, color: Colors.grey),
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyConversation extends StatelessWidget {
  const _EmptyConversation();
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.chat_bubble_outline_rounded, size: 64, color: Colors.grey[300]),
            const SizedBox(height: 16),
            const Text(
              'Send the first message',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Colors.grey),
            ),
            const SizedBox(height: 8),
            const Text(
              'Say hello to get the conversation started.',
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey),
            ),
          ],
        ),
      ),
    );
  }
}

class _InputBar extends StatelessWidget {
  const _InputBar({
    required this.controller,
    required this.enabled,
    required this.onSend,
  });

  final TextEditingController controller;
  final bool enabled;
  final VoidCallback onSend;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 10,
            offset: const Offset(0, -3),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 10),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  controller: controller,
                  enabled: enabled,
                  minLines: 1,
                  maxLines: 4,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: InputDecoration(
                    hintText: enabled ? 'Type a message…' : 'Connecting…',
                    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(20),
                      borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(20),
                      borderSide: const BorderSide(color: Color(0xFFE2E8F0)),
                    ),
                  ),
                  onSubmitted: enabled ? (_) => onSend() : null,
                ),
              ),
              const SizedBox(width: 8),
              Material(
                color: enabled ? AppTheme.primaryColor : const Color(0xFFCBD5E1),
                shape: const CircleBorder(),
                child: InkWell(
                  customBorder: const CircleBorder(),
                  onTap: enabled ? onSend : null,
                  child: const Padding(
                    padding: EdgeInsets.all(12),
                    child: Icon(Icons.send_rounded, color: Colors.white, size: 20),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
