import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:settleau_mobile/routing/app_router.dart';
import 'package:settleau_mobile/utils/theme.dart';

/// Persistent bottom-nav shell that wraps the five top-level destinations.
/// Switching tabs preserves no scroll state by design — feed should always
/// land at the top (matches mobile-app conventions).
class HomeShell extends StatelessWidget {
  const HomeShell({super.key, required this.child});

  final Widget child;

  static const _tabs = <_TabSpec>[
    _TabSpec(icon: Icons.home_rounded, label: 'Home', path: AppRoutes.home),
    _TabSpec(icon: Icons.search_rounded, label: 'Search', path: AppRoutes.search),
    _TabSpec(icon: Icons.add_circle_outline_rounded, label: 'Post', path: AppRoutes.post),
    _TabSpec(icon: Icons.chat_bubble_outline_rounded, label: 'Messages', path: AppRoutes.messages),
    _TabSpec(icon: Icons.person_outline_rounded, label: 'Profile', path: AppRoutes.profile),
  ];

  int _indexFromLocation(String location) {
    for (var i = 0; i < _tabs.length; i++) {
      if (location == _tabs[i].path || location.startsWith('${_tabs[i].path}/')) {
        return i;
      }
    }
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).matchedLocation;
    final index = _indexFromLocation(location);
    final hideFooter = location == AppRoutes.messages;

    return Scaffold(
      body: child,
      bottomNavigationBar: hideFooter ? null : NavigationBar(
        selectedIndex: index,
        height: 68,
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        indicatorColor: AppTheme.primaryColor.withOpacity(0.12),
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        onDestinationSelected: (i) {
          if (i == index) return;
          context.go(_tabs[i].path);
        },
        destinations: [
          for (final tab in _tabs)
            NavigationDestination(
              icon: Icon(tab.icon, color: Colors.grey),
              selectedIcon: Icon(tab.icon, color: AppTheme.primaryColor),
              label: tab.label,
            ),
        ],
      ),
    );
  }
}

class _TabSpec {
  const _TabSpec({required this.icon, required this.label, required this.path});
  final IconData icon;
  final String label;
  final String path;
}
