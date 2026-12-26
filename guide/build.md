[← Waaver](../README.md)

# Build it

There is no published release yet. Options:

**Expo Go (interface only).** Needs Node 22. Expo Go has no download engine, so it runs a stand-in that shows simulated data, never real downloads.

```sh
npm install --legacy-peer-deps
npx expo start --go --lan
```

Scan the QR code with Expo Go on a phone on the same network. To start with no sample downloads, put `EXPO_PUBLIC_WAAVER_SAMPLE_DATA=0` in `.env.local`.

**A real build.** Needs the Android SDK and a development build (`npx expo run:android`). Rust is not needed on your machine because CI builds the engine library (`libmaglev_core.so`); unpack a `jniLibs-<abi>` artifact from CI into `modules/maglev-engine/android/src/main/jniLibs/`. Without it the app shows "The downloader didn't start". The CI workflows are in `.github/workflows/`.

**Permissions** the app asks for (from `app.json` and the engine module's manifest): internet and network state, wake lock, foreground service (data sync and special use), notifications, ignoring battery optimisation, vibrate, boot receiver, storage on older Android, install packages (for its own updater), and a few that its dependencies declare (such as biometric and system alert window). Android asks for the sensitive ones when they are first needed.

**Updating.** Settings, Updates checks the release feed of the Waaver repository and verifies the signature before installing. With no published release there is nothing to update to yet.

**If something fails to install or start:** check that the engine library is present (see above); check Android's storage permission and battery settings; look at Settings, About for the log.
