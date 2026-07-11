import 'package:flutter/material.dart';

import '../../features/deals/deals_list_screen.dart';
import '../../features/auth/auth_session.dart';
import '../../features/favorites/favorites_screen.dart';
import '../../features/favorites/favorites_controller.dart';
import '../../features/home/home_screen.dart';
import '../../features/menu/menu_screen.dart';
import '../../features/stores/stores_list_screen.dart';

class AppShell extends StatefulWidget {
  const AppShell({super.key});

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  int _currentIndex = 2;

  final _screens = const [
    MenuScreen(),
    FavoritesScreen(),
    HomeScreen(),
    StoresListScreen(),
    DealsListScreen(),
  ];

  @override
  void initState() {
    super.initState();
    AuthSession.instance.restore().then((_) {
      FavoritesController.instance.ensureLoaded();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(child: _screens[_currentIndex]),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _currentIndex,
        onTap: (index) => setState(() => _currentIndex = index),
        items: const [
          BottomNavigationBarItem(
            icon: Icon(Icons.menu),
            label: 'القائمة',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.favorite_border),
            label: 'المفضلة',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.home_filled),
            label: 'الرئيسية',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.storefront_outlined),
            label: 'المتاجر',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.local_offer_outlined),
            label: 'العروض',
          ),
        ],
      ),
    );
  }
}
