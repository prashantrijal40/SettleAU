import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:settleau_mobile/models/listing_model.dart';
import 'package:settleau_mobile/providers/auth_controller.dart';
import 'package:settleau_mobile/models/chat_model.dart';
import 'package:settleau_mobile/screens/applications/received_applications_screen.dart';
import 'package:settleau_mobile/screens/auth/forgot_password_screen.dart';
import 'package:settleau_mobile/screens/chat/chat_list_screen.dart';
import 'package:settleau_mobile/screens/chat/chat_room_screen.dart';
import 'package:settleau_mobile/screens/auth/login_screen.dart';
import 'package:settleau_mobile/screens/auth/register_screen.dart';
import 'package:settleau_mobile/screens/auth/reset_password_screen.dart';
import 'package:settleau_mobile/screens/home_shell.dart';
import 'package:settleau_mobile/screens/listings/listing_detail_screen.dart';
import 'package:settleau_mobile/screens/listings/listings_screen.dart';
import 'package:settleau_mobile/screens/my_listings/my_listings_screen.dart';
import 'package:settleau_mobile/screens/notifications/notifications_screen.dart';
import 'package:settleau_mobile/screens/placeholders/coming_soon_screen.dart';
import 'package:settleau_mobile/screens/post/post_listing_screen.dart';
import 'package:settleau_mobile/screens/profile/edit_profile_screen.dart';
import 'package:settleau_mobile/screens/profile/profile_screen.dart';
import 'package:settleau_mobile/screens/saved/saved_listings_screen.dart';
import 'package:settleau_mobile/screens/splash_screen.dart';

class AppRoutes {
  const AppRoutes._();
  static const splash = '/';
  static const login = '/login';
  static const register = '/register';
  static const forgotPassword = '/forgot-password';
  static const resetPassword = '/reset-password';
  static const home = '/home';
  static const search = '/search';
  static const post = '/post';
  static const messages = '/messages';
  static const profile = '/profile';
  static const listingDetail = '/listing'; // /listing/:type/:id
  static const myListings = '/my-listings';
  static const savedListings = '/saved-listings';
  static const editListing = '/edit-listing'; // /edit-listing/:type/:id
  static const editProfile = '/edit-profile';
  static const notifications = '/notifications';
}

/// Bridges the Riverpod auth state to GoRouter so the redirect logic
/// re-runs whenever the user signs in or out.
class _GoRouterRefreshNotifier extends ChangeNotifier {
  _GoRouterRefreshNotifier(this._ref) {
    _ref.listen<AuthState>(
      authControllerProvider,
      (_, __) => notifyListeners(),
    );
  }

  final Ref _ref;
}

final goRouterProvider = Provider<GoRouter>((ref) {
  // Eagerly instantiate the auth controller so its bootstrap runs immediately
  // — without this read, the controller wouldn't initialize until the first
  // redirect, and the `ref.listen` below wouldn't see the initial transition.
  ref.read(authControllerProvider);

  final notifier = _GoRouterRefreshNotifier(ref);
  ref.onDispose(notifier.dispose);

  final shellKey = GlobalKey<NavigatorState>();
  final rootKey = GlobalKey<NavigatorState>();

  return GoRouter(
    navigatorKey: rootKey,
    initialLocation: AppRoutes.splash,
    refreshListenable: notifier,
    debugLogDiagnostics: false,
    redirect: (context, state) {
      final auth = ref.read(authControllerProvider);
      final loc = state.matchedLocation;

      // While we don't yet know, leave the splash up.
      if (auth is AuthUnknown) {
        return loc == AppRoutes.splash ? null : AppRoutes.splash;
      }

      final atAuthRoute = loc == AppRoutes.login ||
          loc == AppRoutes.register ||
          loc == AppRoutes.forgotPassword ||
          loc.startsWith(AppRoutes.resetPassword);
      final atSplash = loc == AppRoutes.splash;

      if (auth is AuthSignedOut) {
        if (atAuthRoute) return null;
        return AppRoutes.login;
      }

      // Signed in.
      if (atAuthRoute || atSplash) return AppRoutes.home;
      return null;
    },
    routes: [
      GoRoute(
        path: AppRoutes.splash,
        builder: (_, __) => const SplashScreen(),
      ),
      GoRoute(
        path: AppRoutes.login,
        builder: (_, __) => const LoginScreen(),
      ),
      GoRoute(
        path: AppRoutes.register,
        builder: (_, __) => const RegisterScreen(),
      ),
      GoRoute(
        path: AppRoutes.forgotPassword,
        builder: (_, __) => const ForgotPasswordScreen(),
      ),
      GoRoute(
        path: AppRoutes.resetPassword,
        builder: (_, st) => ResetPasswordScreen(
          uidb64: st.uri.queryParameters['uidb64'] ?? '',
          token: st.uri.queryParameters['token'] ?? '',
        ),
      ),
      ShellRoute(
        navigatorKey: shellKey,
        builder: (_, __, child) => HomeShell(child: child),
        routes: [
          GoRoute(
            path: AppRoutes.home,
            pageBuilder: (_, __) => const NoTransitionPage(child: ListingsScreen()),
          ),
          GoRoute(
            path: AppRoutes.search,
            pageBuilder: (_, __) => const NoTransitionPage(
              child: ComingSoonScreen(
                title: 'Search',
                description: 'Advanced filters and saved searches are coming soon.',
                icon: Icons.search_rounded,
              ),
            ),
          ),
          GoRoute(
            path: AppRoutes.post,
            pageBuilder: (_, __) => const NoTransitionPage(child: PostListingScreen()),
          ),
          GoRoute(
            path: AppRoutes.messages,
            pageBuilder: (_, __) => const NoTransitionPage(child: ChatListScreen()),
          ),
          GoRoute(
            path: AppRoutes.profile,
            pageBuilder: (_, __) => const NoTransitionPage(child: ProfileScreen()),
          ),
        ],
      ),
      GoRoute(
        parentNavigatorKey: rootKey,
        path: '${AppRoutes.listingDetail}/:type/:id',
        builder: (_, st) {
          final typeStr = st.pathParameters['type'] ?? 'job';
          final id = st.pathParameters['id'] ?? '';
          final type = ListingTypeX.fromApi(typeStr);
          return ListingDetailScreen(type: type, idOrSlug: id);
        },
        routes: [
          GoRoute(
            parentNavigatorKey: rootKey,
            path: 'applications',
            builder: (_, st) {
              final typeStr = st.pathParameters['type'] ?? 'job';
              final id = st.pathParameters['id'] ?? '';
              final type = ListingTypeX.fromApi(typeStr);
              return ReceivedApplicationsScreen(
                type: type,
                idOrSlug: id,
                listing: st.extra is Listing ? st.extra as Listing : null,
              );
            },
          ),
        ],
      ),
      GoRoute(
        parentNavigatorKey: rootKey,
        path: AppRoutes.myListings,
        builder: (_, __) => const MyListingsScreen(),
      ),
      GoRoute(
        parentNavigatorKey: rootKey,
        path: AppRoutes.savedListings,
        builder: (_, __) => const SavedListingsScreen(),
      ),
      GoRoute(
        parentNavigatorKey: rootKey,
        path: AppRoutes.editProfile,
        builder: (_, __) => const EditProfileScreen(),
      ),
      GoRoute(
        parentNavigatorKey: rootKey,
        path: AppRoutes.notifications,
        builder: (_, __) => const NotificationsScreen(),
      ),
      GoRoute(
        parentNavigatorKey: rootKey,
        path: '/messages/:room',
        builder: (_, st) {
          final room = Uri.decodeComponent(st.pathParameters['room'] ?? '');
          // Title may come in as either a ChatSummary (from list) or a
          // String (from the listing detail's "Message owner" button).
          String? title;
          final extra = st.extra;
          if (extra is ChatSummary) title = extra.title;
          if (extra is String) title = extra;
          return ChatRoomScreen(roomName: room, title: title);
        },
      ),
      GoRoute(
        parentNavigatorKey: rootKey,
        path: '${AppRoutes.editListing}/:type/:id',
        builder: (_, st) {
          // The MyListingsScreen passes the Listing as `extra`. If the user
          // somehow lands here without it (deep link, app restart) we
          // gracefully fall back to a "data missing" screen.
          final initial = st.extra is Listing ? st.extra as Listing : null;
          if (initial == null) {
            return const Scaffold(
              body: Center(child: Text('Listing data missing — go back and try again.')),
            );
          }
          return PostListingScreen(initial: initial);
        },
      ),
    ],
    errorBuilder: (_, st) => Scaffold(
      body: Center(child: Text('Page not found:\n${st.uri}', textAlign: TextAlign.center)),
    ),
  );
});
