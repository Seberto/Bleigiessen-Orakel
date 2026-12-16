# Bleigießen-Orakel im Browser

Statische Web-Version der iPhone-App „Bleigießen-Orakel“ (Repo Seberto/Gussorakel), im Design von App 1.1.
Kein Server, keine Cookies: Alles läuft im Browser, gespeichert wird nur im localStorage. Einzige Ausnahme ist ein anonymer Besucherzähler (GoatCounter, `zaehler.js`, Konto `bleigiessen`), der Aufrufe und einzelne Schritte (z. B. „Deutung erstellt“) zählt, nie Eingaben.

- `index.html`, `style.css`, `app.js`: Seite und Deutungslogik (Port von `Gussorakel/Logik/Orakel.swift`, Stand 1.1)
- `daten.json`, `symbole.js`: erzeugt aus den Swift-Dateien und `werkzeug/glyphen` der App
- `fonts/`: Nunito (SIL OFL 1.1), selbst gehostet
- `impressum.html`, `datenschutz.html`, `lizenzen.html`

Daten nach Änderungen in der App neu erzeugen (App-Repo daneben ausgecheckt):

    python3 werkzeug/build.py ../Gussorakel .

Hosting: GitHub Pages, Branch `main`, Ordner `/`.
