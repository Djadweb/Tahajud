# Tahajjud App

A focused, distraction-free mobile app for Tahajjud reading with smooth autoscroll and voice controls.

📱 Tahajjud App — Feature List

🎙️ Voice Commands

- "Allahu Akbar" → starts auto-scroll
- "Allahu Akbar" again → pauses scroll
- "Bismillah Al-Rahman Al-Raheem" → resumes scroll
- Always-on mic listening (low power mode)

📖 Quran Display

- Displayed exactly like a physical Mushaf (page layout)
- Always vertical/portrait orientation enforced
- Beautiful Arabic typography (Uthmanic script)
- Page numbers match physical Quran
- Surah name + Juz number shown on each page

⏱️ Startup Experience

- 5-second countdown screen on launch
- Prompt to position phone vertically before starting
- Smooth transition into reading screen

⚙️ Scroll Settings

- Configurable scroll speed (slow / medium / fast / custom)
- Smooth continuous scroll, not page-jump
- Speed adjustable mid-session without interrupting reading

🌙 Appearance

- Dark mode (default, for night prayer)
- Light mode
- Font size adjustment
- Screen brightness lock option (stays bright during reading)

🔖 Progress Tracking

- Auto-saves last position (Surah + Ayah + page)
- "Resume where you left off" on every launch
- Reading history log (date + how far you read)
- Optional: set a daily reading goal (e.g. half a Juz)

🌍 Localization

- App UI translated into multiple languages
- Quran text stays in Arabic only
- Optional transliteration toggle
- Optional translation below each ayah (in chosen language)

🔕 Distraction-Free Mode

- Hides all UI chrome while scrolling
- No notifications during session
- Screen stays on (prevents auto-lock)

🕌 Prayer Time Integration (suggested)

- Alerts you when Tahajjud time begins (last third of night)
- Session timer so you know how long you've been reading

---

## Tech Stack

- Package manager: Yarn
- Framework: React Native (managed via Expo for fast iteration)
- Runtime / tooling: Expo (Expo Go for development, EAS for builds)
- Local data: SQLite (for offline reading position, history; use `expo-sqlite` or a small wrapper)
- Optional: AsyncStorage for lightweight state, and secure storage for privacy-sensitive settings


If you'd like, I can also:
- Add a short install/run section and screenshots
- Create a minimal app architecture outline (screens + components)
- Generate app icon and sample UI mockups

Tell me which next step you prefer.
