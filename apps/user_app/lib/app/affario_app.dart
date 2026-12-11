import 'package:flutter/material.dart';
import '../core/widgets/offer_impression.dart';

import '../features/auth/login_screen.dart';
import '../features/auth/otp_screen.dart';
import '../features/location/location_screen.dart';
import '../features/menu/help_support_screen.dart';
import '../features/menu/request_store_screen.dart';
import '../features/search/search_screen.dart';
import 'router/app_routes.dart';
import 'router/app_shell.dart';
import 'theme/app_colors.dart';
import 'theme/app_theme.dart';

class AffarioApp extends StatelessWidget {
  const AffarioApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Affario',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      locale: const Locale('ar'),
      builder: (context, child) {
        return Directionality(
          textDirection: TextDirection.rtl,
          child: ColoredBox(
            color: AppColors.surface,
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 430),
                child: OfferImpressionScope(
                  session: OfferImpressionSession.instance,
                  child: child ?? const SizedBox.shrink(),
                ),
              ),
            ),
          ),
        );
      },
      routes: {
        AppRoutes.shell: (context) => const AppShell(),
        AppRoutes.search: (context) => SearchScreen(
              initialQuery:
                  ModalRoute.of(context)?.settings.arguments as String?,
            ),
        AppRoutes.location: (context) => const LocationScreen(),
        AppRoutes.login: (context) => const LoginScreen(),
        AppRoutes.otp: (context) => const OtpScreen(),
        AppRoutes.requestStore: (context) => const RequestStoreScreen(),
        AppRoutes.helpSupport: (context) => const HelpSupportScreen(),
      },
    );
  }
}
