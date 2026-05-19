import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/providers/app_providers.dart';
import 'package:settleau_mobile/providers/auth_controller.dart';
import 'package:settleau_mobile/providers/listings_controller.dart';
import 'package:settleau_mobile/repositories/applications_repository.dart';
import 'package:settleau_mobile/utils/theme.dart';
import 'package:settleau_mobile/utils/validators.dart';
import 'package:settleau_mobile/widgets/auth_form_field.dart';

/// Bottom-sheet style form. Accepts the parent listing so we can route the
/// submission, refresh the my-application state, and pop on success.
class ApplicationFormScreen extends ConsumerStatefulWidget {
  const ApplicationFormScreen({super.key, required this.listing});

  final Listing listing;

  @override
  ConsumerState<ApplicationFormScreen> createState() => _ApplicationFormScreenState();
}

class _ApplicationFormScreenState extends ConsumerState<ApplicationFormScreen> {
  final _formKey = GlobalKey<FormState>();

  // Shared
  late final TextEditingController _phone;
  late final TextEditingController _contactEmail;

  // Job
  final _coverLetter = TextEditingController();
  final _yearsExperience = TextEditingController();
  DateTime? _availableStart;
  File? _resume;
  String? _resumeFilename;

  // Room
  final _message = TextEditingController();
  final _occupation = TextEditingController();
  final _monthlyIncome = TextEditingController();
  DateTime? _moveInDate;

  bool _isLoading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final user = ref.read(currentUserProvider);
    _phone = TextEditingController(text: user?.phoneNumber ?? '');
    _contactEmail = TextEditingController(text: user?.contactEmail ?? user?.email ?? '');
  }

  @override
  void dispose() {
    _phone.dispose();
    _contactEmail.dispose();
    _coverLetter.dispose();
    _yearsExperience.dispose();
    _message.dispose();
    _occupation.dispose();
    _monthlyIncome.dispose();
    super.dispose();
  }

  Future<void> _pickResume() async {
    try {
      final result = await FilePicker.platform.pickFiles(
        type: FileType.custom,
        allowedExtensions: const ['pdf', 'doc', 'docx'],
        withData: false,
      );
      if (result == null || result.files.single.path == null) return;
      setState(() {
        _resume = File(result.files.single.path!);
        _resumeFilename = result.files.single.name;
      });
    } catch (_) {
      _showSnack('Could not open the file picker.');
    }
  }

  Future<void> _pickDate({
    required DateTime? current,
    required ValueChanged<DateTime> onPicked,
  }) async {
    final today = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: current ?? today,
      firstDate: today.subtract(const Duration(days: 1)),
      lastDate: today.add(const Duration(days: 365 * 2)),
    );
    if (picked != null) onPicked(picked);
  }

  void _showSnack(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final isJob = widget.listing.isJob;

    final draft = NewApplicationDraft(
      listingType: widget.listing.type,
      phone: _phone.text.trim(),
      contactEmail: _contactEmail.text.trim(),
      coverLetter: isJob ? _coverLetter.text.trim() : null,
      yearsExperience: isJob ? _yearsExperience.text.trim() : null,
      availableStart: isJob ? _availableStart : null,
      resume: isJob ? _resume : null,
      message: !isJob ? _message.text.trim() : null,
      occupation: !isJob ? _occupation.text.trim() : null,
      monthlyIncome: !isJob ? _monthlyIncome.text.trim() : null,
      moveInDate: !isJob ? _moveInDate : null,
    );

    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final repo = ref.read(applicationsRepositoryProvider);
      await repo.apply(
        type: widget.listing.type,
        idOrSlug: widget.listing.pathId,
        draft: draft,
      );
      // Refresh the parent's my-application state.
      ref.invalidate(myApplicationProvider(
        ListingDetailKey(widget.listing.type, widget.listing.pathId),
      ));
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _error = e.message);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Something went wrong. Please try again.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isJob = widget.listing.isJob;
    final mediaQuery = MediaQuery.of(context);

    return Padding(
      padding: EdgeInsets.only(bottom: mediaQuery.viewInsets.bottom),
      child: DraggableScrollableSheet(
        initialChildSize: 0.92,
        minChildSize: 0.5,
        maxChildSize: 0.95,
        expand: false,
        builder: (_, scrollController) {
          return Container(
            decoration: const BoxDecoration(
              color: AppTheme.backgroundColor,
              borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
            ),
            child: Column(
              children: [
                const SizedBox(height: 8),
                Container(
                  width: 40,
                  height: 5,
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(3),
                  ),
                ),
                const SizedBox(height: 16),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              isJob ? 'Apply for this job' : 'Apply for this room',
                              style: const TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              widget.listing.title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(color: Colors.black54),
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        onPressed: _isLoading ? null : () => Navigator.of(context).pop(),
                        icon: const Icon(Icons.close_rounded),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                Expanded(
                  child: SingleChildScrollView(
                    controller: scrollController,
                    padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
                    child: Form(
                      key: _formKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          if (_error != null) ...[
                            _ErrorBanner(message: _error!),
                            const SizedBox(height: 16),
                          ],
                          if (isJob) ..._jobFields() else ..._roomFields(),
                          const SizedBox(height: 16),
                          _ContactSection(
                            phone: _phone,
                            contactEmail: _contactEmail,
                            enabled: !_isLoading,
                          ),
                          const SizedBox(height: 24),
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
                                : const Text('Submit application'),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  List<Widget> _jobFields() {
    return [
      _MultilineField(
        label: 'Cover letter',
        controller: _coverLetter,
        hint: 'Why are you a good fit for this role?',
        validator: (v) => Validators.required(v, fieldName: 'Cover letter'),
        enabled: !_isLoading,
      ),
      const SizedBox(height: 16),
      AuthFormField(
        label: 'Years of experience',
        controller: _yearsExperience,
        hint: 'e.g. 3',
        keyboardType: TextInputType.number,
        enabled: !_isLoading,
      ),
      const SizedBox(height: 16),
      _DatePickerField(
        label: 'Available start date',
        value: _availableStart,
        onTap: _isLoading
            ? null
            : () => _pickDate(
                  current: _availableStart,
                  onPicked: (d) => setState(() => _availableStart = d),
                ),
        onClear: _availableStart == null
            ? null
            : () => setState(() => _availableStart = null),
      ),
      const SizedBox(height: 16),
      _ResumeField(
        filename: _resumeFilename,
        onPick: _isLoading ? null : _pickResume,
        onClear: _resume == null
            ? null
            : () => setState(() {
                  _resume = null;
                  _resumeFilename = null;
                }),
      ),
    ];
  }

  List<Widget> _roomFields() {
    return [
      _MultilineField(
        label: 'Message to landlord',
        controller: _message,
        hint: 'Tell the landlord about yourself and why you’d be a great housemate.',
        validator: (v) => Validators.required(v, fieldName: 'Message'),
        enabled: !_isLoading,
      ),
      const SizedBox(height: 16),
      AuthFormField(
        label: 'Occupation',
        controller: _occupation,
        hint: 'e.g. Full-time student, Software engineer',
        enabled: !_isLoading,
      ),
      const SizedBox(height: 16),
      AuthFormField(
        label: 'Monthly income',
        controller: _monthlyIncome,
        hint: 'e.g. \$4,500',
        enabled: !_isLoading,
      ),
      const SizedBox(height: 16),
      _DatePickerField(
        label: 'Move-in date',
        value: _moveInDate,
        onTap: _isLoading
            ? null
            : () => _pickDate(
                  current: _moveInDate,
                  onPicked: (d) => setState(() => _moveInDate = d),
                ),
        onClear: _moveInDate == null
            ? null
            : () => setState(() => _moveInDate = null),
      ),
    ];
  }
}

class _ContactSection extends StatelessWidget {
  const _ContactSection({
    required this.phone,
    required this.contactEmail,
    required this.enabled,
  });

  final TextEditingController phone;
  final TextEditingController contactEmail;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'How they’ll reach you',
          style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14),
        ),
        const SizedBox(height: 8),
        AuthFormField(
          label: 'Phone',
          controller: phone,
          hint: 'e.g. 04xx xxx xxx',
          prefixIcon: Icons.phone_outlined,
          keyboardType: TextInputType.phone,
          enabled: enabled,
        ),
        const SizedBox(height: 12),
        AuthFormField(
          label: 'Contact email',
          controller: contactEmail,
          hint: 'name@example.com',
          prefixIcon: Icons.email_outlined,
          keyboardType: TextInputType.emailAddress,
          validator: Validators.email,
          enabled: enabled,
        ),
      ],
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
        Text(label, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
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

class _DatePickerField extends StatelessWidget {
  const _DatePickerField({
    required this.label,
    required this.value,
    required this.onTap,
    required this.onClear,
  });

  final String label;
  final DateTime? value;
  final VoidCallback? onTap;
  final VoidCallback? onClear;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
        const SizedBox(height: 8),
        InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: [
                const Icon(Icons.calendar_today_outlined, color: Colors.black54),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    value == null ? 'Tap to pick a date' : DateFormat.yMMMd().format(value!),
                    style: TextStyle(
                      color: value == null ? Colors.black45 : Colors.black87,
                      fontWeight: value == null ? FontWeight.w500 : FontWeight.w700,
                    ),
                  ),
                ),
                if (onClear != null)
                  IconButton(
                    onPressed: onClear,
                    icon: const Icon(Icons.close_rounded),
                    visualDensity: VisualDensity.compact,
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _ResumeField extends StatelessWidget {
  const _ResumeField({
    required this.filename,
    required this.onPick,
    required this.onClear,
  });

  final String? filename;
  final VoidCallback? onPick;
  final VoidCallback? onClear;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('Resume (optional)',
            style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
        const SizedBox(height: 8),
        InkWell(
          onTap: onPick,
          borderRadius: BorderRadius.circular(16),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFE2E8F0)),
            ),
            child: Row(
              children: [
                Icon(
                  filename == null ? Icons.upload_file_outlined : Icons.description_outlined,
                  color: AppTheme.primaryColor,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    filename ?? 'Attach PDF or Word doc',
                    style: TextStyle(
                      color: filename == null ? Colors.black45 : Colors.black87,
                      fontWeight: filename == null ? FontWeight.w500 : FontWeight.w700,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                if (onClear != null)
                  IconButton(
                    onPressed: onClear,
                    icon: const Icon(Icons.close_rounded),
                    visualDensity: VisualDensity.compact,
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                  ),
              ],
            ),
          ),
        ),
      ],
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
        color: AppTheme.errorColor.withOpacity(0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.errorColor.withOpacity(0.25)),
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
