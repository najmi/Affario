import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../core/widgets/app_section_header.dart';

class HelpSupportScreen extends StatelessWidget {
  const HelpSupportScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text(
          '\u0627\u0644\u0645\u0633\u0627\u0639\u062f\u0629 \u0648\u0627\u0644\u062f\u0639\u0645',
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(18, 12, 18, 96),
        children: const [
          AppSectionHeader(
              title:
                  '\u062f\u0644\u064a\u0644 \u0627\u0633\u062a\u062e\u062f\u0627\u0645 Affario'),
          SizedBox(height: 12),
          _HelpCard(
            title:
                '\u0643\u064a\u0641 \u0623\u0628\u062d\u062b \u0639\u0646 \u0639\u0631\u0636\u061f',
            body:
                '\u0627\u0633\u062a\u062e\u062f\u0645 \u0634\u0631\u064a\u0637 \u0627\u0644\u0628\u062d\u062b \u0623\u0648 \u0627\u062e\u062a\u0631 \u0641\u0626\u0629 \u0645\u0646 \u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629 \u0644\u0639\u0631\u0636 \u0627\u0644\u0639\u0631\u0648\u0636 \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629.',
          ),
          _HelpCard(
            title:
                '\u0643\u064a\u0641 \u0623\u062e\u062a\u0627\u0631 \u0627\u0644\u0641\u0626\u0629\u061f',
            body:
                '\u0645\u0631\u0651\u0631 \u0627\u0644\u0641\u0626\u0627\u062a \u0623\u0641\u0642\u064a\u0627\u064b \u0623\u0648 \u0627\u0641\u062a\u062d \u0641\u0644\u062a\u0631 \u0627\u0644\u0641\u0626\u0627\u062a \u0644\u0639\u0631\u0636 \u0643\u0644 \u0627\u0644\u062e\u064a\u0627\u0631\u0627\u062a.',
          ),
          _HelpCard(
            title:
                '\u0643\u064a\u0641 \u0623\u062d\u0641\u0638 \u0639\u0631\u0636\u0627\u064b\u061f',
            body:
                '\u0627\u0636\u063a\u0637 \u0639\u0644\u0649 \u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0642\u0644\u0628 \u0644\u062d\u0641\u0638 \u0627\u0644\u0639\u0631\u0636 \u0641\u064a \u0627\u0644\u0645\u0641\u0636\u0644\u0629.',
          ),
          _HelpCard(
            title:
                '\u0643\u064a\u0641 \u0623\u0634\u0627\u0631\u0643 \u0639\u0631\u0636\u0627\u064b\u061f',
            body:
                '\u0627\u0641\u062a\u062d \u0627\u0644\u0639\u0631\u0636 \u0648\u0627\u0636\u063a\u0637 \u0645\u0634\u0627\u0631\u0643\u0629 \u0644\u0639\u0631\u0636 \u062e\u064a\u0627\u0631\u0627\u062a \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629 \u0627\u0644\u0645\u062a\u0627\u062d\u0629.',
          ),
          _HelpCard(
            title:
                '\u0643\u064a\u0641 \u0623\u063a\u064a\u0651\u0631 \u0627\u0644\u0645\u062f\u064a\u0646\u0629 \u0623\u0648 \u0627\u0644\u0645\u0646\u0637\u0642\u0629\u061f',
            body:
                '\u0645\u0646 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u062e\u062a\u0631 \u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0645\u062f\u064a\u0646\u0629 \u0623\u0648 \u0627\u0644\u0645\u0646\u0637\u0642\u0629 \u0648\u062d\u062f\u062f \u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0623\u0646\u0633\u0628.',
          ),
          _HelpCard(
            title:
                '\u0643\u064a\u0641 \u0623\u0642\u062a\u0631\u062d \u0645\u062a\u062c\u0631\u0627\u064b\u061f',
            body:
                '\u0645\u0646 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u062e\u062a\u0631 \u0627\u0642\u062a\u0631\u062d \u0645\u062a\u062c\u0631 \u0648\u0634\u0627\u0631\u0643\u0646\u0627 \u0627\u0633\u0645 \u0627\u0644\u0645\u062a\u062c\u0631.',
          ),
          _HelpCard(
            title: '\u062a\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627',
            body:
                '\u0633\u064a\u062a\u0645 \u0625\u0636\u0627\u0641\u0629 \u0642\u0646\u0648\u0627\u062a \u0627\u0644\u062f\u0639\u0645 \u0627\u0644\u0631\u0633\u0645\u064a\u0629 \u0642\u0631\u064a\u0628\u0627\u064b.',
          ),
          SizedBox(height: 8),
          Text(
            '\u0633\u064a\u062a\u0645 \u062a\u062d\u062f\u064a\u062b \u0647\u0630\u0627 \u0627\u0644\u062f\u0644\u064a\u0644 \u0645\u0639 \u062a\u0637\u0648\u0631 \u0627\u0644\u062a\u0637\u0628\u064a\u0642.',
            style: TextStyle(
              color: AppColors.muted,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

class _HelpCard extends StatelessWidget {
  const _HelpCard({
    required this.title,
    required this.body,
  });

  final String title;
  final String body;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: Theme.of(context).textTheme.titleSmall?.copyWith(
                  color: AppColors.blueDark,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 6),
          Text(
            body,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppColors.ink,
                  height: 1.35,
                  fontWeight: FontWeight.w600,
                ),
          ),
        ],
      ),
    );
  }
}
