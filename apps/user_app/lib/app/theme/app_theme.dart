import 'package:flutter/material.dart';

import 'app_colors.dart';

class AppTheme {
  const AppTheme._();

  static ThemeData light() {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: AppColors.blue,
      brightness: Brightness.light,
      primary: AppColors.blue,
      secondary: AppColors.gold,
      error: AppColors.red,
      surface: Colors.white,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: Colors.white,
      fontFamily: 'Tajawal',
      textTheme: const TextTheme(
        headlineLarge:
            TextStyle(fontSize: 28, fontWeight: FontWeight.w900, height: 1.15),
        headlineMedium:
            TextStyle(fontSize: 24, fontWeight: FontWeight.w900, height: 1.15),
        headlineSmall:
            TextStyle(fontSize: 22, fontWeight: FontWeight.w900, height: 1.2),
        titleLarge:
            TextStyle(fontSize: 20, fontWeight: FontWeight.w900, height: 1.2),
        titleMedium:
            TextStyle(fontSize: 17, fontWeight: FontWeight.w800, height: 1.25),
        titleSmall:
            TextStyle(fontSize: 15, fontWeight: FontWeight.w800, height: 1.25),
        bodyLarge: TextStyle(fontSize: 16, height: 1.45),
        bodyMedium: TextStyle(fontSize: 14, height: 1.4),
        bodySmall: TextStyle(fontSize: 12.5, height: 1.35),
        labelLarge: TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
        labelMedium: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800),
        labelSmall: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700),
      ).apply(fontFamily: 'Tajawal'),
      appBarTheme: const AppBarTheme(
        centerTitle: true,
        elevation: 0,
        backgroundColor: Colors.white,
        foregroundColor: AppColors.ink,
      ),
      bottomNavigationBarTheme: const BottomNavigationBarThemeData(
        type: BottomNavigationBarType.fixed,
        selectedItemColor: AppColors.blue,
        unselectedItemColor: AppColors.muted,
        backgroundColor: Colors.white,
        elevation: 12,
        selectedLabelStyle:
            TextStyle(fontSize: 12, fontWeight: FontWeight.w800),
        unselectedLabelStyle:
            TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700),
      ),
      cardTheme: CardThemeData(
        color: Colors.white,
        elevation: 2,
        shadowColor: AppColors.blue.withAlpha(18),
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: AppColors.line),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: AppColors.blue,
          foregroundColor: Colors.white,
          minimumSize: const Size(48, 48),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.blue,
          side: const BorderSide(color: AppColors.blue),
          minimumSize: const Size(48, 48),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
      ),
    );
  }
}
