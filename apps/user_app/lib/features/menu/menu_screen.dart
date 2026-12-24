import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../app/router/app_routes.dart';
import '../../app/theme/app_colors.dart';
import '../../core/api/api_config.dart';
import '../../core/widgets/app_section_header.dart';
import '../../core/widgets/share_options_sheet.dart';
import '../auth/auth_session.dart';
import '../../core/state/alerts_controller.dart';
import '../alerts/alerts_screen.dart';

class MenuScreen extends StatelessWidget {
  const MenuScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 96),
      children: [
        const AppSectionHeader(
            title: '\u0627\u0644\u0642\u0627\u0626\u0645\u0629'),
        const SizedBox(height: 14),
        const _AccountCard(),
        const SizedBox(height: 12),
        AnimatedBuilder(
          animation: AlertsController.instance,
          builder: (context, _) {
            final unread = AlertsController.instance.unreadCount;
            return _MenuTile(
              icon: Icons.notifications_none_rounded,
              title: 'التنبيهات',
              subtitle: unread > 0
                  ? '$unread تنبيه غير مقروء'
                  : 'عروض جديدة من متاجرك وتذكير قبل انتهاء ما حفظته',
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute<void>(builder: (_) => const AlertsScreen()),
              ),
            );
          },
        ),
        _MenuTile(
          icon: Icons.place_outlined,
          title:
              '\u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0645\u062f\u064a\u0646\u0629/\u0627\u0644\u0645\u0646\u0637\u0642\u0629',
          onTap: () => Navigator.of(context).pushNamed(AppRoutes.location),
        ),
        _MenuTile(
          icon: Icons.storefront_outlined,
          title:
              '\u0644\u0648\u062d\u0629 \u0627\u0644\u062a\u0627\u062c\u0631',
          subtitle:
              '\u0627\u0641\u062a\u062d \u0644\u0648\u062d\u0629 \u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0639\u0631\u0648\u0636 \u0644\u0644\u062a\u0627\u062c\u0631',
          onTap: () => _openMerchantPanel(context),
        ),
        _MenuTile(
          icon: Icons.add_business_outlined,
          title: '\u0627\u0642\u062a\u0631\u062d \u0645\u062a\u062c\u0631',
          onTap: () => Navigator.of(context).pushNamed(AppRoutes.requestStore),
        ),
        _MenuTile(
          icon: Icons.help_outline_rounded,
          title:
              '\u0627\u0644\u0645\u0633\u0627\u0639\u062f\u0629 \u0648\u0627\u0644\u062f\u0639\u0645',
          onTap: () => Navigator.of(context).pushNamed(AppRoutes.helpSupport),
        ),
        _MenuTile(
          icon: Icons.ios_share_outlined,
          title:
              '\u0634\u0627\u0631\u0643 Affario \u0645\u0639 \u0635\u062f\u064a\u0642',
          onTap: () => showShareAffarioSheet(context),
        ),
        // Items without real content stay hidden rather than leading to a
        // "coming soon" message; they appear once their links are set.
        if (ApiConfig.openableLink(ApiConfig.supportUrl)
            case final supportLink?)
          _MenuTile(
            icon: Icons.support_agent_outlined,
            title: 'تواصل معنا',
            onTap: () => _openLink(context, supportLink),
          ),
        if (ApiConfig.openableLink(ApiConfig.policiesUrl)
            case final policiesLink?)
          _MenuTile(
            icon: Icons.policy_outlined,
            title: 'الشروط والسياسات',
            onTap: () => _openLink(context, policiesLink),
          ),
        const _DeleteAccountTile(),
      ],
    );
  }

  Future<void> _openLink(BuildContext context, Uri link) async {
    final messenger = ScaffoldMessenger.of(context);
    final opened = await launchUrl(link, mode: LaunchMode.externalApplication);
    if (!opened) {
      messenger.showSnackBar(
        const SnackBar(content: Text('تعذر فتح الرابط حالياً')),
      );
    }
  }

  Future<void> _openMerchantPanel(BuildContext context) async {
    final uri = Uri.tryParse(ApiConfig.merchantPanelUrl);
    final messenger = ScaffoldMessenger.of(context);
    if (uri == null) {
      messenger.showSnackBar(
        const SnackBar(
          content: Text(
            '\u062a\u0639\u0630\u0631 \u0641\u062a\u062d \u0644\u0648\u062d\u0629 \u0627\u0644\u062a\u0627\u062c\u0631 \u062d\u0627\u0644\u064a\u0627\u064b',
          ),
        ),
      );
      return;
    }

    final opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!opened && context.mounted) {
      messenger.showSnackBar(
        const SnackBar(
          content: Text(
            '\u062a\u0639\u0630\u0631 \u0641\u062a\u062d \u0644\u0648\u062d\u0629 \u0627\u0644\u062a\u0627\u062c\u0631 \u062d\u0627\u0644\u064a\u0627\u064b',
          ),
        ),
      );
    }
  }
}

class _AccountCard extends StatelessWidget {
  const _AccountCard();

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AuthSession.instance,
      builder: (context, _) {
        final session = AuthSession.instance;
        final isAuthenticated = session.isAuthenticated;
        final isLoading = session.isLoading;

        return Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppColors.line),
          ),
          child: Row(
            children: [
              const CircleAvatar(child: Icon(Icons.person_outline)),
              const SizedBox(width: 12),
              Expanded(
                child: isAuthenticated
                    ? Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            '\u062d\u0633\u0627\u0628\u064a',
                            style: TextStyle(fontWeight: FontWeight.w900),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            session.phone ?? 'Affario',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            // Phone numbers read left to right; inside the
                            // Arabic layout the + sign otherwise lands last.
                            textDirection: TextDirection.ltr,
                            textAlign: TextAlign.right,
                          ),
                        ],
                      )
                    : const Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644',
                            style: TextStyle(fontWeight: FontWeight.w900),
                          ),
                          SizedBox(height: 4),
                          Text(
                            '\u0627\u062d\u0641\u0638 \u0639\u0631\u0648\u0636\u0643 \u0627\u0644\u0645\u0641\u0636\u0644\u0629 \u0648\u062a\u0627\u0628\u0639\u0647\u0627 \u0645\u0646 \u0623\u064a \u062c\u0647\u0627\u0632',
                          ),
                        ],
                      ),
              ),
              TextButton(
                onPressed: isLoading
                    ? null
                    : () {
                        if (isAuthenticated) {
                          session.logout();
                        } else {
                          Navigator.of(context).pushNamed(AppRoutes.login);
                        }
                      },
                child: Text(
                  isAuthenticated
                      ? '\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062e\u0631\u0648\u062c'
                      : '\u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644',
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

/// Shown only when signed in. App stores require apps with sign-up to let
/// people delete their account from inside the app.
class _DeleteAccountTile extends StatelessWidget {
  const _DeleteAccountTile();

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AuthSession.instance,
      builder: (context, _) {
        if (!AuthSession.instance.isAuthenticated) {
          return const SizedBox.shrink();
        }
        return Padding(
          padding: const EdgeInsets.only(top: 12),
          child: ListTile(
            leading: const Icon(Icons.delete_outline, color: AppColors.red),
            title: const Text(
              'حذف الحساب',
              style: TextStyle(color: AppColors.red),
            ),
            onTap: () => _confirmAndDelete(context),
          ),
        );
      },
    );
  }

  Future<void> _confirmAndDelete(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('حذف حسابك نهائياً؟'),
        content: const Text(
          'سيتم حذف حسابك ورقم هاتفك ومفضلاتك والمتاجر التي تتابعها. '
          'لا يمكن التراجع عن ذلك، ويمكنك التسجيل من جديد بنفس الرقم لاحقاً.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('إلغاء'),
          ),
          TextButton(
            style: TextButton.styleFrom(foregroundColor: AppColors.red),
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('حذف الحساب'),
          ),
        ],
      ),
    );
    if (confirmed != true || !context.mounted) {
      return;
    }
    final messenger = ScaffoldMessenger.of(context);
    final deleted = await AuthSession.instance.deleteAccount();
    messenger.showSnackBar(
      SnackBar(
        content: Text(
          deleted ? 'تم حذف حسابك.' : 'تعذّر حذف الحساب الآن. حاول مرة أخرى.',
        ),
      ),
    );
  }
}

class _MenuTile extends StatelessWidget {
  const _MenuTile({
    required this.icon,
    required this.title,
    required this.onTap,
    this.subtitle,
  });

  final IconData icon;
  final String title;
  final String? subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(icon, color: AppColors.blue),
      title: Text(
        title,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
      ),
      subtitle: subtitle == null
          ? null
          : Text(
              subtitle!,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
      trailing: const Icon(Icons.chevron_left),
      onTap: onTap,
    );
  }
}
