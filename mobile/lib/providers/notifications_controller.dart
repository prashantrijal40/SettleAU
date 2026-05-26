import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/core/notifications/notifications_socket.dart';
import 'package:settleau_mobile/models/notification_model.dart';
import 'package:settleau_mobile/providers/app_providers.dart';
import 'package:settleau_mobile/providers/auth_controller.dart';

@immutable
class NotificationsState {
  const NotificationsState({
    required this.unread,
    required this.loading,
    this.error,
  });

  final List<AppNotification> unread;
  final bool loading;
  final String? error;

  int get unreadCount => unread.length;

  NotificationsState copyWith({
    List<AppNotification>? unread,
    bool? loading,
    Object? error = const _Sentinel(),
  }) {
    return NotificationsState(
      unread: unread ?? this.unread,
      loading: loading ?? this.loading,
      error: identical(error, const _Sentinel()) ? this.error : error as String?,
    );
  }

  static const empty = NotificationsState(unread: [], loading: false);
}

class _Sentinel {
  const _Sentinel();
}

/// Manages the unread notifications list + the live WebSocket. The
/// notifier rebuilds whenever the auth state changes — when the user
/// signs out the socket is torn down and the list is cleared.
class NotificationsController extends Notifier<NotificationsState> {
  NotificationsSocket? _socket;
  StreamSubscription<AppNotification>? _sub;

  @override
  NotificationsState build() {
    final user = ref.watch(currentUserProvider);

    // Anytime the user changes (sign in / sign out / refreshProfile)
    // the previous socket is disposed via onDispose below, then we
    // open a new one for the new user.
    ref.onDispose(() {
      _sub?.cancel();
      _socket?.dispose();
    });

    if (user == null) {
      return NotificationsState.empty;
    }

    // Bootstrap asynchronously — UI shows the previous count (zero on
    // first run) until the fetch resolves.
    Future(() async {
      await _refresh();
      _openSocket(user.id);
    });

    return const NotificationsState(unread: [], loading: true);
  }

  Future<void> refresh() => _refresh();

  Future<void> _refresh() async {
    state = state.copyWith(loading: true, error: null);
    try {
      final list = await ref.read(notificationsRepositoryProvider).fetchUnread();
      state = NotificationsState(unread: list, loading: false);
    } on ApiException catch (e) {
      state = state.copyWith(loading: false, error: e.message);
    } catch (_) {
      state = state.copyWith(
        loading: false,
        error: 'Could not load notifications.',
      );
    }
  }

  void _openSocket(int userId) {
    _socket = NotificationsSocket(
      userId: userId,
      tokenStorage: ref.read(tokenStorageProvider),
    );
    _sub = _socket!.incoming.listen(_onIncoming);
    _socket!.connect();
  }

  void _onIncoming(AppNotification notif) {
    // Prepend so the newest is at the top of the inbox.
    state = state.copyWith(unread: [notif, ...state.unread]);
  }

  Future<void> markAsRead(int id) async {
    final previous = state.unread;
    // Optimistic — drop from the list right away.
    state = state.copyWith(unread: previous.where((n) => n.id != id).toList());
    try {
      // Socket-synthetic notifications don't have a real id; just drop them
      // locally without hitting the API.
      if (id >= 0) {
        await ref.read(notificationsRepositoryProvider).markRead(id);
      }
    } on ApiException catch (e) {
      // Roll back on failure.
      state = state.copyWith(unread: previous, error: e.message);
    }
  }

  Future<void> markAllAsRead() async {
    final ids = state.unread.where((n) => n.id >= 0).map((n) => n.id).toList();
    state = state.copyWith(unread: const []);
    final repo = ref.read(notificationsRepositoryProvider);
    for (final id in ids) {
      try {
        await repo.markRead(id);
      } catch (_) {/* best effort */}
    }
  }
}

final notificationsControllerProvider =
    NotifierProvider<NotificationsController, NotificationsState>(
  NotificationsController.new,
);

/// Tiny selector to keep widgets that only care about the number cheap.
final unreadNotificationCountProvider = Provider<int>(
  (ref) => ref.watch(notificationsControllerProvider).unreadCount,
);
