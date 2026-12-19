# RL Career Hub in italiano

Traduzione italiana non ufficiale di [RL Career Hub](https://github.com/Elekid123/RLCareerHub-releases), la modalità carriera per Rocket League.

Pagina per scaricarla: https://phlex89.github.io/rlcareerhub-italiano/

## Installazione

1. Scarica [RL-Career-Hub-italiano.cmd](https://github.com/phlex89/rlcareerhub-italiano/releases/latest/download/RL-Career-Hub-italiano.cmd).
   Se il browser avvisa che il file potrebbe essere pericoloso, scegli «Conserva» (in Chrome ed Edge: «Conserva comunque»).
2. Fai doppio clic sul file. Se Windows mostra «Windows ha protetto il PC», clicca «Ulteriori informazioni» e poi «Esegui comunque». Se il file viene bloccato senza questa possibilità, fai clic destro sul file, scegli «Proprietà», spunta «Annulla blocco» e premi OK.
3. L'app si apre in italiano e sul desktop compare l'icona **RL Career Hub (italiano)**.

Apri sempre l'app da quell'icona: scarica da sola le traduzioni nuove (si vedono dall'avvio successivo) e dopo ogni aggiornamento di RL Career Hub rimette l'italiano da sola. Se l'app riparte in inglese subito dopo «Update and restart», chiudila e riaprila dall'icona.

Se il file non trova l'app, trascina sopra il `.cmd` la cartella che contiene `RL Career Hub.exe`. Se l'app è installata in «Programmi», fai clic destro sul `.cmd` e scegli «Esegui come amministratore»: in questo caso l'icona non può rimettere l'italiano da sola, e dopo ogni aggiornamento dell'app va rilanciato il `.cmd` allo stesso modo.

Per tornare all'inglese scegli English dal menu delle lingue dell'app. La copia originale dell'app resta in `resources\app.asar.originale`.

## Per chi mantiene la traduzione

- `it.json` è la traduzione: la chiave è la frase inglese, il valore quella italiana; i plurali (`singolare||plurale`) sono oggetti `{ "one", "other" }`.
- `node build.js <versione della mod>` genera `RL-Career-Hub-italiano.cmd`, che unisce `installatore/testa.cmd`, `installatore/patcher.js` e la traduzione in un solo file.
- `node build.js <versione della mod> --pubblica` crea anche la release `v<versione della mod>` con allegati il `.cmd` e `it.json`. Per una correzione sulla stessa versione della mod usa un suffisso, per esempio `0.2.0-beta.38-2`.
- Il primo avvio installa patcher e traduzione in `%LOCALAPPDATA%\RL Career Hub Italiano\`. L'icona sul desktop li esegue con l'eseguibile dell'app (`ELECTRON_RUN_AS_NODE`): rimette l'italiano se serve, apre l'app e poi controlla l'ultima release. Se la versione è diversa scarica solo `it.json` (dati, mai codice), lo verifica e lo applica all'avvio successivo. Il patcher si aggiorna solo riscaricando il `.cmd`.
- Ogni giorno alle 8 (ora italiana) il workflow «Nuova versione della mod» controlla le release di RL Career Hub. Se trova una versione non ancora tradotta apre una issue con le frasi da tradurre (l'elenco completo, con spagnolo e francese, è nell'artifact dell'esecuzione) e l'esito del patcher sulla nuova versione. Si può lanciare anche a mano da Actions, indicando una versione.
- Procedura completa per una nuova versione in `CLAUDE.md`, termini e scelte di traduzione in `GLOSSARIO.md`.
