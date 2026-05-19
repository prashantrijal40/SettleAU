import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/models/application_model.dart';
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/providers/app_providers.dart';
import 'package:settleau_mobile/providers/listings_controller.dart';
import 'package:settleau_mobile/utils/theme.dart';

class ReceivedApplicationsScreen extends ConsumerWidget {
  const ReceivedApplicationsScreen({
    super.key,
    required this.type,
    required this.idOrSlug,
    this.listing,
  });

  final ListingType type;
  final String idOrSlug;

  /// Optional snapshot used for the appbar title — avoids a flash of
  /// "Applications" before the listing detail loads.
  final Listing? listing;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final key = ListingDetailKey(type, idOrSlug);
    final asyncApps = ref.watch(receivedApplicationsProvider(key));

    return Scaffold(
      backgroundColor: AppTheme.backgroundColor,
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Applications', style: TextStyle(fontSize: 18)),
            if (listing != null)
              Text(
                listing!.title,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w500,
                  color: Colors.black54,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
          ],
        ),
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(receivedApplicationsProvider(key));
          await ref.read(receivedApplicationsProvider(key).future);
        },
        child: asyncApps.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => _ErrorState(
            message: e is ApiException ? e.message : "Couldn't load applications.",
          ),
          data: (apps) {
            if (apps.isEmpty) return const _EmptyState();
            return ListView.separated(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
              physics: const AlwaysScrollableScrollPhysics(),
              itemCount: apps.length,
              separatorBuilder: (_, __) => const SizedBox(height: 12),
              itemBuilder: (_, i) => _ApplicationCard(app: apps[i], detailKey: key),
            );
          },
        ),
      ),
    );
  }
}

class _ApplicationCard extends ConsumerStatefulWidget {
  const _ApplicationCard({required this.app, required this.detailKey});
  final Application app;
  final ListingDetailKey detailKey;

  @override
  ConsumerState<_ApplicationCard> createState() => _ApplicationCardState();
}

class _ApplicationCardState extends ConsumerState<_ApplicationCard> {
  bool _expanded = false;
  bool _updating = false;

  Future<void> _setStatus(ApplicationStatus newStatus) async {
    if (_updating || newStatus == widget.app.status) return;
    setState(() => _updating = true);
    try {
      await ref.read(applicationsRepositoryProvider).updateStatus(
            applicationId: widget.app.id,
            type: widget.app.listingType,
            newStatus: newStatus,
          );
      ref.invalidate(receivedApplicationsProvider(widget.detailKey));
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Marked ${newStatus.label.toLowerCase()}')),
        );
      }
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => _updating = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = widget.app;
    final color = switch (app.status) {
      ApplicationStatus.accepted => AppTheme.secondaryColor,
      ApplicationStatus.rejected => AppTheme.errorColor,
      _ => AppTheme.primaryColor,
    };

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFF1F5F9)),
      ),
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 20,
                backgroundColor: AppTheme.primaryColor.withOpacity(0.1),
                child: Text(
                  _initials(app.applicantName ?? app.applicantEmail ?? '?'),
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
                            app.applicantName?.trim().isNotEmpty == true
                                ? app.applicantName!
                                : (app.applicantEmail ?? 'Applicant'),
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (app.applicantIsVerified) ...[
                          const SizedBox(width: 6),
                          const Icon(Icons.verified_rounded,
                              size: 16, color: AppTheme.primaryColor),
                        ],
                      ],
                    ),
                    if (app.applicantEmail != null && app.applicantEmail!.isNotEmpty)
                      Text(
                        app.applicantEmail!,
                        style: const TextStyle(color: Colors.black54, fontSize: 12),
                      ),
                    const SizedBox(height: 2),
                    Text(
                      'Applied ${DateFormat.yMMMd().format(app.appliedAt)}',
                      style: const TextStyle(color: Colors.grey, fontSize: 11),
                    ),
                  ],
                ),
              ),
              _StatusPill(status: app.status, color: color),
            ],
          ),
          const SizedBox(height: 12),
          if (_expanded) ..._details(app),
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton(
              onPressed: () => setState(() => _expanded = !_expanded),
              child: Text(_expanded ? 'Hide details' : 'View details'),
            ),
          ),
          const SizedBox(height: 4),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: _updating || app.status == ApplicationStatus.rejected
                      ? null
                      : () => _setStatus(ApplicationStatus.rejected),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppTheme.errorColor,
                    side: const BorderSide(color: AppTheme.errorColor),
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: const Text('Reject'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: ElevatedButton(
                  onPressed: _updating || app.status == ApplicationStatus.accepted
                      ? null
                      : () => _setStatus(ApplicationStatus.accepted),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.secondaryColor,
                    minimumSize: const Size.fromHeight(40),
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: const Text('Accept'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  List<Widget> _details(Application app) {
    final children = <Widget>[];

    if (app.listingType == ListingType.job) {
      if (app.coverLetter?.trim().isNotEmpty == true) {
        children.add(_DetailBlock(label: 'Cover letter', value: app.coverLetter!));
      }
      if (app.yearsExperience?.trim().isNotEmpty == true) {
        children.add(_DetailBlock(label: 'Experience', value: app.yearsExperience!));
      }
      if (app.availableStart != null) {
        children.add(_DetailBlock(
          label: 'Available start',
          value: DateFormat.yMMMd().format(app.availableStart!),
        ));
      }
      if (app.resumeUrl?.isNotEmpty == true) {
        children.add(_DetailBlock(label: 'Resume', value: app.resumeUrl!));
      }
    } else {
      if (app.message?.trim().isNotEmpty == true) {
        children.add(_DetailBlock(label: 'Message', value: app.message!));
      }
      if (app.occupation?.trim().isNotEmpty == true) {
        children.add(_DetailBlock(label: 'Occupation', value: app.occupation!));
      }
      if (app.monthlyIncome?.trim().isNotEmpty == true) {
        children.add(_DetailBlock(label: 'Monthly income', value: app.monthlyIncome!));
      }
      if (app.moveInDate != null) {
        children.add(_DetailBlock(
          label: 'Move-in date',
          value: DateFormat.yMMMd().format(app.moveInDate!),
        ));
      }
    }

    if (app.phone?.trim().isNotEmpty == true) {
      children.add(_DetailBlock(label: 'Phone', value: app.phone!));
    }
    if (app.contactEmail?.trim().isNotEmpty == true) {
      children.add(_DetailBlock(label: 'Contact email', value: app.contactEmail!));
    }

    if (children.isEmpty) {
      children.add(const Text('No additional details provided.',
          style: TextStyle(color: Colors.black54)));
    }

    return children;
  }

  String _initials(String input) {
    final tokens = input.split(RegExp(r'\s+|@')).where((t) => t.isNotEmpty).toList();
    if (tokens.isEmpty) return '?';
    if (tokens.length == 1) return tokens.first.substring(0, 1).toUpperCase();
    return (tokens[0].substring(0, 1) + tokens[1].substring(0, 1)).toUpperCase();
  }
}

class _DetailBlock extends StatelessWidget {
  const _DetailBlock({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label,
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: Colors.grey,
                letterSpacing: 0.5,
              )),
          const SizedBox(height: 4),
          Text(value, style: const TextStyle(fontSize: 14, height: 1.5)),
        ],
      ),
    );
  }
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.status, required this.color});
  final ApplicationStatus status;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.12),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        status.label,
        style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w800),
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
            Icon(Icons.mark_email_unread_outlined, size: 80, color: Colors.grey[300]),
            const SizedBox(height: 16),
            const Text(
              'No applications yet',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.grey),
            ),
            const SizedBox(height: 8),
            const Text(
              'When someone applies to this listing they will appear here.',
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
  const _ErrorState({required this.message});
  final String message;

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
              "Couldn't load applications",
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            Text(message, textAlign: TextAlign.center, style: const TextStyle(color: Colors.black54)),
          ],
        ),
      ),
    );
  }
}
