import 'package:flutter/material.dart';

import '../../app/theme/app_colors.dart';
import '../../core/api/api_config.dart';
import '../../core/utils/external_action_helper.dart';

/// Explicit consent before sign-in, as Libyan Law No. 6 of 2022 requires
/// before collecting personal data. The link opens the published terms and
/// privacy policy when AFFARIO_POLICIES_URL is set.
class ConsentNotice extends StatelessWidget {
  const ConsentNotice({super.key, this.policiesUrl = ApiConfig.policiesUrl});

  final String policiesUrl;

  static const text =
      'بالضغط على «إرسال رمز التحقق» أنت توافق على شروط الاستخدام وسياسة الخصوصية.';

  @override
  Widget build(BuildContext context) {
    final link = ApiConfig.openableLink(policiesUrl);
    final style = Theme.of(context).textTheme.bodySmall?.copyWith(
          color: AppColors.muted,
          height: 1.5,
        );
    return Column(
      key: const ValueKey('sign-in-consent'),
      children: [
        Text(text, textAlign: TextAlign.center, style: style),
        if (link != null)
          TextButton(
            onPressed: () => ExternalActionHelper.openExternalUrl(
              context,
              url: link.toString(),
            ),
            child: const Text('قراءة الشروط وسياسة الخصوصية'),
          ),
      ],
    );
  }
}
