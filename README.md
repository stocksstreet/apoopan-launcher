# Apoopan Launcher · അപ്പൂപ്പൻ ലോഞ്ചർ

A simple Android home screen for older people, in Malayalam. Large buttons, only
what is needed, and today's Malayalam calendar on the front.

മുതിർന്നവർക്കായി ലളിതമായ മലയാളം ആൻഡ്രോയിഡ് ഹോം സ്ക്രീൻ.

<p>
  <img src="docs/home.png" width="24%" alt="Home screen with clock, Malayalam date, star and large buttons">
  <img src="docs/calendar.png" width="24%" alt="Month calendar with Kollavarsham day under each date">
  <img src="docs/sos.png" width="24%" alt="SOS screen with 108, 112 and family numbers">
  <img src="docs/dark.png" width="24%" alt="Home screen in night colors with the largest text">
</p>

## What it does

- **Phone, numbers and SMS** with large keys. Messages can be read aloud.
- **Social apps of your choice** on the front screen: WhatsApp, Facebook, YouTube
  and others. Any installed app can be pinned.
- **SOS**: 108, 112 and family numbers, always at the bottom of the screen.
- **Malayalam calendar**: Kollavarsham, star (with ending time), tithi, Saka and
  Hijri dates, sunrise and sunset. Works without internet.
- **Malayalam voice commands**, such as “മകനെ വിളിക്കൂ” or “ഇന്നത്തെ നക്ഷത്രം”.
- Optional: favourite people, a medicine reminder note, torch. Three text sizes,
  day and night colors.

Needs Android 8 or newer.

## Install

1. Download `apoopan-launcher.apk` from **Releases** and open it on the phone.
2. Press the blue **ഇത് ഹോം സ്ക്രീൻ ആക്കുക** button and choose Apoopan Launcher.
3. In **നമ്പറുകൾ**, copy the phone's contacts. Open the important people and mark
   them as favourite or SOS.

Good to know:

- Calls to 108 and 112 open the phone's dialer with the number filled in; press
  the green button to call. Android does not let ordinary apps place emergency
  calls by themselves. **Please do not test by calling 108 or 112.**
- Reading aloud needs a Malayalam voice: Settings → മലയാളം ശബ്ദം ചേർക്കുക.
- Voice commands use the phone's speech service (usually Google's), which may
  need internet.
- If Android refuses the SMS permission for an app installed from a file, open
  the app's page in Android settings, menu ⋮, *Allow restricted settings*.

## Privacy

No account, no ads, no tracking, and no server. Numbers and settings stay on the
phone, and messages are read when needed but never saved by this app.

| Permission | Used for | Asked |
| --- | --- | --- |
| Contacts | Copying numbers from the phone, showing names on SMS | When you press copy |
| SMS (read) | Showing and reading messages aloud | When you press show |
| Phone | Calling at once, without the dialer | Only if *ഉടൻ വിളിക്കുക* is on |

## Calendar accuracy

Sun and Moon positions are calculated on the phone (`src/calendar`). Month starts
follow the Kerala rule, and the star of the day is the one at sunrise. Tests check
published Kerala dates.

The Hijri date is an **estimate** of when the crescent can be seen from Kerala.
The announced date can differ by a day; correct it in Settings. Do not use the
calendar alone for religious or astrological decisions.

## Build

GitHub builds the APK on every push: **Actions → Build APK → Artifacts**.

On your computer you need Node 24. For the APK, also a recent Android Studio.
Run `npm install` and `npm run sync` first, then open the **`android`** folder in
Android Studio, not the top folder. Run `npm run sync` again after changing
anything in `src`.

```sh
npm install
npm run dev       # try it in a browser, with sample data
npm test
npm run android   # open in Android Studio
```

### Publishing a release

Android accepts an update only if it is signed with the same key as the installed
version. Make a key **once**, and keep the file and password somewhere safe:

```sh
keytool -genkeypair -v -keystore release.jks -alias apoopan -keyalg RSA -keysize 4096 -validity 10000
```

Add three secrets under **Settings → Secrets and variables → Actions**:

- `KEYSTORE_BASE64`: the file as text. Windows PowerShell:
  `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\release.jks")) | Set-Clipboard`.
  Linux: `base64 -w0 release.jks`
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS`: `apoopan`

Then raise `versionCode` and `versionName` in `android/app/build.gradle`, and
create a tag such as `v2.0.0`. The APK appears under Releases.

Without the secrets the build still works, but each APK has a temporary key and
must be uninstalled before installing the next one.

## Code

| Path | What is there |
| --- | --- |
| `src/calendar` | Astronomy and calendars |
| `src/screens`, `src/components` | Screens (React, Tailwind) |
| `src/lib/voice.ts` | Malayalam command matching |
| `src/lib/native.ts` | The list of things asked of Android |
| `android/.../ApoopanNativePlugin.java` | How Android does them |

## License

[MIT](LICENSE). The bundled Noto Sans Malayalam font is under the SIL Open Font
License (`public/licenses`). Icons are from Lucide (ISC).
