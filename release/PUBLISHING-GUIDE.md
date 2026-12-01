# 🧸 Fluff Plush – Google Play publishing kit

Everything you need to publish **Fluff Plush 1.0.2** on Google Play.

## 📦 Where the files are

Open **`release/downloads/index.html`** in any browser (double-click it) and press **Save** next to each file:

| File | What it is |
|---|---|
| `FluffPlush-1.0.2.aab` | **Upload this to Google Play** (Android App Bundle, signed, targetSdk 36 / Android 16, minSdk 24 / Android 7.0) |
| `FluffPlush-1.0.2.apk` | Signed APK for installing directly on your own phone to test (not for Play upload) |
| `fluffplush-upload-key.jks` | Your **upload key** – needed for every future update. Back it up! |
| `FluffPlush-store-graphics.zip` | `icon-512.png`, `feature-graphic-1024x500.jpg`, 6 phone screenshots (1080×1920), 2 tablet screenshots (1600×2560) |

Other files in `release/`:

| File | What it is |
|---|---|
| `KEYSTORE-INFO-KEEP-SECRET.txt` | Passwords + fingerprint for the upload key. Keep private. |
| `privacy-policy.html` | Privacy policy – host it on a public website (required for kids apps) |
| `keystore/fluffplush-upload-key.jks.base64.txt` | Text backup of the key (used to rebuild with the same key) |
| `downloads/` | The download page and its data (the binaries stored as text, verified by SHA-256) |

> Why a download page? This workspace only keeps text files between sessions, so the binary files (.aab, .apk, .jks, images) are stored as text inside `release/downloads/` and turned back into the exact original files when you press Save.

App ID (package name): **`com.fluffplush.game`** – this can never change after the first upload.

---

## 1. Before you upload (5 minutes)

1. **Support email** – the app and privacy policy use `support@fluffplush.app`. If you don't own that address, tell me your email and I'll rebuild, or change `SUPPORT_EMAIL` in `src/components/System.tsx` and the email in `privacy-policy.html`, then rebuild (section 7).
2. **Host the privacy policy** – upload `privacy-policy.html` anywhere public and free, e.g. GitHub Pages, Google Sites or Netlify Drop. Copy the URL.
3. **Test the APK** on an Android phone: copy `FluffPlush-1.0.2.apk` to the phone, open it, and allow "install unknown apps". Play a game, open a gift, try Settings and the back button.

## 2. Create the app in Play Console

1. Go to <https://play.google.com/console> (one-time US$25 developer fee).
2. **Create app** → Name: `Fluff Plush` · Default language: English (US) · **Game** · **Free** · accept the declarations.

## 3. Store listing (Grow users → Store presence → Main store listing)

**App name (≤30):**
```
Fluff Plush: Cute Merge Jar
```

**Short description (≤80):**
```
Drop, match & merge fluffy plush animals in a cozy jar! 500 levels, ages 3+.
```

**Full description (≤4000):**
```
Meet Fluff Plush – the softest, cutest merge puzzle in a jar! 🧸

Drop fluffy plush animals into the glass jar. When two plushies with the same number touch, they squish together into a bigger, fluffier friend! 1 + 1 = 2, 2 + 2 = 4… how big can your plushies grow?

🐣 EASY TO PLAY
• Slide to aim, let go to drop
• Match two of the same to merge
• Quick merges in a row make combos
• Don't let the jar overflow!

🦁 180 PLUSHIES IN 10 FAMILIES
Collect bunnies, kitties, pandas, foxes, penguins, lions, unicorns, dragons, axolotls… plus Forest Friends, Ocean Pals, Sweet Treats, Safari, Garden Bugs, Arctic Pals, Dino Land and the Magic Realm!

✨ SO MUCH TO DO
• 500 levels to climb
• Gift boxes to open – from cute ★ to legendary ★★★★
• Daily gift calendar
• Power-ups: Pop, Rainbow and Shake
• Fluff Fever for double points
• Golden plushies worth ×5
• 22 stickers to collect

💗 MADE FOR KIDS & FAMILIES
• Ages 3+, gentle and calm
• Bouncy, squishy plushies with cute voices and sounds
• Haptic feedback, dark mode, reduce motion option
• 25 languages
• Plays fully offline
• No accounts, no chat, no personal data collected
• Grown-up check for settings, reminders and feedback

Cozy, colorful and perfect for little hands. Come squish some fluff! 🌈
```

Unzip `FluffPlush-store-graphics.zip` and upload: app icon, feature graphic, phone screenshots (and the tablet ones under "10-inch tablet").
Category: **Puzzle** (or Casual) · Tags: Casual, Puzzle, Kids · Contact email: your email · Privacy policy: your hosted URL.

## 4. App content (Policy → App content) – answers to use

| Section | Answer |
|---|---|
| **Privacy policy** | Your hosted URL of `privacy-policy.html` |
| **Ads** | **No, my app does not contain ads** (this build has no ad SDK – see section 6) |
| **App access** | All functionality is available without special access |
| **Content rating** (IARC questionnaire) | Category: **Game – Casual/Puzzle**. Answer **No** to violence, fear, sexuality, language, drugs, gambling, user interaction/chat, sharing location, digital purchases. Expected result: **Everyone / PEGI 3 / USK 0** |
| **Target audience and content** | Ages **5 and under** and **6–8** (you may also add 9–12). Choose "Yes, the store listing is designed to appeal to children". Then you agree to the **Families Policy** |
| **Data safety** | Collect data? **No**. Share data? **No**. (Nothing is collected; progress stays on the device.) Data deletion: users can delete all data in-app (Settings → Delete all my data) |
| **Government apps / Financial / Health / News** | No / Not applicable |
| **Advertising ID** | **No**, the app does not use an advertising ID |

## 5. Release

1. **Test and release → Production** (or start with **Internal testing**, which is recommended).
2. **Create new release** → Google Play App Signing: **use Google-generated key** (default).
3. Upload **`FluffPlush-1.0.2.aab`**.
4. Release name `1.0.2` · Release notes:
   ```
   5000 levels, 12 families, smoother performance! 🧸 Drop, match and merge 180 fluffy plush friends.
   ```
5. Review → **Start rollout**. New personal developer accounts must first run a **closed test with 12 testers for 14 days** before Production is unlocked – Play Console guides you through it.

## 6. Ads ("Watch & continue") – read this

The game's "Watch ad & continue" button currently plays a short, safe, built-in reward animation (no real ad network, no data collected). That's why section 4 says **"No ads"**.

To earn money from real ads later:
- Use only a **Families Self-Certified Ads SDK**, e.g. Google AdMob, configured as **child-directed** and **non-personalized** (the code already requests `npa: true`).
- Add the Capacitor AdMob plugin to the Android project. Then put your AdMob App ID in `AndroidManifest.xml` and your rewarded ad unit ID in `src/game/native.ts` (`REWARDED_AD_UNIT_ID`). The game uses real ads automatically when the plugin is present.
- Change the Play Console **Ads** answer to **Yes**, update the privacy policy, and declare AdMob in **Data safety**.

## 7. Making an update later

1. Change the game (in this project), then run `npm run build`.
2. Run `npx cap sync android` (needs Node 22+).
3. Increase the version in `android/app/build.gradle`: `versionCode 2`, `versionName "1.0.1"`.
4. Build the signed bundle with Android Studio (**Build → Generate Signed App Bundle**, using `fluffplush-upload-key.jks`), or from the command line in the `android/` folder: `./gradlew bundleRelease`. `android/keystore.properties` points to `release/keystore/fluffplush-upload-key.jks`, so decode the base64 key there first (see KEYSTORE-INFO).
5. Upload the new `.aab` from `android/app/build/outputs/bundle/release/`.

Requirements for building: JDK 21, Android SDK Platform 36, Node.js 22+.
