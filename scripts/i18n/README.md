# Traduzioni

`node scripts/i18n/extract.cjs keys.json client/src/armadio/app.js shared/*.ts client/src/pages/AuthPage.tsx server/*.ts`
estrae i testi italiani visibili (con `{0}`, `{1}` al posto delle parti variabili). Confronta con
`client/src/armadio/en.json` e aggiungi lì le traduzioni mancanti: chiave = testo italiano, valore = inglese.
I testi senza traduzione restano in italiano.
