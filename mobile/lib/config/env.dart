import 'dart:io' show Platform;
import 'package:flutter/foundation.dart';

/// App-wide configuration that varies by build mode and platform.
///
/// In debug mode the app talks to a locally running Django server. The
/// host differs by platform: the Android emulator routes `10.0.2.2` to
/// the host machine's loopback, while iOS simulator can reach
/// `localhost` directly.
class Env {
  const Env._();

  /// Production REST endpoint. Backend lives on its own subdomain (Django
  /// on AWS ECS); the marketing site at settleau.com is a separate
  /// Next.js deployment that does NOT proxy `/api`.
  static const String _prodApiUrl = 'https://api.settleau.com/api';

  /// Production WebSocket endpoint. The ASGI app (Daphne) is reachable
  /// through the raw ECS hostname — AWS hasn't issued a friendly
  /// subdomain for it yet, so we hard-code the ECS DNS.
  static const String _prodWsUrl =
      'wss://se-9361bf911b7c4ffb88329eb770700ed5.ecs.ap-southeast-2.on.aws/ws';

  static const int _localPort = 8000;

  /// Sentry DSN. Empty string disables Sentry entirely (no-op init).
  /// Override at build time with `--dart-define=SENTRY_DSN=...`.
  static const String sentryDsn = String.fromEnvironment('SENTRY_DSN');

  /// Allow overriding the API URL at build time:
  /// `flutter run --dart-define=API_URL=https://api.settleau.com/api`
  static const String _apiUrlOverride = String.fromEnvironment('API_URL');

  /// Optional WebSocket override — only needed when API + WS hosts
  /// differ (which is the case in production right now).
  static const String _wsUrlOverride = String.fromEnvironment('WS_URL');

  /// Toggle this to `true` to test against the production backend
  /// even when running in debug mode (e.g. launching from Xcode).
  static const bool _forceProduction = true;

  static String get apiBaseUrl {
    if (_apiUrlOverride.isNotEmpty) return _apiUrlOverride;
    if (kReleaseMode || _forceProduction) return _prodApiUrl;
    return _localApiUrl;
  }

  static String get _localApiUrl {
    if (kIsWeb) return 'http://localhost:$_localPort/api';
    if (Platform.isAndroid) return 'http://10.0.2.2:$_localPort/api';
    // When running on a physical iOS device, localhost refers to the phone.
    // We use the host Mac's local network IP to reach the local development backend.
    const String macIp = '10.99.0.48';
    return 'http://$macIp:$_localPort/api';
  }


  /// Origin used to absolutise relative media URLs returned by Django
  /// (e.g. `/media/listing_images/foo.jpg`).
  static String get mediaOrigin {
    final uri = Uri.parse(apiBaseUrl);
    return '${uri.scheme}://${uri.authority}';
  }

  /// WebSocket origin used by the chat socket. Resolution order:
  ///   1. `--dart-define=WS_URL=...`
  ///   2. In release mode → the hard-coded prod ECS endpoint
  ///   3. Otherwise → derived from [apiBaseUrl] by swapping scheme +
  ///      replacing `/api` with `/ws` (works for local dev where Django
  ///      serves both HTTP and WS on the same host).
  static String get wsBaseUrl {
    if (_wsUrlOverride.isNotEmpty) return _wsUrlOverride;
    if ((kReleaseMode || _forceProduction) && _apiUrlOverride.isEmpty) return _prodWsUrl;

    final uri = Uri.parse(apiBaseUrl);
    final wsScheme = uri.scheme == 'https' ? 'wss' : 'ws';
    final basePath = uri.path.endsWith('/api')
        ? uri.path.substring(0, uri.path.length - 4)
        : uri.path;
    return '$wsScheme://${uri.authority}$basePath/ws';
  }

  static bool get isProduction => kReleaseMode && _apiUrlOverride.isEmpty;
}
