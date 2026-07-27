import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';

const scrollToTopThreshold = 600.0;

class ScrollToTopButton extends StatelessWidget {
  const ScrollToTopButton({
    super.key,
    required this.visible,
    required this.onPressed,
  });

  final bool visible;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    if (!visible) return const SizedBox.shrink();
    return Semantics(
      key: const ValueKey('scroll-to-top-button'),
      button: true,
      label: 'العودة إلى الأعلى',
      child: Tooltip(
        message: 'العودة إلى الأعلى',
        child: Material(
          color: AppColors.blue,
          elevation: 4,
          shape: const CircleBorder(),
          child: InkWell(
            customBorder: const CircleBorder(),
            onTap: onPressed,
            child: const SizedBox(
              width: 48,
              height: 48,
              child: Icon(
                Icons.keyboard_arrow_up_rounded,
                color: Colors.white,
                size: 28,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
