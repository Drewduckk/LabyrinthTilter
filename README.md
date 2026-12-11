# LabyrinthTilter

Neigungs-Labyrinth für Android und als PWA (UK Modul 335). Eine Kugel wird durchs
Labyrinth zum Ziel gesteuert, entweder durch **Neigen des Handys** oder mit den
Buttons. Die Zeit wird gemessen und in **Supabase** gespeichert.

Technik: Ionic 9, Angular 22, Capacitor 9, Supabase.

## Spiel

- **3 Levels mit je 5 Stages** (Leicht, Mittel, Schwer). Auf dem Home-Tab wird eine Stage mit einem nummerierten Feld gestartet.
- Nach dem Ziel: Zeit, Hinweis auf einen neuen Rekord und ein Button **Weiter →** zur nächsten Stage.
- **Rangliste**: pro Level ein Dropdown mit der Bestzeit jeder Stage (ein Spieler, nur die beste Zeit).
- **Einstellungen**: Spielername, dunkler Modus, Vibration, tägliche Erinnerung (18:00 Uhr), Verbindung, Standort, Zeiten löschen.

## Anforderungen

| Anforderung                 | Umsetzung                                                                                                                                                                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ionic 9, Angular 22         | siehe `package.json`                                                                                                                                                                                                                                                                |
| Mindestens 4 Ansichten      | Levels, Spielen, Rangliste, Einstellungen                                                                                                                                                                                                                                           |
| Supabase mit CRUD           | Tabelle `scores`: erste Zeit speichern (Create), Rangliste (Read), neue Bestzeit (Update), «Zeiten löschen» (Delete). Tabelle `levels`: Read                                                                                                                                        |
| Mindestens 3 Schnittstellen | Hauptfunktion: **Neigungssteuerung** mit dem Beschleunigungssensor (`Motion`). Dazu Lokale Speicherung (`Preferences`, `localStorage`), Verbindung (`Network`), Standort (`Geolocation`), Benachrichtigungen (`Local Notifications`, tägliche Erinnerung) und Vibration (`Haptics`) |
| Theming                     | App-Name, Icon und Splashscreen (`resources/`), Farben in `src/theme/variables.scss`                                                                                                                                                                                                |
| Manueller Dark Mode         | Schalter in den Einstellungen                                                                                                                                                                                                                                                       |

Ohne Internet läuft die App weiter: Levels und Zeiten kommen dann von der lokalen Kopie (bzw. den eingebauten Levels). Zeiten, die offline gespeichert wurden, werden mit der nächsten Bestzeit hochgeladen.

## Starten

Voraussetzungen: Node.js, Android Studio (für die APK).

```powershell
npm install
npm start          # PWA im Browser: http://localhost:4200
```

### Supabase einrichten (einmalig)

1. Im Supabase Dashboard den **SQL Editor** öffnen.
2. Den Inhalt von `supabase/setup.sql` einfügen und **Run** klicken. Das erstellt die Tabellen `levels` und `scores`, die Zugriffsregeln (RLS) und die 15 Levels.
3. Project URL und anon/publishable Key stehen in `src/environments/environment.ts`.

### Android-App bauen und aufs Handy installieren

Handy per USB verbinden (USB-Debugging aktiv), dann:

```powershell
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

Die fertige APK liegt unter `android/app/build/outputs/apk/debug/app-debug.apk`.

## Datenbank

| Tabelle  | Felder                                                                             |
| -------- | ---------------------------------------------------------------------------------- |
| `levels` | `id`, `created_at`, `name`, `difficulty`, `author`, `map`, `active`                |
| `scores` | `id`, `created_at`, `level_id` (→ `levels.id`), `player_name`, `time_ms`, `device` |

Eine Stage heisst `Level 1 · Stage 3`. Das Labyrinth steht als Text in `map`:
`#` Wand, `.` frei, `S` Start, `G` Ziel. Eigene Stages entstehen, indem eine neue
Zeile in `levels` eingefügt wird (im Supabase Table Editor).

## Projektstruktur

```
src/app/
  levels/ leaderboard/ settings/   die drei Tabs
  play/                            Spielansicht (Canvas, Timer, Neigungssteuerung)
  tabs/                            Tab-Leiste
  core/
    models/                        Level und Score
    services/                      Level, Score, Einstellungen, lokale Kopie
    game/                          Karten-Parser, Gruppierung nach Level/Stage
    data/default-levels.ts         eingebaute Levels (Kopie von supabase/setup.sql)
    supabase.ts                    Supabase-Client
supabase/setup.sql                 Tabellen, Regeln und Levels
resources/                         Quellen für Icon und Splashscreen
```

## Befehle

| Befehl          | Zweck                         |
| --------------- | ----------------------------- |
| `npm start`     | Entwicklungsserver            |
| `npm run build` | Produktions-Build nach `www/` |
| `npm test`      | Unit-Tests                    |
| `npm run lint`  | ESLint und Prettier prüfen    |
