import 'package:flutter/material.dart';

import '../../features/deals/deals_list_screen.dart';
import '../../features/auth/auth_session.dart';
import '../../features/favorites/favorites_screen.dart';
import '../../features/favorites/favorites_controller.dart';
import '../../features/home/home_screen.dart';
import '../../features/menu/menu_screen.dart';
import '../../features/stores/stores_list_screen.dart';
import '../../core/location/user_location_service.dart';

class AppShell extends StatefulWidget {
  const AppShell({super.key});

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  int _currentIndex = 2;
  final ValueNotifier<int> _activeTabIndex = ValueNotifier(2);
  final _offersKey = GlobalKey<DealsListScreenState>();
  final _storesKey = GlobalKey<StoresListScreenState>();
  final _userLocationService = UserLocationService();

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
        onOpenStoresTab: _openStoresTab,
        userLocationService: _userLocationService,
        activeTabIndex: _activeTabIndex,
        tabIndex: 2,
      ),
      StoresListScreen(
        key: _storesKey,
        userLocationService: _userLocationService,
        activeTabIndex: _activeTabIndex,
        tabIndex: 3,
      ),
      DealsListScreen(
        key: _offersKey,
        userLocationService: _userLocationService,
        activeTabIndex: _activeTabIndex,
        tabIndex: 4,
      ),
    ];
    AuthSession.instance.restore().then((_) {
      FavoritesController.instance.ensureLoaded();
    });
  }

  void _openOffersTab({
    String? categoryId,
    String? categoryLabel,
    String? sort,
    bool? nearby,
    bool? createdToday,
    bool? endingToday,
    bool? categoryWasSpecified,
  }) {
    _showOffersTab();
    _offersKey.currentState?.applyHomeFilter(
      categoryId: categoryId,
      categoryLabel: categoryLabel,
      sort: sort,
      nearby: nearby,
      createdToday: createdToday,
      endingToday: endingToday,
      preserveCategory: categoryWasSpecified != true &&
          (sort != null || createdToday != null || endingToday != null) &&
          categoryId == null &&
          categoryLabel == null,
    );
  }

  void _showOffersTab() {
    _selectTab(4);
  }

  void _showFavoritesTab() {
    _selectTab(1);
  }

  void _showStoresTab() {
    _selectTab(3);
  }

  void _selectTab(int index) {
    if (_currentIndex == index) return;
    setState(() => _currentIndex = index);
    _activeTabIndex.value = index;
  }

  @override
  void dispose() {
    _activeTabIndex.dispose();
    super.dispose();
  }

  void _openStoresTab({
    String? categoryId,
    String? categoryLabel,
    bool? nearby,
  }) {
    _showStoresTab();
    _storesKey.currentState?.applyHomeNearbyContext(
      nearby: nearby == true,
      categoryId: nearby == true ? categoryId : null,
      categoryLabel: nearby == true ? categoryLabel : null,
    );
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
        onTap: _selectTab,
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
