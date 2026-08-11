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
  final _offersKey = GlobalKey<DealsListScreenState>();

  late final List<Widget> _screens;

  @override
  void initState() {
    super.initState();
    _screens = [
      const MenuScreen(),
      FavoritesScreen(onOpenOffersTab: _showOffersTab),
      HomeScreen(
        onOpenOffers: _openOffersTab,
        onOpenOffersTab: _showOffersTab,
        onOpenFavoritesTab: _showFavoritesTab,
        onOpenStoresTab: _showStoresTab,
      ),
      const StoresListScreen(),
      DealsListScreen(key: _offersKey),
    ];
    AuthSession.instance.restore().then((_) {
      FavoritesController.instance.ensureLoaded();
    });
  }

  void _openOffersTab({
    String? categoryId,
    String? categoryLabel,
    String? sort,
    bool? createdToday,
    bool? endingToday,
    bool? categoryWasSpecified,
  }) {
    _showOffersTab();
    _offersKey.currentState?.applyHomeFilter(
      categoryId: categoryId,
      categoryLabel: categoryLabel,
      sort: sort,
      createdToday: createdToday,
      endingToday: endingToday,
      preserveCategory: categoryWasSpecified != true &&
          (sort != null || createdToday != null || endingToday != null) &&
          categoryId == null &&
          categoryLabel == null,
    );
  }

  void _showOffersTab() {
    setState(() => _currentIndex = 4);
  }

  void _showFavoritesTab() {
    setState(() => _currentIndex = 1);
  }

  void _showStoresTab() {
    setState(() => _currentIndex = 3);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: IndexedStack(
          index: _currentIndex,
          children: _screens,
        ),
      ),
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
