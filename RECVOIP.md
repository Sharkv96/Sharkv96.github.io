# RecVoIP

RecVoIP is a modified build of JemRec 0.29. The original notices and Apache 2.0 license are in NOTICE.md and LICENSE.

## Build

Use JDK 21 and the Android SDK with platforms 36 and 37 and Build Tools 36.0.0. Set ANDROID_HOME and run `./gradlew :app:assembleDebug` from a Unix-like shell. Gradle requires access to its distribution and dependency repositories. The signed debug APK is produced at `app/build/outputs/apk/debug/app-debug.apk`.

## First use

1. In the original JemRec, turn off recording. Keep the original installed.
2. Open RecVoIP, select a recordings folder distinct from the original JemRec folder and complete the Android debugging/pairing steps. The folder can be changed in Settings under Saving to.
3. In Settings under Recording, leave Record regular calls off. In Messenger calls, confirm the enabled apps. WhatsApp, Viber, Telegram and Signal are on by default when supported. The built-in Samsung recorder can remain active for regular calls.
4. Test a regular call and one call in each enabled messenger. Check that regular calls produce no RecVoIP file and that messenger recordings are saved automatically and contain both voices. Test with the screen locked too.

Both automatic deletion rules for live recordings default to off. Items you manually place in Recently deleted still follow the original trash expiration policy.

## Changes from JemRec 0.29

The modified sources add a messenger-only recorder mode and separate Android application identity, shell process, loopback port and storage names. They also add the first-run folder picker, enable the four requested messengers by default, and use the supplied RecVoIP launcher artwork. The original app's language remains English.
