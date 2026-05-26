import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/models/application_model.dart';
import 'package:settleau_mobile/models/chat_model.dart';
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/providers/app_providers.dart';
import 'package:settleau_mobile/providers/auth_controller.dart';
import 'package:settleau_mobile/providers/listings_controller.dart';
import 'package:settleau_mobile/routing/app_router.dart';
import 'package:settleau_mobile/screens/applications/application_form_screen.dart';
import 'package:settleau_mobile/utils/theme.dart';

class ListingDetailScreen extends ConsumerWidget {
  const ListingDetailScreen({
    super.key,
    required this.type,
    required this.idOrSlug,
  });

  final ListingType type;
  final String idOrSlug;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detailKey = ListingDetailKey(type, idOrSlug);
    final asyncListing = ref.watch(listingDetailProvider(detailKey));

    return Scaffold(
      backgroundColor: AppTheme.backgroundColor,
      body: asyncListing.when(
        loading: () => const _LoadingView(),
        error: (e, _) => _ErrorView(
          message: e is ApiException ? e.message : "Couldn't load this listing.",
          onBack: () => context.pop(),
        ),
        data: (listing) => _DetailBody(listing: listing, detailKey: detailKey),
      ),
      bottomSheet: asyncListing.maybeWhen(
        data: (listing) => _ApplyBar(listing: listing, detailKey: detailKey),
        orElse: () => null,
      ),
    );
  }
}

class _LoadingView extends StatelessWidget {
  const _LoadingView();

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Container(color: const Color(0xFFEEF2FF), height: 300),
        SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(8),
            child: CircleAvatar(
              backgroundColor: Colors.white,
              child: IconButton(
                icon: const Icon(Icons.arrow_back, color: Colors.black),
                onPressed: () => Navigator.of(context).pop(),
              ),
            ),
          ),
        ),
        const Center(child: CircularProgressIndicator()),
      ],
    );
  }
}

class _ErrorView extends StatelessWidget {
  const _ErrorView({required this.message, required this.onBack});
  final String message;
  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          children: [
            Align(
              alignment: Alignment.topLeft,
              child: IconButton(
                onPressed: onBack,
                icon: const Icon(Icons.arrow_back),
              ),
            ),
            const Spacer(),
            const Icon(Icons.cloud_off_rounded, size: 64, color: AppTheme.errorColor),
            const SizedBox(height: 16),
            Text("Couldn't load this listing",
                style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 8),
            Text(message, textAlign: TextAlign.center),
            const SizedBox(height: 16),
            OutlinedButton(onPressed: onBack, child: const Text('Go back')),
            const Spacer(flex: 2),
          ],
        ),
      ),
    );
  }
}

class _DetailBody extends ConsumerStatefulWidget {
  const _DetailBody({required this.listing, required this.detailKey});
  final Listing listing;
  final ListingDetailKey detailKey;

  @override
  ConsumerState<_DetailBody> createState() => _DetailBodyState();
}

class _DetailBodyState extends ConsumerState<_DetailBody> {
  late bool _isSaved = widget.listing.isSaved;
  bool _savingInFlight = false;

  Future<void> _toggleSave() async {
    final user = ref.read(currentUserProvider);
    if (user == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Sign in to save listings.')),
      );
      return;
    }
    if (_savingInFlight) return;

    setState(() {
      _savingInFlight = true;
      _isSaved = !_isSaved; // optimistic
    });

    try {
      final repo = ref.read(listingsRepositoryProvider);
      final actual = await repo.toggleSaved(widget.listing);
      if (!mounted) return;
      setState(() => _isSaved = actual);
      ref.invalidate(allListingsProvider); // keep feed in sync
      ref.invalidate(mySavedListingsProvider);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _isSaved = !_isSaved); // revert
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => _savingInFlight = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = widget.listing;
    final accent = l.isJob ? AppTheme.primaryColor : AppTheme.secondaryColor;
    final images = l.allImages;

    return CustomScrollView(
      slivers: [
        SliverAppBar(
          expandedHeight: 320,
          pinned: true,
          backgroundColor: Colors.white,
          surfaceTintColor: Colors.white,
          leading: Padding(
            padding: const EdgeInsets.all(8),
            child: CircleAvatar(
              backgroundColor: Colors.white,
              child: IconButton(
                icon: const Icon(Icons.arrow_back, color: Colors.black),
                onPressed: () => Navigator.of(context).pop(),
              ),
            ),
          ),
          actions: [
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: CircleAvatar(
                backgroundColor: Colors.white,
                child: IconButton(
                  icon: Icon(
                    _isSaved ? Icons.bookmark_rounded : Icons.bookmark_outline_rounded,
                    color: _isSaved ? AppTheme.primaryColor : Colors.black,
                  ),
                  onPressed: _toggleSave,
                ),
              ),
            ),
          ],
          flexibleSpace: FlexibleSpaceBar(
            background: Hero(
              tag: 'listing-${l.type.apiValue}-${l.id}',
              child: _ImageGallery(images: images, accent: accent, isJob: l.isJob),
            ),
          ),
        ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: accent,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        l.type.label.toUpperCase(),
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1,
                        ),
                      ),
                    ),
                    Text(
                      l.isJob
                          ? (l.salaryRange?.trim().isNotEmpty == true
                              ? l.salaryRange!
                              : 'Negotiable')
                          : (l.pricePerWeek != null
                              ? '\$${l.pricePerWeek!.toStringAsFixed(0)}/week'
                              : 'Contact for price'),
                      style: TextStyle(
                        color: accent,
                        fontWeight: FontWeight.w900,
                        fontSize: 22,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Text(
                  l.title,
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontSize: 26,
                        fontWeight: FontWeight.w900,
                      ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    const Icon(Icons.location_on_outlined,
                        color: AppTheme.primaryColor, size: 18),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        l.location.isEmpty ? 'Location TBC' : l.location,
                        style: const TextStyle(fontSize: 15),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 24),
                _DetailsCard(listing: l),
                const SizedBox(height: 28),
                Text(
                  'Description',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 18),
                ),
                const SizedBox(height: 10),
                Text(
                  l.description.trim().isEmpty
                      ? 'No description provided.'
                      : l.description,
                  style: const TextStyle(height: 1.6, color: Colors.black87),
                ),
                if (l.isJob && (l.requirements?.trim().isNotEmpty ?? false)) ...[
                  const SizedBox(height: 24),
                  Text(
                    'Requirements',
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 18),
                  ),
                  const SizedBox(height: 10),
                  Text(
                    l.requirements!,
                    style: const TextStyle(height: 1.6, color: Colors.black87),
                  ),
                ],
                if (l.isRoom && l.amenitiesList.isNotEmpty) ...[
                  const SizedBox(height: 24),
                  Text(
                    'Amenities',
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 18),
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: l.amenitiesList
                        .map((a) => Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 12, vertical: 8),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: const Color(0xFFE2E8F0)),
                              ),
                              child: Text(a,
                                  style: const TextStyle(fontWeight: FontWeight.w600)),
                            ))
                        .toList(),
                  ),
                ],
                if (l.owner != null) ...[
                  const SizedBox(height: 24),
                  _OwnerCard(owner: l.owner!),
                ],
                const SizedBox(height: 100), // bottom-bar spacing
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _ImageGallery extends StatefulWidget {
  const _ImageGallery({required this.images, required this.accent, required this.isJob});
  final List<String> images;
  final Color accent;
  final bool isJob;

  @override
  State<_ImageGallery> createState() => _ImageGalleryState();
}

class _ImageGalleryState extends State<_ImageGallery> {
  final _controller = PageController();
  int _index = 0;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.images.isEmpty) {
      return Container(
        color: widget.accent.withOpacity(0.08),
        child: Center(
          child: Icon(
            widget.isJob ? Icons.work_outline_rounded : Icons.home_outlined,
            size: 80,
            color: widget.accent,
          ),
        ),
      );
    }

    return Stack(
      fit: StackFit.expand,
      children: [
        PageView.builder(
          controller: _controller,
          itemCount: widget.images.length,
          onPageChanged: (i) => setState(() => _index = i),
          itemBuilder: (_, i) => CachedNetworkImage(
            imageUrl: widget.images[i],
            fit: BoxFit.cover,
            placeholder: (_, __) => Container(color: const Color(0xFFEEF2FF)),
            errorWidget: (_, __, ___) => Container(
              color: widget.accent.withValues(alpha: 0.08),
              child: Icon(
                widget.isJob ? Icons.work_outline_rounded : Icons.home_outlined,
                size: 80,
                color: widget.accent,
              ),
            ),
          ),
        ),
        if (widget.images.length > 1)
          Positioned(
            bottom: 16,
            left: 0,
            right: 0,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(widget.images.length, (i) {
                final selected = i == _index;
                return AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  margin: const EdgeInsets.symmetric(horizontal: 3),
                  height: 6,
                  width: selected ? 18 : 6,
                  decoration: BoxDecoration(
                    color: selected ? Colors.white : Colors.white70,
                    borderRadius: BorderRadius.circular(3),
                  ),
                );
              }),
            ),
          ),
      ],
    );
  }
}

class _DetailsCard extends StatelessWidget {
  const _DetailsCard({required this.listing});
  final Listing listing;

  @override
  Widget build(BuildContext context) {
    final isJob = listing.isJob;
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFF1F5F9)),
      ),
      child: IntrinsicHeight(
        child: Row(
          children: [
            _detailItem(
              isJob ? Icons.business_center_outlined : Icons.king_bed_outlined,
              isJob ? 'Job type' : 'Room type',
              isJob ? listing.jobTypeLabel : listing.roomTypeLabel,
            ),
            const VerticalDivider(color: Color(0xFFF1F5F9), thickness: 1),
            _detailItem(
              Icons.calendar_today_outlined,
              'Posted',
              DateFormat.yMMMd().format(listing.createdAt),
            ),
          ],
        ),
      ),
    );
  }

  Widget _detailItem(IconData icon, String label, String value) {
    return Expanded(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 4),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(icon, size: 16, color: Colors.grey),
                const SizedBox(width: 6),
                Text(label, style: const TextStyle(color: Colors.grey, fontSize: 12)),
              ],
            ),
            const SizedBox(height: 6),
            Text(value, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
          ],
        ),
      ),
    );
  }
}

class _OwnerCard extends StatelessWidget {
  const _OwnerCard({required this.owner});
  final ListingOwner owner;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFF1F5F9)),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 22,
            backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
            child: Text(
              owner.displayName.isNotEmpty
                  ? owner.displayName.substring(0, 1).toUpperCase()
                  : '?',
              style: const TextStyle(
                color: AppTheme.primaryColor,
                fontWeight: FontWeight.w900,
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        owner.displayName,
                        style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    if (owner.isVerified) ...[
                      const SizedBox(width: 6),
                      const Icon(
                        Icons.verified_rounded,
                        size: 16,
                        color: AppTheme.primaryColor,
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 2),
                const Text('Listed by', style: TextStyle(color: Colors.grey, fontSize: 12)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// State-aware bottom bar shown on the listing detail screen. Renders one
/// of: not-signed-in, owner, already-applied, or apply-now.
class _ApplyBar extends ConsumerWidget {
  const _ApplyBar({required this.listing, required this.detailKey});

  final Listing listing;
  final ListingDetailKey detailKey;

  Future<void> _openApplicationForm(BuildContext context) async {
    final submitted = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => ApplicationFormScreen(listing: listing),
    );
    if (submitted == true && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Application submitted')),
      );
    }
  }

  Future<void> _confirmWithdraw(BuildContext context, WidgetRef ref) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Withdraw application?'),
        content: const Text(
          'You can re-apply later, but the listing owner will lose your previous details.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text(
              'Withdraw',
              style: TextStyle(color: AppTheme.errorColor, fontWeight: FontWeight.w800),
            ),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    try {
      await ref.read(applicationsRepositoryProvider).withdraw(
            type: listing.type,
            idOrSlug: listing.pathId,
          );
      ref.invalidate(myApplicationProvider(detailKey));
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Application withdrawn')),
        );
      }
    } on ApiException catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(currentUserProvider);
    final isOwner = user != null && listing.owner != null && listing.owner!.id == user.id;

    final bar = _BottomBarShell(
      child: _buildContent(context, ref, user, isOwner),
    );
    return bar;
  }

  void _openChat(BuildContext context, int seekerUserId) {
    final room = buildRoomName(
      type: listing.type,
      listingPathId: listing.pathId,
      seekerUserId: seekerUserId,
    );
    context.push('/messages/${Uri.encodeComponent(room)}', extra: listing.title);
  }

  Widget _buildContent(
    BuildContext context,
    WidgetRef ref,
    dynamic user, // AppUser? — kept loose to avoid an extra import here
    bool isOwner,
  ) {
    if (user == null) {
      return ElevatedButton(
        onPressed: () => context.push(AppRoutes.login),
        child: Text(listing.isJob ? 'Sign in to apply' : 'Sign in to enquire'),
      );
    }

    if (isOwner) {
      return Container(
        padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 18),
        decoration: BoxDecoration(
          color: const Color(0xFFEFF6FF),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFBFDBFE)),
        ),
        child: const Row(
          children: [
            Icon(Icons.verified_user_outlined, color: AppTheme.primaryColor),
            SizedBox(width: 10),
            Expanded(
              child: Text(
                'You posted this listing',
                style: TextStyle(fontWeight: FontWeight.w800, color: AppTheme.primaryColor),
              ),
            ),
          ],
        ),
      );
    }

    final messageButton = _MessageOwnerIconButton(
      onTap: () => _openChat(context, user.id as int),
    );

    final myAppAsync = ref.watch(myApplicationProvider(detailKey));
    return myAppAsync.when(
      loading: () => const SizedBox(
        height: 56,
        child: Center(child: CircularProgressIndicator(strokeWidth: 2.5)),
      ),
      error: (_, __) => Row(
        children: [
          Expanded(
            child: ElevatedButton(
              onPressed: () => _openApplicationForm(context),
              child: Text(listing.isJob ? 'Apply now' : 'Enquire now'),
            ),
          ),
          const SizedBox(width: 8),
          messageButton,
        ],
      ),
      data: (app) {
        if (app == null) {
          return Row(
            children: [
              Expanded(
                child: ElevatedButton(
                  onPressed: () => _openApplicationForm(context),
                  child: Text(listing.isJob ? 'Apply now' : 'Enquire now'),
                ),
              ),
              const SizedBox(width: 8),
              messageButton,
            ],
          );
        }
        return Row(
          children: [
            Expanded(
              child: _AppliedRow(
                app: app,
                onWithdraw: () => _confirmWithdraw(context, ref),
              ),
            ),
            const SizedBox(width: 4),
            messageButton,
          ],
        );
      },
    );
  }
}

class _AppliedRow extends StatelessWidget {
  const _AppliedRow({required this.app, required this.onWithdraw});
  final Application app;
  final VoidCallback onWithdraw;

  @override
  Widget build(BuildContext context) {
    final color = switch (app.status) {
      ApplicationStatus.accepted => AppTheme.secondaryColor,
      ApplicationStatus.rejected => AppTheme.errorColor,
      _ => AppTheme.primaryColor,
    };
    return Row(
      children: [
        Expanded(
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 16),
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: color.withValues(alpha: 0.25)),
            ),
            child: Row(
              children: [
                Icon(Icons.check_circle_outline_rounded, color: color, size: 20),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Application ${app.status.label.toLowerCase()}',
                        style: TextStyle(
                          color: color,
                          fontWeight: FontWeight.w800,
                          fontSize: 14,
                        ),
                      ),
                      Text(
                        'Sent ${DateFormat.yMMMd().format(app.appliedAt)}',
                        style: const TextStyle(color: Colors.black54, fontSize: 12),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(width: 12),
        IconButton(
          tooltip: 'Withdraw',
          onPressed: onWithdraw,
          icon: const Icon(Icons.delete_outline_rounded, color: AppTheme.errorColor),
        ),
      ],
    );
  }
}

class _MessageOwnerIconButton extends StatelessWidget {
  const _MessageOwnerIconButton({required this.onTap});
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 56,
      width: 56,
      child: Material(
        color: Colors.white,
        shape: const CircleBorder(),
        elevation: 0,
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: onTap,
          child: Container(
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: AppTheme.primaryColor),
            ),
            child: const Icon(
              Icons.chat_bubble_outline_rounded,
              color: AppTheme.primaryColor,
            ),
          ),
        ),
      ),
    );
  }
}

class _BottomBarShell extends StatelessWidget {
  const _BottomBarShell({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 14,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          child: child,
        ),
      ),
    );
  }
}
