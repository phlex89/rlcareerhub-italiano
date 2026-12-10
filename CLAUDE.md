# RL Career Hub in italiano

Traduzione italiana non ufficiale di RL Career Hub, app Electron per Windows a sorgente chiuso (Elekid123/RLCareerHub-releases contiene solo le release). La usa uno streamer non tecnico: tutto ciò che deve fare lui si riduce a scaricare un file e fare doppio clic. Testi, documentazione e messaggi in italiano.

Lo sviluppatore non accetta PR: la traduzione gli è stata proposta nella issue #1 del suo repo (aperta il 1° dicembre 2026, senza risposta al 10 dicembre).

## Come funziona

- `it.json` è la traduzione: chiave = frase inglese dell'app, valore = italiano. Le chiavi `singolare||plurale` hanno come valore `{ "one", "other" }`.
- `node build.js <versione della mod>` assembla `RL-Career-Hub-italiano.cmd`: testa batch (`installatore/testa.cmd`, convertita in CRLF), `//@@SEZIONE@@`, `installatore/patcher.js`, `//@@SEZIONE@@`, `it.json`. Con `--pubblica` crea la release `v<versione>` con allegati il `.cmd` e `it.json`.
- Il `.cmd` esegue l'exe dell'app come node (`ELECTRON_RUN_AS_NODE=1`, fuse RunAsNode attivo, integrità dell'asar spenta). Il patcher aggiunge l'italiano a `resources/app.asar` (lista delle lingue e ordinale in `renderer/i18n.js`, bandiera in `renderer/app.js`, `<script src="lang/it.js">` dopo `lang/es.js` nelle pagine), salva `app.asar.originale`, imposta `language.json` in %APPDATA%, installa `patcher.js`, `it.json` e `versione.txt` in `%LOCALAPPDATA%\RL Career Hub Italiano` e crea sul desktop «RL Career Hub (italiano)».
- L'icona rimette l'italiano se l'app è stata aggiornata, apre l'app e poi controlla l'ultima release: se la versione è diversa scarica solo l'asset `it.json`, lo valida e lo applica all'avvio successivo. Dal web arrivano solo dati, mai codice: il patcher si aggiorna solo riscaricando il `.cmd`. Non cambiare questa regola.
- Link per lo streamer, sempre uguale: https://github.com/phlex89/rlcareerhub-italiano/releases/latest/download/RL-Career-Hub-italiano.cmd

## Nuova versione della mod

Il workflow `.github/workflows/nuova-versione.yml` gira ogni giorno: se trova una versione non ancora tradotta apre la issue «Nuova versione della mod: v…» con il numero di frasi nuove, l'esito del patcher sulla nuova versione e l'artifact `nuove-frasi-<tag>` (frasi nuove con spagnolo e francese ufficiali, da `strumenti/nuove-frasi.js`).

1. Scarica l'artifact: `gh run download <id> -n nuove-frasi-<tag>`. Se il patcher non funziona, estrai l'app (`bsdtar -xf` o `tar -xf` dell'installer per `resources/app.asar`, poi `npx @electron/asar extract`) e aggiorna gli agganci in `installatore/patcher.js`.
2. Traduci seguendo `GLOSSARIO.md` e lo stile di `it.json`, usando spagnolo e francese come riferimento. Il risultato è un JSON con le stesse chiavi.
3. `node strumenti/unisci.js <file tradotto>`: controlla segnaposto, tag e plurali e unisce in `it.json`.
4. Prova su una copia dell'asar della nuova versione, mai sull'originale: estrai dal `.cmd` generato la stringa dopo `-e` ed eseguila con `node -e "<stringa>" RL-Career-Hub-italiano.cmd <cartella con resources/app.asar> installa`. Poi estrai l'asar e carica `renderer/i18n.js` con `setLanguage('it')`.
5. Commit, push e `node build.js <versione> --pubblica`. Per correggere la traduzione senza che sia cambiata la mod usa un suffisso: `0.2.0-beta.38-2`.

## Regole

- Il `.cmd` non è mai stato provato su un PC Windows vero, solo sul Mac: prima di cambiare `testa.cmd` o le parti Windows del patcher ragiona sul comportamento reale di cmd.exe (espansione di `%VAR:~n%` con variabile vuota, virgolette nei `for /f`, file letto per offset durante l'esecuzione).
- `revisione-terminologia.md`, `proposte.json` e `messaggio-sviluppatore.md` sono note di lavoro locali, escluse da git.
