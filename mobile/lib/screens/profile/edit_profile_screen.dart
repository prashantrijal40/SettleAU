import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/models/user_model.dart';
import 'package:settleau_mobile/providers/auth_controller.dart';
import 'package:settleau_mobile/utils/theme.dart';
import 'package:settleau_mobile/utils/validators.dart';
import 'package:settleau_mobile/widgets/auth_form_field.dart';

class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key});

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();

  late final TextEditingController _displayName;
  late final TextEditingController _firstName;
  late final TextEditingController _lastName;
  late final TextEditingController _location;
  late final TextEditingController _phone;
  late final TextEditingController _contactEmail;
  late final TextEditingController _companyName;
  late bool _showEmail;
  late bool _showPhone;

  /// Track the original contact email so we can detect changes and warn
  /// the user that saving will re-trigger the verification email.
  late String _originalContactEmail;

  bool _isLoading = false;
  String? _error;
  Map<String, List<String>> _fieldErrors = {};

  @override
  void initState() {
    super.initState();
    final user = ref.read(currentUserProvider);
    _displayName = TextEditingController(text: user?.displayName ?? '');
    _firstName = TextEditingController(text: user?.firstName ?? '');
    _lastName = TextEditingController(text: user?.lastName ?? '');
    _location = TextEditingController(text: user?.location ?? '');
    _phone = TextEditingController(text: user?.phoneNumber ?? '');
    _contactEmail = TextEditingController(text: user?.contactEmail ?? '');
    _companyName = TextEditingController(text: user?.companyName ?? '');
    _showEmail = user?.showEmail ?? false;
    _showPhone = user?.showPhone ?? false;
    _originalContactEmail = user?.contactEmail ?? '';
  }

  @override
  void dispose() {
    _displayName.dispose();
    _firstName.dispose();
    _lastName.dispose();
    _location.dispose();
    _phone.dispose();
    _contactEmail.dispose();
    _companyName.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _isLoading = true;
      _error = null;
      _fieldErrors = {};
    });
    try {
      await ref.read(authControllerProvider.notifier).updateProfile(
            displayName: _displayName.text.trim(),
            firstName: _firstName.text.trim(),
            lastName: _lastName.text.trim(),
            location: _location.text.trim(),
            phoneNumber: _phone.text.trim(),
            contactEmail: _contactEmail.text.trim(),
            companyName: _companyName.text.trim(),
            showEmail: _showEmail,
            showPhone: _showPhone,
          );
      if (!mounted) return;
      final emailChanged =
          _contactEmail.text.trim() != _originalContactEmail.trim();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(emailChanged
              ? 'Profile saved. Check your new contact email for a verification link.'
              : 'Profile saved.'),
        ),
      );
      context.pop();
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
    final user = ref.watch(currentUserProvider);
    if (user == null) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    return Scaffold(
      backgroundColor: AppTheme.backgroundColor,
      appBar: AppBar(
        title: const Text('Edit profile'),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _Header(user: user),
                const SizedBox(height: 24),
                if (_error != null) ...[
                  _ErrorBanner(message: _error!),
                  const SizedBox(height: 16),
                ],
                _SectionTitle('Public profile'),
                const SizedBox(height: 8),
                AuthFormField(
                  label: 'Display name',
                  controller: _displayName,
                  hint: 'How others see you',
                  prefixIcon: Icons.badge_outlined,
                  validator: (v) {
                    final base = Validators.required(v, fieldName: 'Display name');
                    return base ?? _serverError('display_name');
                  },
                  enabled: !_isLoading,
                  textInputAction: TextInputAction.next,
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: AuthFormField(
                        label: 'First name',
                        controller: _firstName,
                        hint: 'Jane',
                        enabled: !_isLoading,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.givenName],
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: AuthFormField(
                        label: 'Last name',
                        controller: _lastName,
                        hint: 'Doe',
                        enabled: !_isLoading,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.familyName],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                AuthFormField(
                  label: 'Location',
                  controller: _location,
                  hint: 'Suburb, City',
                  prefixIcon: Icons.location_on_outlined,
                  enabled: !_isLoading,
                  textInputAction: TextInputAction.next,
                ),
                const SizedBox(height: 16),
                AuthFormField(
                  label: 'Company (employers only)',
                  controller: _companyName,
                  hint: 'Optional',
                  prefixIcon: Icons.business_outlined,
                  enabled: !_isLoading,
                  textInputAction: TextInputAction.next,
                ),
                const SizedBox(height: 24),
                _SectionTitle('Contact'),
                const SizedBox(height: 8),
                AuthFormField(
                  label: 'Phone',
                  controller: _phone,
                  hint: '04xx xxx xxx',
                  prefixIcon: Icons.phone_outlined,
                  keyboardType: TextInputType.phone,
                  enabled: !_isLoading,
                  textInputAction: TextInputAction.next,
                ),
                const SizedBox(height: 16),
                _ContactEmailField(
                  controller: _contactEmail,
                  user: user,
                  enabled: !_isLoading,
                  serverError: _serverError('contact_email'),
                ),
                const SizedBox(height: 24),
                _SectionTitle('Visibility'),
                const SizedBox(height: 8),
                _PrivacyToggle(
                  title: 'Show my contact email on listings',
                  subtitle:
                      'Only shown once your contact email is verified.',
                  value: _showEmail,
                  onChanged: _isLoading
                      ? null
                      : (v) => setState(() => _showEmail = v),
                ),
                const SizedBox(height: 8),
                _PrivacyToggle(
                  title: 'Show my phone number on listings',
                  subtitle:
                      'Make it easier for applicants and landlords to reach you directly.',
                  value: _showPhone,
                  onChanged: _isLoading
                      ? null
                      : (v) => setState(() => _showPhone = v),
                ),
                const SizedBox(height: 24),
                ElevatedButton(
                  onPressed: _isLoading ? null : _save,
                  child: _isLoading
                      ? const SizedBox(
                          height: 24,
                          width: 24,
                          child: CircularProgressIndicator(
                            color: Colors.white,
                            strokeWidth: 2,
                          ),
                        )
                      : const Text('Save changes'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.user});
  final AppUser user;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFF1F5F9)),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 28,
            backgroundColor: AppTheme.primaryColor.withValues(alpha: 0.1),
            child: Text(
              user.initials,
              style: const TextStyle(
                color: AppTheme.primaryColor,
                fontWeight: FontWeight.w900,
                fontSize: 18,
              ),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  user.email,
                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                ),
                const SizedBox(height: 2),
                const Text(
                  'Login email · not editable',
                  style: TextStyle(color: Colors.grey, fontSize: 12),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ContactEmailField extends StatelessWidget {
  const _ContactEmailField({
    required this.controller,
    required this.user,
    required this.enabled,
    this.serverError,
  });

  final TextEditingController controller;
  final AppUser user;
  final bool enabled;
  final String? serverError;

  @override
  Widget build(BuildContext context) {
    final filled = controller.text.trim().isNotEmpty;
    final isVerified = user.isContactEmailVerified && filled &&
        controller.text.trim() == (user.contactEmail ?? '').trim();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        AuthFormField(
          label: 'Contact email (for applicants)',
          controller: controller,
          hint: 'name@example.com',
          prefixIcon: Icons.alternate_email_rounded,
          keyboardType: TextInputType.emailAddress,
          textInputAction: TextInputAction.next,
          enabled: enabled,
          validator: (v) {
            if (v == null || v.trim().isEmpty) return null; // optional
            final base = Validators.email(v);
            return base ?? serverError;
          },
        ),
        const SizedBox(height: 6),
        if (filled)
          Padding(
            padding: const EdgeInsets.only(left: 4),
            child: Row(
              children: [
                Icon(
                  isVerified ? Icons.verified_rounded : Icons.error_outline_rounded,
                  size: 14,
                  color: isVerified ? AppTheme.secondaryColor : Colors.orange,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    isVerified
                        ? 'Verified'
                        : 'Not verified — save changes and check your inbox for the link.',
                    style: TextStyle(
                      fontSize: 12,
                      color: isVerified ? AppTheme.secondaryColor : Colors.orange[800],
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

class _PrivacyToggle extends StatelessWidget {
  const _PrivacyToggle({
    required this.title,
    required this.subtitle,
    required this.value,
    required this.onChanged,
  });

  final String title;
  final String subtitle;
  final bool value;
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFF1F5F9)),
      ),
      child: SwitchListTile.adaptive(
        value: value,
        onChanged: onChanged,
        activeColor: AppTheme.primaryColor,
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text(
          subtitle,
          style: const TextStyle(color: Colors.black54, fontSize: 12),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      ),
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
      style: const TextStyle(
        fontSize: 12,
        fontWeight: FontWeight.w900,
        letterSpacing: 0.6,
        color: Colors.grey,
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
