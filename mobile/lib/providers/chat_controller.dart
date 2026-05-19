import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:settleau_mobile/core/chat/chat_socket.dart';
import 'package:settleau_mobile/models/chat_model.dart';
import 'package:settleau_mobile/providers/app_providers.dart';
import 'package:settleau_mobile/providers/auth_controller.dart';

/// All chats the current user is participating in.
final myChatsProvider = FutureProvider.autoDispose<List<ChatSummary>>((ref) async {
  ref.keepAlive();
  return ref.watch(chatRepositoryProvider).fetchMyChats();
});

/// Initial message history for a chat room. The chat room screen seeds
/// itself with this list, then appends WebSocket-driven messages on top.
final chatHistoryProvider =
    FutureProvider.autoDispose.family<List<ChatMessage>, String>((ref, roomName) async {
  return ref.watch(chatRepositoryProvider).fetchHistory(roomName);
});

/// One persistent ChatSocket per room. Auto-disposed when the chat room
/// screen leaves (autoDispose), which closes the WebSocket cleanly.
final chatSocketProvider =
    Provider.autoDispose.family<ChatSocket, String>((ref, roomName) {
  final user = ref.watch(currentUserProvider);
  // Sender label is what appears in chat bubbles + notifications. Falling
  // back to email-local if no display name is configured keeps something
  // readable in the conversation.
  final senderName = user?.displayName.isNotEmpty == true
      ? user!.displayName
      : (user?.email.split('@').first ?? 'Anonymous');

  final socket = ChatSocket(
    roomName: roomName,
    senderName: senderName,
    tokenStorage: ref.watch(tokenStorageProvider),
  );
  socket.connect();
  ref.onDispose(socket.dispose);
  return socket;
});
