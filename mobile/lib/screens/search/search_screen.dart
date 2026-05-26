import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/providers/listings_controller.dart';
import 'package:settleau_mobile/repositories/listings_repository.dart';
import 'package:settleau_mobile/routing/app_router.dart';
import 'package:settleau_mobile/utils/theme.dart';
import 'package:settleau_mobile/widgets/listing_card.dart';
import 'package:settleau_mobile/widgets/listing_card_skeleton.dart';

/// Dedicated search screen with auto-focus, type filter chips, and
/// results that update as the user types (debounced 300ms).
class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key});

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  final _searchController = TextEditingController();
  final _focusNode = FocusNode();
  Timer? _debounce;
  ListingsFilter _localFilter = ListingsFilter.all;

  @override
  void initState() {
    super.initState();
    // Auto-focus the search field when the screen opens.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _focusNode.requestFocus();
    });
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchController.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 300), () {
      setState(() {});
    });
  }

  List<Listing> _applyLocalFilters(List<Listing> all) {
    final query = _searchController.text.trim().toLowerCase();
    Iterable<Listing> result = all;

    // Type filter
    result = switch (_localFilter) {
      ListingsFilter.all => result,
      ListingsFilter.jobs => result.where((l) => l.isJob),
      ListingsFilter.rooms => result.where((l) => l.isRoom),
    };

    // Text search
    if (query.isNotEmpty) {
      result = result.where((l) {
        return l.title.toLowerCase().contains(query) ||
            l.location.toLowerCase().contains(query) ||
            l.description.toLowerCase().contains(query);
      });
    }

    return result.toList();
  }

  @override
  Widget build(BuildContext context) {
    final allListings = ref.watch(allListingsProvider);
    final query = _searchController.text.trim();

    return Scaffold(
      backgroundColor: AppTheme.backgroundColor,
      appBar: AppBar(
        title: const Text('Search'),
      ),
      body: Column(
        children: [
          // ── Search bar ──
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
            child: TextField(
              controller: _searchController,
              focusNode: _focusNode,
              onChanged: _onSearchChanged,
              textInputAction: TextInputAction.search,
              decoration: InputDecoration(
                hintText: 'Search jobs, rooms, or locations…',
                prefixIcon: const Icon(Icons.search_rounded),
                suffixIcon: query.isEmpty
                    ? null
                    : IconButton(
                        icon: const Icon(Icons.clear_rounded),
                        onPressed: () {
                          _searchController.clear();
                          setState(() {});
                        },
                      ),
              ),
            ),
          ),

          // ── Filter chips ──
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
            child: Row(
              children: [
                _FilterChip(
                  label: 'All',
                  selected: _localFilter == ListingsFilter.all,
                  onTap: () => setState(() => _localFilter = ListingsFilter.all),
                ),
                const SizedBox(width: 8),
                _FilterChip(
                  label: 'Jobs',
                  selected: _localFilter == ListingsFilter.jobs,
                  onTap: () =>
                      setState(() => _localFilter = ListingsFilter.jobs),
                ),
                const SizedBox(width: 8),
                _FilterChip(
                  label: 'Rooms',
                  selected: _localFilter == ListingsFilter.rooms,
                  onTap: () =>
                      setState(() => _localFilter = ListingsFilter.rooms),
                ),
              ],
            ),
          ),

          const SizedBox(height: 4),

          // ── Results ──
          Expanded(
            child: allListings.when(
              loading: () => ListView.builder(
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                itemCount: 4,
                itemBuilder: (_, __) => const ListingCardSkeleton(),
              ),
              error: (err, _) => Center(
                child: Padding(
                  padding: const EdgeInsets.all(32),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.cloud_off_rounded,
                          size: 64, color: AppTheme.errorColor),
                      const SizedBox(height: 16),
                      const Text("Couldn't load listings",
                          style: TextStyle(
                              fontSize: 18, fontWeight: FontWeight.w800)),
                      const SizedBox(height: 8),
                      Text(err.toString(),
                          textAlign: TextAlign.center,
                          style: const TextStyle(color: Colors.black54)),
                      const SizedBox(height: 16),
                      ElevatedButton(
                        onPressed: () => ref.invalidate(allListingsProvider),
                        child: const Text('Try again'),
                      ),
                    ],
                  ),
                ),
              ),
              data: (all) {
                if (query.isEmpty && _localFilter == ListingsFilter.all) {
                  // Show prompt when nothing is typed
                  return _InitialHint();
                }
                final filtered = _applyLocalFilters(all);
                if (filtered.isEmpty) {
                  return Center(
                    child: Padding(
                      padding: const EdgeInsets.all(32),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.search_off_rounded,
                              size: 64, color: Colors.grey[300]),
                          const SizedBox(height: 16),
                          const Text('No results found',
                              style: TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.w800,
                                  color: Colors.grey)),
                          const SizedBox(height: 8),
                          const Text(
                              'Try a different search term or filter.',
                              textAlign: TextAlign.center,
                              style: TextStyle(color: Colors.grey)),
                        ],
                      ),
                    ),
                  );
                }
                return ListView.builder(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                  itemCount: filtered.length,
                  itemBuilder: (context, index) {
                    final listing = filtered[index];
                    return ListingCard(
                      listing: listing,
                      onTap: () {
                        context.push(
                          '${AppRoutes.listingDetail}/${listing.type.apiValue}/${listing.pathId}',
                        );
                      },
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _InitialHint extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: AppTheme.primaryColor.withValues(alpha: 0.08),
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.search_rounded,
                  size: 48, color: AppTheme.primaryColor),
            ),
            const SizedBox(height: 20),
            const Text(
              'Find jobs & rooms',
              style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  color: Colors.black87),
            ),
            const SizedBox(height: 8),
            const Text(
              'Search by title, location, or description.\nUse the filters to narrow your results.',
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey, height: 1.5),
            ),
          ],
        ),
      ),
    );
  }
}

class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.selected,
    required this.onTap,
  });
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? AppTheme.primaryColor : Colors.white,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: selected
                  ? AppTheme.primaryColor
                  : const Color(0xFFE2E8F0),
            ),
          ),
          child: Text(
            label,
            style: TextStyle(
              color: selected ? Colors.white : Colors.black87,
              fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
            ),
          ),
        ),
      ),
    );
  }
}
