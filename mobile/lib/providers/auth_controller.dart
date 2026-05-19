import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:settleau_mobile/core/api/api_exception.dart';
import 'package:settleau_mobile/models/user_model.dart';
import 'package:settleau_mobile/providers/app_providers.dart';
import 'package:settleau_mobile/repositories/auth_repository.dart';

/// The three big states the rest of the app cares about:
/// - unknown   → splash, deciding where to send the user
/// - signedIn  → has a user
/// - signedOut → no session
sealed class AuthState {
  const AuthState();
}

class AuthUnknown extends AuthState {
  const AuthUnknown();
}

class AuthSignedOut extends AuthState {
  const AuthSignedOut();
}

class AuthSignedIn extends AuthState {
  const AuthSignedIn(this.user);
  final AppUser user;
}

class AuthController extends Notifier<AuthState> {
  late final AuthRepository _repo;

  @override
  AuthState build() {
    _repo = ref.read(authRepositoryProvider);
    // Bootstrap session asynchronously; UI shows splash while we resolve.
    // Scheduled on the next event-loop turn so we don't mutate state
    // during the synchronous build cycle.
    Future(_restore);
    return const AuthUnknown();
  }

  Future<void> _restore() async {
    try {
      final hasToken = await _repo.hasStoredSession();
      if (!hasToken) {
        state = const AuthSignedOut();
        return;
      }
      try {
        final user = await _repo.fetchProfile();
        state = AuthSignedIn(user);
      } on ApiException {
        // Token is bad / expired / network is offline. Drop the session
        // and route to login — user can re-auth.
        await _repo.logout();
        state = const AuthSignedOut();
      }
    } catch (_) {
      // Any unexpected failure during bootstrap → land on login. We must
      // never leave the user staring at the splash forever.
      state = const AuthSignedOut();
    }
  }

  Future<AppUser> signIn({required String email, required String password}) async {
    final result = await _repo.login(email: email, password: password);
    state = AuthSignedIn(result.user);
    return result.user;
  }

  Future<AppUser> register({
    required String email,
    required String password,
    required String firstName,
    required String lastName,
  }) async {
    final user = await _repo.register(
      email: email,
      password: password,
      firstName: firstName,
      lastName: lastName,
    );
    state = AuthSignedIn(user);
    return user;
  }

  /// Native Google sign-in → exchange the OAuth access token for a
  /// SettleAU JWT pair → transition to AuthSignedIn.
  Future<AppUser> signInWithGoogle() async {
    final social = ref.read(socialAuthServiceProvider);
    final accessToken = await social.signInWithGoogle();
    final result = await _repo.socialLogin(provider: 'google', accessToken: accessToken);
    state = AuthSignedIn(result.user);
    return result.user;
  }

  Future<AppUser> signInWithFacebook() async {
    final social = ref.read(socialAuthServiceProvider);
    final accessToken = await social.signInWithFacebook();
    final result = await _repo.socialLogin(provider: 'facebook', accessToken: accessToken);
    state = AuthSignedIn(result.user);
    return result.user;
  }

  Future<void> signOut() async {
    // Best-effort sign out of social providers too so the next launch
    // doesn't auto-pick the previously signed-in Google account.
    await ref.read(socialAuthServiceProvider).signOutAll();
    await _repo.logout();
    state = const AuthSignedOut();
  }

  /// Fetches the freshest profile from the server and replaces the
  /// signed-in user. Use after the user edits their profile so the rest
  /// of the app (header, avatar, etc.) sees the change immediately.
  Future<AppUser> refreshProfile() async {
    final user = await _repo.fetchProfile();
    state = AuthSignedIn(user);
    return user;
  }

  Future<AppUser> updateProfile({
    String? firstName,
    String? lastName,
    String? displayName,
    String? location,
    String? phoneNumber,
    String? contactEmail,
    String? companyName,
    bool? showEmail,
    bool? showPhone,
  }) async {
    final user = await _repo.updateProfile(
      firstName: firstName,
      lastName: lastName,
      displayName: displayName,
      location: location,
      phoneNumber: phoneNumber,
      contactEmail: contactEmail,
      companyName: companyName,
      showEmail: showEmail,
      showPhone: showPhone,
    );
    state = AuthSignedIn(user);
    return user;
  }

  Future<String> requestPasswordReset(String email) {
    return _repo.requestPasswordReset(email);
  }

  Future<String> confirmPasswordReset({
    required String uidb64,
    required String token,
    required String newPassword,
  }) {
    return _repo.confirmPasswordReset(
      uidb64: uidb64,
      token: token,
      newPassword: newPassword,
    );
  }
}

final authControllerProvider = NotifierProvider<AuthController, AuthState>(
  AuthController.new,
);

/// Convenience selector for screens that only need the current user.
final currentUserProvider = Provider<AppUser?>((ref) {
  final state = ref.watch(authControllerProvider);
  return state is AuthSignedIn ? state.user : null;
});
