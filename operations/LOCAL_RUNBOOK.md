# Affario Local Runbook

The paths in this historical runbook predate the official checkout. Use
`C:\Affario` and `operations/PRODUCTION_HANDOVER.md` for current commands;
do not run commands in the historical OneDrive copy.

This runbook documents the current local development/testing flow. It uses local PC ports and is not production deployment guidance.

## Prerequisites

- PostgreSQL local database is available and seeded.
- Backend environment is configured for local development.
- Phone and PC must be on the same Wi-Fi for APK testing against PC services.
- Do not use `localhost` inside an APK installed on a phone; use the PC IP address.

## Find PC IP

```powershell
ipconfig
```

Use the IPv4 address for `<PC_IP>`.

## Backend

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\backend"
npm.cmd run start:dev
```

## Merchant Panel for PC

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\merchant_panel"
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"
npm.cmd run dev -- -p 3001
```

## Merchant Panel for Phone-Access Testing

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\merchant_panel"
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://<PC_IP>:3000"
npm.cmd run dev -- -p 3001
```

Phone URL:

```text
http://<PC_IP>:3001
```

The phone and the PC must be on the same Wi-Fi. If the page does not load at all on the phone, allow ports `3000` and `3001` through Windows Firewall for private networks.

Phone login was blank before because Next.js dev mode refused its own scripts to any address but `localhost`. Both panels now allow private Wi-Fi addresses (`10.*`, `172.16–31.*`, `192.168.*`) in `allowedDevOrigins`; this affects `npm run dev` only. The fix was verified with a phone-sized browser over a private address; confirm once on a real phone.

## Admin Panel

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\admin_panel"
$env:NEXT_PUBLIC_AFFARIO_API_BASE_URL="http://localhost:3000"
npm.cmd run dev -- -p 3002
```

## User App Chrome

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter run -d chrome --dart-define=AFFARIO_API_BASE_URL=http://localhost:3000
```

## Debug APK Build With PC IP

```powershell
cd "C:\Users\nfarh\OneDrive\Desktop\Desktop\New app ideas\Affario\apps\user_app"
flutter clean
flutter pub get
flutter build apk --debug --dart-define=AFFARIO_API_BASE_URL=http://<PC_IP>:3000 --dart-define=AFFARIO_MERCHANT_PANEL_URL=http://<PC_IP>:3001
```

APK path:

```text
apps\user_app\build\app\outputs\flutter-apk\app-debug.apk
```

## Phone Browser Checks

```text
http://<PC_IP>:3000/public/home
http://<PC_IP>:3000/public/offers
http://<PC_IP>:3001
```

## Windows Firewall Ports

Allow inbound local network access if needed:

- `3000` backend
- `3001` Merchant Panel
- `3002` Admin Panel if phone access is needed

## Common Mistakes

- Do not use `localhost` in APK dart defines.
- Do not forget to start backend before panels/apps.
- Confirm phone Merchant Panel login once on a real phone before marking it done in the smoke checklist.
