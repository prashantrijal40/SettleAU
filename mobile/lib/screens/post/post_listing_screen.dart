import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/providers/app_providers.dart';
import 'package:settleau_mobile/providers/listings_controller.dart';
import 'package:settleau_mobile/repositories/listings_repository.dart';
import 'package:settleau_mobile/routing/app_router.dart';
import 'package:settleau_mobile/utils/theme.dart';
import 'package:settleau_mobile/utils/validators.dart';
import 'package:settleau_mobile/widgets/auth_form_field.dart';

const _maxGalleryPhotos = 6;

const _jobTypes = <(String, String)>[
  ('FT', 'Full-time'),
  ('PT', 'Part-time'),
  ('CT', 'Contract'),
  ('CS', 'Casual'),
];

const _roomTypes = <(String, String)>[
  ('PR', 'Private room'),
  ('SH', 'Shared'),
  ('ST', 'Studio'),
];

class PostListingScreen extends ConsumerStatefulWidget {
  const PostListingScreen({super.key, this.initial});

  /// When provided the screen runs in **edit mode**: the type selector is
  /// locked, all fields are prefilled, the gallery section is hidden
  /// (backend doesn't process it on update), and submit calls
  /// updateListing instead of createListing.
  final Listing? initial;

  bool get isEditing => initial != null;

  @override
  ConsumerState<PostListingScreen> createState() => _PostListingScreenState();
}

class _PostListingScreenState extends ConsumerState<PostListingScreen> {
  final _formKey = GlobalKey<FormState>();
  final _picker = ImagePicker();

  late ListingType _type;

  late final TextEditingController _title;
  late final TextEditingController _description;
  late final TextEditingController _location;

  late final TextEditingController _salaryRange;
  late final TextEditingController _requirements;
  late String _jobType;

  late final TextEditingController _pricePerWeek;
  late final TextEditingController _amenities;
  late String _roomType;

  File? _coverImage;
  bool _coverCleared = false;
  final List<File> _gallery = [];

  bool _isLoading = false;
  String? _error;
  Map<String, List<String>> _fieldErrors = {};

  @override
  void initState() {
    super.initState();
    final initial = widget.initial;
    _type = initial?.type ?? ListingType.job;

    _title = TextEditingController(text: initial?.title ?? '');
    _description = TextEditingController(text: initial?.description ?? '');
    _location = TextEditingController(text: initial?.location ?? '');

    _salaryRange = TextEditingController(text: initial?.salaryRange ?? '');
    _requirements = TextEditingController(text: initial?.requirements ?? '');
    _jobType = initial?.jobType ?? 'FT';

    _pricePerWeek = TextEditingController(
      text: initial?.pricePerWeek != null
          ? initial!.pricePerWeek!.toStringAsFixed(0)
          : '',
    );
    _amenities = TextEditingController(text: initial?.amenities ?? '');
    _roomType = initial?.roomType ?? 'PR';
  }

  @override
  void dispose() {
    _title.dispose();
    _description.dispose();
    _location.dispose();
    _salaryRange.dispose();
    _requirements.dispose();
    _pricePerWeek.dispose();
    _amenities.dispose();
    super.dispose();
  }

  Future<void> _pickCover() async {
    try {
      final picked = await _picker.pickImage(
        source: ImageSource.gallery,
        maxWidth: 2000,
        imageQuality: 85,
      );
      if (picked == null) return;
      setState(() {
        _coverImage = File(picked.path);
        _coverCleared = false;
      });
    } catch (e) {
      _showSnack('Could not open the photo picker.');
    }
  }

  Future<void> _pickGallery() async {
    try {
      final remaining = _maxGalleryPhotos - _gallery.length;
      if (remaining <= 0) return;
      final picked = await _picker.pickMultiImage(
        maxWidth: 2000,
        imageQuality: 85,
        limit: remaining,
      );
      if (picked.isEmpty) return;
      setState(() {
        for (final x in picked.take(remaining)) {
          _gallery.add(File(x.path));
        }
      });
    } catch (e) {
      _showSnack('Could not open the photo picker.');
    }
  }

  void _showSnack(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    final draft = NewListingDraft(
      type: _type,
      title: _title.text.trim(),
      description: _description.text.trim(),
      location: _location.text.trim(),
      coverImage: _coverImage,
      galleryImages: widget.isEditing ? const [] : _gallery,
      salaryRange: _type == ListingType.job ? _salaryRange.text.trim() : null,
      jobType: _type == ListingType.job ? _jobType : null,
      requirements: _type == ListingType.job ? _requirements.text.trim() : null,
      pricePerWeek: _type == ListingType.room
          ? double.tryParse(_pricePerWeek.text.trim())
          : null,
      roomType: _type == ListingType.room ? _roomType : null,
      amenities: _type == ListingType.room ? _amenities.text.trim() : null,
    );

    setState(() {
      _isLoading = true;
      _error = null;
      _fieldErrors = {};
    });

    try {
      final repo = ref.read(listingsRepositoryProvider);
      final Listing result;
      if (widget.isEditing) {
        result = await repo.updateListing(
          type: _type,
          idOrSlug: widget.initial!.pathId,
          draft: draft,
          clearCoverImage: _coverCleared,
        );
        // Refresh feeds + the detail cache so changes show immediately.
        ref.invalidate(allListingsProvider);
        ref.invalidate(myListingsProvider);
        ref.invalidate(listingDetailProvider(
          ListingDetailKey(_type, widget.initial!.pathId),
        ));
      } else {
        result = await repo.createListing(draft);
        ref.invalidate(allListingsProvider);
        ref.invalidate(myListingsProvider);
      }
      if (!mounted) return;
      context.go(
        '${AppRoutes.listingDetail}/${result.type.apiValue}/${result.pathId}',
      );
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _fieldErrors = e.fieldErrors;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Something went wrong. Please try again.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  String? _serverError(String key) {
    final messages = _fieldErrors[key];
    if (messages == null || messages.isEmpty) return null;
    return messages.first;
  }

  @override
  Widget build(BuildContext context) {
    final isEditing = widget.isEditing;
    return Scaffold(
      backgroundColor: AppTheme.backgroundColor,
      appBar: AppBar(
        title: Text(isEditing ? 'Edit listing' : 'Post a listing'),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _TypeSelector(
                  selected: _type,
                  onChanged: _isLoading || isEditing
                      ? null
                      : (t) => setState(() => _type = t),
                ),
                const SizedBox(height: 20),
                if (_error != null) ...[
                  _ErrorBanner(message: _error!),
                  const SizedBox(height: 16),
                ],
                AuthFormField(
                  label: 'Title',
                  controller: _title,
                  hint: _type == ListingType.job
                      ? 'e.g. Barista in Surry Hills'
                      : 'e.g. Sunny private room near Bondi',
                  validator: (v) {
                    final base = Validators.required(v, fieldName: 'Title');
                    return base ?? _serverError('title');
                  },
                  enabled: !_isLoading,
                  textInputAction: TextInputAction.next,
                ),
                const SizedBox(height: 16),
                AuthFormField(
                  label: 'Location',
                  controller: _location,
                  hint: 'Suburb, City',
                  prefixIcon: Icons.location_on_outlined,
                  validator: (v) {
                    final base = Validators.required(v, fieldName: 'Location');
                    return base ?? _serverError('location');
                  },
                  enabled: !_isLoading,
                  textInputAction: TextInputAction.next,
                ),
                const SizedBox(height: 16),
                if (_type == ListingType.job) ...[
                  AuthFormField(
                    label: 'Salary range',
                    controller: _salaryRange,
                    hint: 'e.g. \$30 – \$35 per hour',
                    prefixIcon: Icons.payments_outlined,
                    validator: (v) {
                      final base = Validators.required(v, fieldName: 'Salary range');
                      return base ?? _serverError('salary_range');
                    },
                    enabled: !_isLoading,
                    textInputAction: TextInputAction.next,
                  ),
                  const SizedBox(height: 16),
                  _ChoicePickerField<String>(
                    label: 'Job type',
                    value: _jobType,
                    options: _jobTypes,
                    onChanged: _isLoading
                        ? null
                        : (v) => setState(() => _jobType = v),
                  ),
                  const SizedBox(height: 16),
                ] else ...[
                  AuthFormField(
                    label: 'Price per week (AUD)',
                    controller: _pricePerWeek,
                    hint: 'e.g. 350',
                    prefixIcon: Icons.payments_outlined,
                    keyboardType: const TextInputType.numberWithOptions(decimal: true),
                    validator: (v) {
                      final base = Validators.required(v, fieldName: 'Price');
                      if (base != null) return base;
                      final n = double.tryParse(v!.trim());
                      if (n == null || n <= 0) return 'Enter a valid weekly price.';
                      return _serverError('price_per_week');
                    },
                    enabled: !_isLoading,
                    textInputAction: TextInputAction.next,
                  ),
                  const SizedBox(height: 16),
                  _ChoicePickerField<String>(
                    label: 'Room type',
                    value: _roomType,
                    options: _roomTypes,
                    onChanged: _isLoading
                        ? null
                        : (v) => setState(() => _roomType = v),
                  ),
                  const SizedBox(height: 16),
                ],
                _MultilineField(
                  label: 'Description',
                  controller: _description,
                  hint: 'Tell people what this listing offers, who it suits, and any rules.',
                  validator: (v) {
                    final base = Validators.required(v, fieldName: 'Description');
                    return base ?? _serverError('description');
                  },
                  enabled: !_isLoading,
                ),
                const SizedBox(height: 16),
                _MultilineField(
                  label: _type == ListingType.job ? 'Requirements' : 'Amenities',
                  controller: _type == ListingType.job ? _requirements : _amenities,
                  hint: _type == ListingType.job
                      ? 'Skills, experience, certifications…'
                      : 'WiFi, Parking, Furnished, Bills included…',
                  validator: (v) {
                    final base = Validators.required(
                      v,
                      fieldName: _type == ListingType.job ? 'Requirements' : 'Amenities',
                    );
                    if (base != null) return base;
                    return _serverError(
                      _type == ListingType.job ? 'requirements' : 'amenities',
                    );
                  },
                  enabled: !_isLoading,
                ),
                const SizedBox(height: 24),
                _SectionTitle('Cover photo'),
                const SizedBox(height: 8),
                _CoverPhotoPicker(
                  image: _coverImage,
                  existingUrl: _coverCleared ? null : widget.initial?.coverImage,
                  onPick: _isLoading ? null : _pickCover,
                  onRemove: _isLoading
                      ? null
                      : () => setState(() {
                            _coverImage = null;
                            _coverCleared = true;
                          }),
                ),
                if (!isEditing) ...[
                  const SizedBox(height: 20),
                  _SectionTitle('More photos (optional)'),
                  const SizedBox(height: 8),
                  _GalleryPicker(
                    files: _gallery,
                    onAdd: _isLoading || _gallery.length >= _maxGalleryPhotos
                        ? null
                        : _pickGallery,
                    onRemove: _isLoading
                        ? null
                        : (i) => setState(() => _gallery.removeAt(i)),
                  ),
                ],
                const SizedBox(height: 28),
                ElevatedButton(
                  onPressed: _isLoading ? null : _submit,
                  child: _isLoading
                      ? const SizedBox(
                          height: 24,
                          width: 24,
                          child: CircularProgressIndicator(
                            color: Colors.white,
                            strokeWidth: 2,
                          ),
                        )
                      : Text(isEditing ? 'Save changes' : 'Publish listing'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _TypeSelector extends StatelessWidget {
  const _TypeSelector({required this.selected, required this.onChanged});
  final ListingType selected;
  final ValueChanged<ListingType>? onChanged;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Row(
        children: [
          Expanded(
            child: _TypeButton(
              label: 'Job',
              icon: Icons.work_outline_rounded,
              selected: selected == ListingType.job,
              accent: AppTheme.primaryColor,
              onTap: onChanged == null ? null : () => onChanged!(ListingType.job),
            ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: _TypeButton(
              label: 'Room',
              icon: Icons.home_outlined,
              selected: selected == ListingType.room,
              accent: AppTheme.secondaryColor,
              onTap: onChanged == null ? null : () => onChanged!(ListingType.room),
            ),
          ),
        ],
      ),
    );
  }
}

class _TypeButton extends StatelessWidget {
  const _TypeButton({
    required this.label,
    required this.icon,
    required this.selected,
    required this.accent,
    required this.onTap,
  });
  final String label;
  final IconData icon;
  final bool selected;
  final Color accent;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? accent : Colors.transparent,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 14),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, color: selected ? Colors.white : Colors.black54, size: 20),
              const SizedBox(width: 8),
              Text(
                label,
                style: TextStyle(
                  color: selected ? Colors.white : Colors.black87,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MultilineField extends StatelessWidget {
  const _MultilineField({
    required this.label,
    required this.controller,
    required this.hint,
    this.validator,
    this.enabled = true,
  });

  final String label;
  final TextEditingController controller;
  final String hint;
  final String? Function(String?)? validator;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SectionTitle(label),
        const SizedBox(height: 8),
        TextFormField(
          controller: controller,
          enabled: enabled,
          maxLines: 5,
          minLines: 3,
          autovalidateMode: AutovalidateMode.onUserInteraction,
          validator: validator,
          decoration: InputDecoration(hintText: hint),
        ),
      ],
    );
  }
}

class _ChoicePickerField<T> extends StatelessWidget {
  const _ChoicePickerField({
    required this.label,
    required this.value,
    required this.options,
    required this.onChanged,
  });

  final String label;
  final T value;
  final List<(T, String)> options;
  final ValueChanged<T>? onChanged;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SectionTitle(label),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: options.map((opt) {
            final isSelected = opt.$1 == value;
            return Material(
              color: isSelected ? AppTheme.primaryColor : Colors.white,
              borderRadius: BorderRadius.circular(20),
              child: InkWell(
                borderRadius: BorderRadius.circular(20),
                onTap: onChanged == null ? null : () => onChanged!(opt.$1),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: isSelected
                          ? AppTheme.primaryColor
                          : const Color(0xFFE2E8F0),
                    ),
                  ),
                  child: Text(
                    opt.$2,
                    style: TextStyle(
                      color: isSelected ? Colors.white : Colors.black87,
                      fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                    ),
                  ),
                ),
              ),
            );
          }).toList(),
        ),
      ],
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.text);
  final String text;
  @override
  Widget build(BuildContext context) {
    return Text(
      text,
      style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14),
    );
  }
}

class _CoverPhotoPicker extends StatelessWidget {
  const _CoverPhotoPicker({
    required this.image,
    required this.onPick,
    required this.onRemove,
    this.existingUrl,
  });

  final File? image;

  /// URL of an already-uploaded cover (edit mode). Shown only when no
  /// fresh local file has been picked.
  final String? existingUrl;

  final VoidCallback? onPick;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) {
    if (image == null && (existingUrl == null || existingUrl!.isEmpty)) {
      return _AddPhotoTile(label: 'Add cover photo', onTap: onPick);
    }
    return Stack(
      children: [
        InkWell(
          onTap: onPick,
          borderRadius: BorderRadius.circular(16),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(16),
            child: AspectRatio(
              aspectRatio: 16 / 9,
              child: image != null
                  ? Image.file(image!, fit: BoxFit.cover)
                  : Image.network(
                      existingUrl!,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Container(
                        color: const Color(0xFFEEF2FF),
                        child: const Icon(
                          Icons.broken_image_outlined,
                          color: AppTheme.primaryColor,
                          size: 40,
                        ),
                      ),
                    ),
            ),
          ),
        ),
        Positioned(
          top: 8,
          right: 8,
          child: _RemoveButton(onTap: onRemove),
        ),
      ],
    );
  }
}

class _GalleryPicker extends StatelessWidget {
  const _GalleryPicker({
    required this.files,
    required this.onAdd,
    required this.onRemove,
  });

  final List<File> files;
  final VoidCallback? onAdd;
  final ValueChanged<int>? onRemove;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 10,
      runSpacing: 10,
      children: [
        for (var i = 0; i < files.length; i++)
          SizedBox(
            width: 96,
            height: 96,
            child: Stack(
              children: [
                Positioned.fill(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.file(files[i], fit: BoxFit.cover),
                  ),
                ),
                Positioned(
                  top: 4,
                  right: 4,
                  child: _RemoveButton(onTap: onRemove == null ? null : () => onRemove!(i)),
                ),
              ],
            ),
          ),
        if (files.length < _maxGalleryPhotos)
          SizedBox(
            width: 96,
            height: 96,
            child: _AddPhotoTile(
              label: 'Add',
              compact: true,
              onTap: onAdd,
            ),
          ),
      ],
    );
  }
}

class _AddPhotoTile extends StatelessWidget {
  const _AddPhotoTile({
    required this.label,
    required this.onTap,
    this.compact = false,
  });
  final String label;
  final VoidCallback? onTap;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final disabled = onTap == null;
    final container = Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(compact ? 12 : 16),
        border: Border.all(
          color: const Color(0xFFE2E8F0),
          style: BorderStyle.solid,
        ),
      ),
      padding: EdgeInsets.symmetric(vertical: compact ? 12 : 28),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.add_a_photo_outlined,
            size: compact ? 22 : 30,
            color: disabled ? Colors.grey : AppTheme.primaryColor,
          ),
          if (!compact) ...[
            const SizedBox(height: 8),
            Text(
              label,
              style: TextStyle(
                color: disabled ? Colors.grey : AppTheme.primaryColor,
                fontWeight: FontWeight.w700,
              ),
            ),
          ] else ...[
            const SizedBox(height: 4),
            Text(
              label,
              style: TextStyle(
                color: disabled ? Colors.grey : AppTheme.primaryColor,
                fontWeight: FontWeight.w700,
                fontSize: 11,
              ),
            ),
          ],
        ],
      ),
    );

    if (compact) {
      return Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: onTap,
          child: container,
        ),
      );
    }
    return AspectRatio(
      aspectRatio: 16 / 9,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: onTap,
          child: container,
        ),
      ),
    );
  }
}

class _RemoveButton extends StatelessWidget {
  const _RemoveButton({required this.onTap});
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.black54,
      shape: const CircleBorder(),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: const Padding(
          padding: EdgeInsets.all(4),
          child: Icon(Icons.close_rounded, color: Colors.white, size: 16),
        ),
      ),
    );
  }
}

class _ErrorBanner extends StatelessWidget {
  const _ErrorBanner({required this.message});
  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppTheme.errorColor.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.errorColor.withValues(alpha: 0.25)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.error_outline, color: AppTheme.errorColor, size: 20),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                color: AppTheme.errorColor,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
