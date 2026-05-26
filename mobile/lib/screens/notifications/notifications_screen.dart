import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:settleau_mobile/models/notification_model.dart';
import 'package:settleau_mobile/providers/notifications_controller.dart';
import 'package:settleau_mobile/utils/theme.dart';

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});

  /// Tries to convert a backend `target_url` (e.g. `/listing/job/abc-123`)
  /// into something go_router can navigate to inside the app. Returns
  /// `null` if there's no in-app equivalent — caller can ignore the tap.
  String? _toAppPath(String? targetUrl) {
    if (targetUrl == null || targetUrl.isEmpty) return null;
    final url = targetUrl.startsWith('/') ? targetUrl : '/$targetUrl';
    if (url.startsWith('/listing/')) return url; // already matches our route
    if (url.startsWith('/chat/')) {
      // Backend uses /chat/<title-slug>--<room_name>; we navigate to
      // /messages/<room_name> which our chat screen understands.
      final tail = url.substring('/chat/'.length);
      final roomName = tail.contains('--') ? tail.split('--').last : tail;
      return '/messages/${Uri.encodeComponent(roomName)}';
    }
    return null;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(notificationsControllerProvider);
    final controller = ref.read(notificationsControllerProvider.notifier);

    return Scaffold(
      backgroundColor: AppTheme.backgroundColor,
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          if (state.unread.isNotEmpty)
            TextButton(
              onPressed: controller.markAllAsRead,
              child: const Text('Clear all'),
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: controller.refresh,
        child: state.loading && state.unread.isEmpty
            ? const Center(child: CircularProgressIndicator())
            : state.error != null && state.unread.isEmpty
                ? _ErrorState(message: state.error!, onRetry: controller.refresh)
                : state.unread.isEmpty
                    ? const _EmptyState()
                    : ListView.separated(
                        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
                        physics: const AlwaysScrollableScrollPhysics(),
                        itemCount: state.unread.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 8),
                        itemBuilder: (_, i) {
                          final n = state.unread[i];
                          return _NotificationTile(
                            notification: n,
                            onTap: () {
                              final path = _toAppPath(n.targetUrl);
                              controller.markAsRead(n.id);
                              if (path != null) context.push(path);
                            },
                            onDismiss: () => controller.markAsRead(n.id),
                          );
                        },
                      ),
      ),
    );
  }
}

class _NotificationTile extends StatelessWidget {
  const _NotificationTile({
    required this.notification,
    required this.onTap,
    required this.onDismiss,
  });

  final AppNotification notification;
  final VoidCallback onTap;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.fromLTRB(14, 12, 6, 12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFFF1F5F9)),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: AppTheme.primaryColor.withValues(alpha: 0.1),
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.notifications_outlined,
                  color: AppTheme.primaryColor,
                  size: 18,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      notification.message,
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 14,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      notification.timeAgo,
                      style: const TextStyle(color: Colors.grey, fontSize: 12),
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: onDismiss,
                icon: const Icon(Icons.close_rounded, size: 18),
                tooltip: 'Mark as read',
                visualDensity: VisualDensity.compact,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState();

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.notifications_off_outlined, size: 80, color: Colors.grey[300]),
            const SizedBox(height: 16),
            const Text(
              'You\'re all caught up',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.grey),
            ),
            const SizedBox(height: 8),
            const Text(
              'New activity from your listings, messages and applications shows up here.',
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey),
            ),
          ],
        ),
      ),
    );
  }
}

class _ErrorState extends StatelessWidget {
  const _ErrorState({required this.message, required this.onRetry});
  final String message;
  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.cloud_off_rounded, size: 64, color: AppTheme.errorColor),
            const SizedBox(height: 16),
            const Text(
              "Couldn't load notifications",
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            Text(message, textAlign: TextAlign.center, style: const TextStyle(color: Colors.black54)),
            const SizedBox(height: 16),
            ElevatedButton(onPressed: onRetry, child: const Text('Try again')),
          ],
        ),
      ),
    );
  }
}
