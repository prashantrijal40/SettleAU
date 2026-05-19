import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/providers/listings_controller.dart';
import 'package:settleau_mobile/routing/app_router.dart';
import 'package:settleau_mobile/utils/theme.dart';
import 'package:settleau_mobile/widgets/listing_card.dart';

class SavedListingsScreen extends ConsumerWidget {
  const SavedListingsScreen({super.key});

  Future<void> _refresh(WidgetRef ref) async {
    ref.invalidate(mySavedListingsProvider);
    await ref.read(mySavedListingsProvider.future);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncSaved = ref.watch(mySavedListingsProvider);

    return Scaffold(
      backgroundColor: AppTheme.backgroundColor,
      appBar: AppBar(title: const Text('Saved listings')),
      body: RefreshIndicator(
        onRefresh: () => _refresh(ref),
        child: asyncSaved.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => _ErrorState(
            message: e is ApiException ? e.message : "Couldn't load saved listings.",
            onRetry: () => _refresh(ref),
          ),
          data: (items) {
            if (items.isEmpty) return _EmptyState(onBrowse: () => context.go(AppRoutes.home));
            return ListView.builder(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
              physics: const AlwaysScrollableScrollPhysics(),
              itemCount: items.length,
              itemBuilder: (_, i) {
                final l = items[i];
                return ListingCard(
                  listing: l,
                  onTap: () => context.push(
                    '${AppRoutes.listingDetail}/${l.type.apiValue}/${l.pathId}',
                  ),
                );
              },
            );
          },
        ),
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({required this.onBrowse});
  final VoidCallback onBrowse;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.bookmark_outline_rounded, size: 80, color: Colors.grey[300]),
            const SizedBox(height: 16),
            const Text(
              'Nothing saved yet',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.grey),
            ),
            const SizedBox(height: 8),
            const Text(
              'Tap the bookmark on any listing to save it here for later.',
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey),
            ),
            const SizedBox(height: 16),
            ElevatedButton.icon(
              onPressed: onBrowse,
              icon: const Icon(Icons.search_rounded),
              label: const Text('Browse listings'),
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
              "Couldn't load saved listings",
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
