# StudyLock (Doomscroll)

A parental-control study app. Instagram, TikTok, YouTube Shorts and X stay **locked until screen time is earned** by practicing what the school or a parent assigned.

- **Assignments:** a parent pastes the assignment or snaps a photo of the worksheet, picks the grade, and AI writes new practice questions on the same skills, using the parent's own Gemini, Claude or OpenAI key.
- **Screen time credits:** the parent sets the minutes per correct answer, free minutes per day, the daily cap, and can give bonus time. There's also a **practice breaks** mode (strict or passive).
- **Parent PIN** locks the rules, assignments and AI key. On a child's iPhone in Family Sharing, the app can't be deleted without parent approval. On Android, use Google Family Link for that.

| Folder | What it is |
| --- | --- |
| `android/` | Android app (this repo builds the `family` flavor) |
| `ios/` | iPhone app (scheme **StudyLock**) |
| `web/`, `extension/` | Shared with FTCE Study |

**Beta testers: report problems from inside the app.** In StudyLock's parent settings, tap **Report a problem**. If the app ever closes by itself, it offers to report that the next time it opens. Reports become [issues here](https://github.com/PurpleNinjaRadish/Doomscroll/issues?q=label%3Abeta) with the app version and phone details (nothing personal). Setup notes: `SUITE.md` and `tools/report-relay`.

**How to use StudyLock:** in the app, tap **How to use StudyLock**, or read the [StudyLock help page](https://purpleninjaradish.github.io/Ftcestudy/app/help.html#StudyLock-for-Parents). Every version of the suite is linked from [purpleninjaradish.github.io/Ftcestudy](https://purpleninjaradish.github.io/Ftcestudy/).

**Install on Android:** on the phone, tap **[Download StudyLock.apk](https://github.com/PurpleNinjaRadish/Doomscroll/releases/latest/download/StudyLock.apk)** and open it. Every push to `main` updates this link.

This repo shares its code with **[Ftcestudy](https://github.com/PurpleNinjaRadish/Ftcestudy)**. Pushes here are copied there automatically (only this README differs). Setup, testing and the sync token are explained in **[SUITE.md](SUITE.md)**.
