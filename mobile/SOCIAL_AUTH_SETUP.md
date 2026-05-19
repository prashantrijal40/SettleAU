# Social auth setup (Google + Facebook)

The mobile app's Google + Facebook sign-in buttons are fully wired in code,
but you need to drop **four secret values** into the iOS/Android native config
before the buttons will actually open the provider's consent screen. Each
provider needs **its own mobile OAuth client** — the web client IDs in
`frontend/.env.local` won't work for native iOS/Android.

This is one-time setup per provider per platform.

---

## 1. Google Sign-In

### 1a. Google Cloud Console — iOS client

1. Open <https://console.cloud.google.com/apis/credentials> for the SettleAU
   project.
2. **Create Credentials → OAuth client ID → Application type: iOS**.
3. Set **Bundle ID** to `com.settleau.settleauMobile`.
4. Copy the **iOS client ID** (looks like
   `<digits>-<hash>.apps.googleusercontent.com`).

   628576666193-paseitlsqttsfmh1pv5jgiqhtgcve9tj.apps.googleusercontent.com
5. Paste it into `mobile/ios/Runner/Info.plist` →
   `GIDClientID` (replace `REPLACE_WITH_IOS_CLIENT_ID...`).
6. Compute the **reversed client ID** — take the iOS client ID and reverse
   the dot-segments. For example
   `123-abc.apps.googleusercontent.com` →
   `com.googleusercontent.apps.123-abc`.
7. Paste that into the same `Info.plist` → first `CFBundleURLSchemes` entry
   (replace `com.googleusercontent.apps.REPLACE_WITH_REVERSED_IOS_CLIENT_ID`).

### 1b. Google Cloud Console — Android client

1. **Create Credentials → OAuth client ID → Application type: Android**.
2. Set **Package name** to `com.settleau.settleau_mobile` (Flutter's default
   for this project; verify in
   `mobile/android/app/build.gradle` under `applicationId`).
3. Set **SHA-1 certificate fingerprint** to the fingerprint of the keystore
   you're building with. For debug builds, get it with:
   ```bash
   keytool -list -v -keystore ~/.android/debug.keystore \
     -alias androiddebugkey -storepass android -keypass android \
     | grep SHA1
   ```
   For Play Store releases, use the **Play App Signing** SHA-1 from
   Play Console → Setup → App signing.
4. No client ID needs to be pasted in code — `google_sign_in` finds the
   right one automatically once the SHA-1 + package match.

### 1c. Verify (iOS Simulator)

Rebuild and tap **Google** on the login screen. You should see Google's
account picker. If it crashes or silently fails, the most common causes are:

- `GIDClientID` doesn't match the iOS client's bundle id
- The reversed client URL scheme isn't registered in `CFBundleURLTypes`

---

## 2. Facebook Login

The Facebook App ID is already filled in (`1513380813463922`, from
`frontend/.env.local`). Two things still need filling in.

### 2a. Get the Facebook Client Token

1. Open <https://developers.facebook.com/apps/1513380813463922/settings/advanced/>.
2. Scroll to **Client Token** under "Security".
3. Copy it.
4. Paste into:
   - `mobile/ios/Runner/Info.plist` → `FacebookClientToken`
   - `mobile/android/app/src/main/res/values/strings.xml` →
     `facebook_client_token`

### 2b. Add iOS + Android platforms to the Facebook app

In the Facebook Developer Console for the SettleAU app:

**iOS platform:**

1. Settings → Basic → **Add Platform → iOS**.
2. **Bundle ID:** `com.settleau.settleauMobile`.
3. Turn on **Single Sign On**.
4. Save changes.

**Android platform:**

1. Settings → Basic → **Add Platform → Android**.
2. **Package Name:** `com.settleau.settleau_mobile` (or whatever's in
   `applicationId` in `mobile/android/app/build.gradle`).
3. **Class Name:** `com.settleau.settleau_mobile.MainActivity`.
4. **Key Hashes:** compute and paste — for a debug build:
   ```bash
   keytool -exportcert -alias androiddebugkey \
     -keystore ~/.android/debug.keystore | openssl sha1 -binary | openssl base64
   ```
   (Password `android`.) For release, do the same against your release
   keystore.
5. Turn on **Single Sign On**.
6. Save changes.

### 2c. Verify

Rebuild. Tap **Facebook** — you should land in Facebook's web/in-app login
flow, then bounce back to SettleAU signed in.

---

## 3. Sanity checks after setup

- `mobile/ios/Runner/Info.plist` should contain **no** `REPLACE_WITH_…`
  placeholders.
- `mobile/android/app/src/main/res/values/strings.xml` should contain **no**
  `REPLACE_WITH_…` placeholders.
- Run `flutter clean && flutter pub get && cd ios && pod install && cd ..`
  before the first build after editing the plist.

## 4. How the round-trip works

```
[mobile]  user taps Google → google_sign_in opens Google consent
                          ↓
        receives access_token from Google
                          ↓
        POST https://api.settleau.com/api/social-login/
            { provider: "google", access_token: "<token>" }
                          ↓
[backend] SocialLoginView verifies token with Google's userinfo endpoint,
        creates-or-fetches CustomUser by email, returns JWT pair
                          ↓
[mobile]  saves access + refresh in keychain, fetches /api/profile/,
        transitions to AuthSignedIn(user). Router redirects to /home.
```

Same flow for Facebook with `provider: "facebook"`.
