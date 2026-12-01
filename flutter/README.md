# Fluff Plush – Flutter version

The exact same game as the web build: same jar, same 216 plushies in 12 families, same 5000-level curve, same sounds (synthesized, no audio files), same gifts, stickers, power-ups, fever and settings.

## What's inside

```
lib/
  main.dart            app shell, HUD, menus, modals, gift opening, ad screen
  game/
    config.dart        levels, 12 families, every plushie's look & voice
    engine.dart        physics, rules, particles, the jar, power-ups, fever
    sprites.dart       furry body painter (baked once per plushie = fast)
    faces.dart         faces, accessories, plush body parts
    audio.dart         the whole sound kit, synthesized to WAV in memory
    storage.dart       shared_preferences (device-only, no personal data)
    i18n.dart          language helpers
    i18n_data.dart     all 25 languages (generated from the web game)
android/app/src/main/AndroidManifest.xml
```

## Build it

You need the Flutter SDK (3.22 or newer) and Android Studio's SDK (Platform 36, build-tools 36).

```bash
cd flutter
flutter pub get
flutter build apk --release          # app on your phone
flutter build appbundle --release    # upload to Google Play
```

Outputs:
- `build/app/outputs/flutter-apk/app-release.apk`
- `build/app/outputs/bundle/release/app-release.aab`

### Set your package name + signing

1. `android/app/build.gradle`: set `applicationId "com.fluffplush.game"` (or yours).
2. Create a signing key once:
   `keytool -genkeypair -keystore upload-key.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`
3. Add `android/key.properties`:
   ```
   storeFile=../upload-key.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```
   Flutter's template reads that file automatically.

### Notes

- No internet permission is needed to play; it's only in the manifest for the notification plugin.
- The optional daily reminder uses `flutter_local_notifications` with inexact alarms, so no special Play declaration is needed.
- Dark mode is off by default (players turn it on in Settings). The system bars are pastel, not black.
