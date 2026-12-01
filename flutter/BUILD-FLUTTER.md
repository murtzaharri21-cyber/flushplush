# Get the Flutter APK – 3 ways

## Easiest: GitHub Actions (free, no computer setup)

1. Make a free GitHub account at github.com.
2. Create a **new private repository** called `fluff-plush`.
3. Upload the whole `flutter` folder into it (GitHub web: "uploading an existing file" → drag the folder in).
4. Go to **Actions** → enable workflows → choose **Build Fluff Plush APK** → **Run workflow**.
5. When it finishes (a few minutes), open the run → **Artifacts** → download `fluff-plush-apk.zip` → unzip → `app-release.apk`.
6. Copy the APK to your phone, tap it, install, play.

## On your own computer

Install Flutter (flutter.dev) and Android Studio, then:

```
cd flutter
flutter pub get
flutter build apk --release
```

APK: `flutter/build/app/outputs/flutter-apk/app-release.apk`

## Codemagic (free CI for Flutter)

Sign up at codemagic.io, connect the repo, choose the Flutter template — it emails you the APK.

## Note on signing

The APK from GitHub Actions/Codemagic is unsigned or debug-signed — fine for installing on your own phone. For Google Play, sign it with your upload key (see the Flutter README).
