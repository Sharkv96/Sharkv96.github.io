# RecVoIP

RecVoIP is a modified build of JemRec 1.32. The original notices and Apache 2.0 license are in NOTICE.md and LICENSE.

## Build

Use JDK 21 and the Android SDK with platforms 36 and 37 and Build Tools 36.0.0. Set ANDROID_HOME and run `./gradlew :app:assembleDebug` from a Unix-like shell. Gradle requires access to its distribution and dependency repositories. The signed debug APK is produced at `app/build/outputs/apk/debug/app-debug.apk`.

## First use

1. In the original JemRec, turn off recording. Keep the original installed.
2. Open RecVoIP, select a recordings folder distinct from the original JemRec folder and complete the Android debugging/pairing steps. The folder can be changed in Settings under Saving to.
3. In Settings under Recording, leave Phone calls off. In Messenger calls, confirm the enabled apps. WhatsApp, Viber, Telegram and Signal are on by default when supported. The built-in Samsung recorder can remain active for regular calls.
4. Test a regular call and one call in each enabled messenger. Check that regular calls produce no RecVoIP file and that messenger recordings are saved automatically and contain both voices. Test with the screen locked too.

Both automatic deletion rules for live recordings default to off. Items you manually place in Recently deleted still follow the original trash expiration policy.

## Changes from JemRec 0.29

The modified sources add a messenger-only recorder mode and separate Android application identity, shell process, loopback port and storage names. They also add the first-run folder picker, enable the four requested messengers by default, and use the supplied RecVoIP launcher artwork.

## 1.32-recvoip (2027-01-02)

- Merged JemRec 1.30, 1.31 and 1.32: all calls with one person from a
  recording's details, numbers found however typed, lists that move, and a
  playback speed with Skip silence.
- HomeScreen takes JemRec's RowBroughtIntoView; RecVoIP's failed-checks card
  still counts among the cards above the list, and the call-log offer still
  needs phone calls on.
- The new languages' folders and screenshots left out again; SpeedTest checks
  the comma in Russian instead of German.
- Russian for the six new texts.

## 1.29.4-recvoip (2026-12-30)

- Merged JemRec 1.29.3 and 1.29.4: setup no longer gives the wrong advice when
  the pairing is lost, and on Android 17 Developer options left off stay off
  after RecVoIP is turned off and on.
- Setup.currentStep now gives a Look; RecVoIP's recordings-folder step keeps
  coming first in it.

## 1.29.2-recvoip (2026-12-29)

- Merged JemRec 1.28-1.29.2: a recording's details (the ⓘ in the player),
  files in the folder that were not recorded no longer pass for calls,
  Hebrew and Arabic names in the right order in a line, and on Android 17
  QPR2 Wireless debugging is no longer switched off.
- Hebrew (values-iw) is left out like JemRec's other new languages, with its
  screenshots and the tests of the app in Hebrew (RightToLeftTest,
  ReadingOrderTest, PhoneMenusTest: those methods only); TextFiles no longer
  insists a right-to-left language is there.
- Russian for the new texts; the Russian XML writes its no-break spaces as
  \u00A0, as TranslationsTest reads them.

## 1.27-recvoip (2026-12-27)

- Merged JemRec 1.26 and 1.27: the Calls tab shows a call's whole status, the
  answering machine on Android 13 and 14 no longer misses a call over a sound
  starting or ending at the wrong moment, OPPO/OnePlus/realme setup names both
  menus, and larger or wider fonts no longer cut a tab's name.
- RecVoIP keeps three languages: English, Ukrainian and Russian. JemRec's ten
  new ones (values-es, -pt-rBR, -it, -ja, -zh-rCN, -tr, -de, -fr, -hi, -in),
  their screenshots and TranslatedScreenshots are left out; PhoneLanguagesTest
  and CapitalsTest check Russian and Ukrainian, and that a phone in another
  language gets English.
- Russian for 1.27's new texts; the header's notes and modes shortened to fit
  one line (OneLineTest), as JemRec's Ukrainian ones are.
- The recorder's new WholeList is in RecVoIP's package, com.recvoip.shell.

## 1.25-recvoip (2026-12-25)

Merged JemRec 1.25, which moved all of its text out of the code into Android string resources (`res/values/strings_*.xml`) and added Ukrainian (`res/values-uk`). JemRec's name in those texts is RecVoIP; the comments are left as JemRec wrote them.

Russian is now a translation of the same kind, `res/values-ru`, built from the old dictionary and completed by hand, with Russian plural forms. RecVoIP's own texts (the first-run folder step, the tile hint, the Checks in Diagnostics and home's card) are in `strings_recvoip.xml`, in English, Ukrainian and Russian. The dictionary (`recvoip-ru.tsv`, i18n/) and the "Русский язык · Russian" switch are gone: the language is the phone's, or on Android 13 and later Settings, Language (Android's own page for the app). TranslationsTest counts Russian, and ScreenTest holds every screen to its lines in Russian as well; RussianScreenshots draws a few of them, as UkrainianScreenshots does.

Whose calls to record is JemRec's row again, and stays on with phone calls off: it also decides whom the answering machine answers, which works with phone calls off since 1.24.1.

## 1.24.1-recvoip (2026-12-24)

Merged JemRec 1.22, 1.23, 1.24 and 1.24.1: a greeting from an audio file and the beep after it as a choice; Export or import settings; Settings, Phone calls; no crash while a recording plays on Android 17.

Phone calls is JemRec's version of RecVoIP's former Record regular calls, and replaces it: the recorder's modes 3 and 4 are now JemRec's own. A phone that has not touched the new switch keeps what it chose in the old one; a fresh install still starts with phone calls off. With phone calls off the Calls tab stays hidden, as before. The answering machine now keeps working with phone calls off, as in JemRec: it has its own switch.

The settings file says RecVoIP, carries the language switch too, and a file the original JemRec exported is read as well. The new texts are in the Russian dictionary.

## 1.21-recvoip (2026-12-21)

Merged JemRec 1.21, including the "RecVoIP is still off" reminder and the Remind me switch under When RecVoIP is off. The recorder's mode follows the new setup state: while setup is unfinished the recorder is off, as before for Off. The new texts are in the Russian dictionary. Quick Settings tile: when the phone does not show Android's offer to add the tile (it refuses it, the request fails, or nothing is shown within two seconds), RecVoIP says how to add the tile by hand through the Quick Settings editor.

## 1.20-recvoip (2026-12-20)

JemRec 1.19.1, 1.19.2 and 1.20 merged: a recording in a folder out of reach says so; the Recordings and Calls tabs open sooner; the answering machine can answer numbers not in your contacts at once (Answering machine, Numbers not in your contacts). Their new texts say RecVoIP and are in the Russian dictionary.

## 1.19-recvoip (2026-12-18)

JemRec 1.19 merged: Delete on the notification after a call moves the recording to Recently deleted at once, and the notification offers Undo. Its new texts say RecVoIP and are in the Russian dictionary.

## 1.18.4-recvoip, Russian (2026-12-17)

- The interface can be shown in Russian: Settings, Look, "Русский язык · Russian". The words stay in the code in English, as in JemRec; each text shown passes through a dictionary (`app/src/main/assets/recvoip-ru.tsv`, i18n/I18n.kt): whole, by template (a number or name inside), line by line, sentence by sentence and part by part (`; `, ` · `, `: `). What it lacks stays in English. The screens use i18n/Text.kt in place of Material's Text (one import line in each file); notifications are translated as they are posted (`localized`), and the two toasts with `tr`.
- The self-test's lines are translated too. Kept in English: logs, app names, contact names, and names of notification channels.
- Copy a report is removed (Diagnostics, Answering machine, setup's cards): its reports are for JemRec's GitHub, and RecVoIP's are not sent there.
- `-PharvestStrings=<file>` writes every text the tests show; after a JemRec update, `python3 tools/recvoip-i18n-missing.py app/src/main/assets/recvoip-ru.tsv <file>` lists what is left in English; `-PrussianScreens=true -PrecordScreens=true` draws the screen tests in Russian to look at (restore the PNGs afterwards).

## 1.18.4 (2026-12-17)

JemRec 1.18.3 and 1.18.4 merged: setup carries on where the phone hides Developer options (with Copy a report on that card), and USB debugging switched on by hand stays on after Turn all debugging off.

## 1.18.2 (2026-12-16)

JemRec 1.18.2 merged: quiet calls saved louder, both sides evened out (also while talking over each other), the other person's voice coming back into the microphone brought down on speaker and lined up with their side at the ear. Its new recorder classes are in com.recvoip.shell.

## 1.18.1 (2026-12-14)

JemRec 1.18.1 merged: the other person brought down by up to 10 dB where they are much louder than your voice; Copy a report says by how much.

The Quick Settings tile, Android's dialog that adds it, and the after-call notice's title said "JemRec": the renaming had passed over "JemRec" standing alone, as log tags are. Now "RecVoIP".

Versions follow JemRec's: RecVoIP X.Y.Z-recvoip is JemRec X.Y.Z with RecVoIP's changes, versionCode as JemRec's. A RecVoIP fix between JemRec releases is issued under the same version (Android installs an equal versionCode over itself).

## 1.18 (2026-12-13)

JemRec 1.18 merged: your own side of a messenger call raised by up to 18 dB where the phone records it quietly, never while the other person talks; Copy a report says by how much. Its new recorder classes are in com.recvoip.shell, as the rest.

## 1.17.3 (2026-12-12)

JemRec 1.17.2 and 1.17.3 merged: no crash when started just after an Android restart, and the stopped-in-the-background warning more reliable on Android 15 and newer. RecVoIP adds its checks.

Checks, in Diagnostics: recording, battery (Unrestricted), notifications, display over other apps (with the button over calls), the recordings folder, music and audio, who called (notification access and its listener bound - a tap rebinds it), messengers on and installed, the pairing (kept, or the days left; counted from pairings made since 1.17.3), and the call log and contacts with phone calls on. Green, amber or red; a tap goes where it is put right. A red check puts a card on home until put away, and again when another goes red.

## 1.17.1 (2026-12-11)

JemRec 1.17.1 merged: Jitsi Meet and Microsoft Teams in Messenger calls (off by default), the answering machine's fix after an Android restart, and the new names - Automatic recording, Whose calls to record. RecVoIP's own follow them: Whose regular calls to record; the header says Automatic with regular calls on. Signed with the 2026-12 key: an update over 1.16.1-recvoip.

## Rebuilt on JemRec 1.16.1 (2026-12-09)

The working copy and the signing key of 0.29-1.15 were lost with a cloud session's disk. RecVoIP was rebuilt from the 0.29 source on JemRec 1.16.1 with every change since, and is signed with a new key: install it once in place of the old RecVoIP (uninstall first); recordings in the chosen folder stay.

What RecVoIP changes, in one place:
- Identity: package com.recvoip.android, recorder package com.recvoip.shell, port 28473, files under /data/local/tmp/recvoip-*, its own notification listener and call service, "RecVoIP" in every text and as the Wireless debugging pairing name.
- Recording: Phone calls (JemRec's since 1.24; RecVoIP's Record regular calls before), off by default (recorder modes 3 = messengers at once, 4 = messengers asking first); with it off phone calls are not recorded. Until 1.24.1-recvoip the answering machine stood down with it. Automatic recording (off: Ask first) covers messenger calls as in JemRec.
- Messengers: WhatsApp, Telegram (all builds), Telegram+ (org.telegram.plus), Signal and Viber on by default.
- Screen: with phone calls off no Calls tab and no call-log offers; the header says so in JemRec's words (Messengers only).
- Setup asks for a recordings folder first.
