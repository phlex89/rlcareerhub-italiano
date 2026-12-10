# RL Career Hub in italiano

Traduzione italiana non ufficiale di [RL Career Hub](https://github.com/Elekid123/RLCareerHub-releases), la modalità carriera per Rocket League.

## Installazione

1. Scarica [RL-Career-Hub-italiano.cmd](https://github.com/phlex89/rlcareerhub-italiano/releases/latest/download/RL-Career-Hub-italiano.cmd).
2. Fai doppio clic sul file. Se Windows mostra «Windows ha protetto il PC», clicca «Ulteriori informazioni» e poi «Esegui comunque».
3. L'app si apre in italiano e sul desktop compare l'icona **RL Career Hub (italiano)**.

Apri sempre l'app da quell'icona: dopo ogni aggiornamento di RL Career Hub rimette l'italiano da sola. Se l'app riparte in inglese subito dopo «Update and restart», chiudila e riaprila dall'icona.

Se il file non trova l'app, trascina sopra il `.cmd` la cartella che contiene `RL Career Hub.exe`. Se l'app è installata in «Programmi», fai clic destro sul `.cmd` e scegli «Esegui come amministratore».

Per tornare all'inglese scegli English dal menu delle lingue dell'app. La copia originale dell'app resta in `resources\app.asar.originale`.

## Per chi mantiene la traduzione

- `it.json` è la traduzione: la chiave è la frase inglese, il valore quella italiana; i plurali (`singolare||plurale`) sono oggetti `{ "one", "other" }`.
- `node build.js` genera `it.js` e `RL-Career-Hub-italiano.cmd`, che unisce `installatore/testa.cmd`, `installatore/patcher.js` e la traduzione in un solo file.
- Il file `.cmd` si pubblica come asset di una release, con il tag `v<versione dell'app>-it.<n>` (per esempio `v0.2.0-beta.38-it.1`).
