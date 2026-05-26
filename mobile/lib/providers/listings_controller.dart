import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:settleau_mobile/models/application_model.dart';
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/providers/app_providers.dart';
import 'package:settleau_mobile/repositories/listings_repository.dart';

class ListingsFilterController extends Notifier<ListingsFilter> {
  @override
  ListingsFilter build() => ListingsFilter.all;

  void setFilter(ListingsFilter val) {
    state = val;
  }
}

/// User-controlled UI filter. Changing this rebuilds [filteredListingsProvider]
/// without re-fetching the network call.
final listingsFilterProvider = NotifierProvider<ListingsFilterController, ListingsFilter>(
  ListingsFilterController.new,
);

class ListingsSearchController extends Notifier<String> {
  @override
  String build() => '';

  void setSearch(String val) {
    state = val;
  }
}

/// User-typed search string. Empty = no filter.
final listingsSearchProvider = NotifierProvider<ListingsSearchController, String>(
  ListingsSearchController.new,
);

/// Source-of-truth: a single fetch of the unified feed. Consumers tap
/// [filteredListingsProvider] for what to render.
final allListingsProvider = FutureProvider.autoDispose<List<Listing>>((ref) async {
  final repo = ref.watch(listingsRepositoryProvider);
  // Stay subscribed for at least 60 seconds after the screen leaves so
  // tab-switching feels instant; full refresh still possible via refresh().
  ref.keepAlive();
  return repo.fetchListings();
});

/// Type filter + search applied client-side. Cheap; runs on every keystroke.
final filteredListingsProvider = Provider.autoDispose<AsyncValue<List<Listing>>>((ref) {
  final asyncAll = ref.watch(allListingsProvider);
  final filter = ref.watch(listingsFilterProvider);
  final search = ref.watch(listingsSearchProvider).trim().toLowerCase();

  return asyncAll.whenData((all) {
    Iterable<Listing> result = all;
    result = switch (filter) {
      ListingsFilter.all => result,
      ListingsFilter.jobs => result.where((l) => l.isJob),
      ListingsFilter.rooms => result.where((l) => l.isRoom),
    };
    if (search.isNotEmpty) {
      result = result.where((l) {
        return l.title.toLowerCase().contains(search) ||
            l.location.toLowerCase().contains(search) ||
            l.description.toLowerCase().contains(search);
      });
    }
    return result.toList();
  });
});

class ListingDetailKey {
  const ListingDetailKey(this.type, this.idOrSlug);
  final ListingType type;
  final String idOrSlug;

  @override
  bool operator ==(Object other) =>
      other is ListingDetailKey && other.type == type && other.idOrSlug == idOrSlug;

  @override
  int get hashCode => Object.hash(type, idOrSlug);
}

final listingDetailProvider =
    FutureProvider.autoDispose.family<Listing, ListingDetailKey>((ref, key) async {
  final repo = ref.watch(listingsRepositoryProvider);
  return repo.fetchOne(type: key.type, idOrSlug: key.idOrSlug);
});

/// `null` when the user hasn't applied yet. Auto-disposes so navigating
/// away from a listing detail releases the cached state.
final myApplicationProvider =
    FutureProvider.autoDispose.family<Application?, ListingDetailKey>((ref, key) async {
  final repo = ref.watch(applicationsRepositoryProvider);
  return repo.fetchMyApplication(type: key.type, idOrSlug: key.idOrSlug);
});

/// Listings the current user owns. Cached for ~60s so quickly bouncing
/// between My listings and Profile feels instant.
final myListingsProvider = FutureProvider.autoDispose<List<Listing>>((ref) async {
  ref.keepAlive();
  return ref.watch(listingsRepositoryProvider).fetchMyListings();
});

/// Listings the current user has bookmarked.
final mySavedListingsProvider = FutureProvider.autoDispose<List<Listing>>((ref) async {
  ref.keepAlive();
  return ref.watch(listingsRepositoryProvider).fetchSavedListings();
});

/// Owner-side: applications received against a specific listing.
final receivedApplicationsProvider =
    FutureProvider.autoDispose.family<List<Application>, ListingDetailKey>((ref, key) async {
  final repo = ref.watch(applicationsRepositoryProvider);
  return repo.fetchReceived(type: key.type, idOrSlug: key.idOrSlug);
});
