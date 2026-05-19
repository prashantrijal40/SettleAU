import 'package:flutter_facebook_auth/flutter_facebook_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';

/// Custom error users can show in the UI without leaking native SDK details.
class SocialAuthException implements Exception {
  SocialAuthException(this.message, {this.cancelled = false});

  final String message;
  final bool cancelled;

  @override
  String toString() => 'SocialAuthException($message)';
}

/// Thin wrapper around the Google / Facebook native sign-in SDKs. Hides
/// the per-provider quirks from the rest of the app — both methods return
/// the raw OAuth access token that the backend `/api/social-login/`
/// endpoint validates against the provider.
class SocialAuthService {
  SocialAuthService({GoogleSignIn? googleSignIn, FacebookAuth? facebookAuth})
      : _googleSignIn = googleSignIn ?? GoogleSignIn(scopes: const ['email', 'profile']),
        _facebookAuth = facebookAuth ?? FacebookAuth.instance;

  final GoogleSignIn _googleSignIn;
  final FacebookAuth _facebookAuth;

  Future<String> signInWithGoogle() async {
    GoogleSignInAccount? account;
    try {
      account = await _googleSignIn.signIn();
    } catch (e) {
      throw SocialAuthException("Couldn't open Google sign-in. Check the iOS/Android config.");
    }
    if (account == null) {
      throw SocialAuthException('Sign-in cancelled.', cancelled: true);
    }
    final auth = await account.authentication;
    final token = auth.accessToken;
    if (token == null || token.isEmpty) {
      throw SocialAuthException("Google did not return an access token.");
    }
    return token;
  }

  Future<String> signInWithFacebook() async {
    LoginResult result;
    try {
      result = await _facebookAuth.login(permissions: const ['email', 'public_profile']);
    } catch (e) {
      throw SocialAuthException("Couldn't open Facebook sign-in. Check the iOS/Android config.");
    }
    switch (result.status) {
      case LoginStatus.success:
        final token = result.accessToken?.tokenString;
        if (token == null || token.isEmpty) {
          throw SocialAuthException('Facebook did not return an access token.');
        }
        return token;
      case LoginStatus.cancelled:
        throw SocialAuthException('Sign-in cancelled.', cancelled: true);
      case LoginStatus.failed:
      case LoginStatus.operationInProgress:
        throw SocialAuthException(result.message ?? 'Facebook sign-in failed.');
    }
  }

  /// Best-effort sign-out — called on app logout so the next launch
  /// doesn't auto-re-attach to a Google account we no longer want.
  Future<void> signOutAll() async {
    try {
      await _googleSignIn.signOut();
    } catch (_) {}
    try {
      await _facebookAuth.logOut();
    } catch (_) {}
  }
}
