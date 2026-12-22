# Backup e ripristino del database

## Come funziona

- Ogni notte GitHub Actions (`.github/workflows/backup.yml`) fa una copia completa del database Neon:
  account, armadi, outfit, foto, pareri, statistiche.
- La copia viene **cifrata** con la password `BACKUP_PASSPHRASE` e conservata **14 giorni** tra gli artifact
  del repository (Actions → Backup del database → un'esecuzione → Artifacts).
- Se il backup non riesce, GitHub manda un'email al proprietario del repository.
- Con il piano gratuito di Neon si possono recuperare solo le ultime 6 ore: questo backup copre tutto il resto.

## Prima configurazione (una volta)

1. GitHub → repository → **Settings → Secrets and variables → Actions → New repository secret**
2. `DATABASE_URL` = la riga di Neon (la stessa inserita su Render)
3. `BACKUP_PASSPHRASE` = una password lunga (almeno 20 caratteri) **salvata nel gestore delle password**.
   Senza questa password i backup non si possono aprire: se la perdi, i backup sono inutili.
4. Actions → **Backup del database** → **Run workflow** per provarlo subito.

## Ripristino (in caso di problemi)

Serve un computer con Docker (oppure `gpg` e `pg_restore` versione 18).

1. Scarica l'artifact del giorno che ti serve e scompattalo: ottieni `armadio-db-AAAA-MM-GG_HHMM.dump.gpg`.
2. Decifra:
   ```
   gpg --decrypt --output armadio.dump armadio-db-AAAA-MM-GG_HHMM.dump.gpg
   ```
3. Crea su Neon un **nuovo branch o un nuovo database vuoto** (non sovrascrivere subito quello in uso) e prendi il suo indirizzo.
4. Ripristina:
   ```
   docker run --rm -v "$PWD:/b" postgres:18 pg_restore --no-owner --no-privileges --dbname "postgresql://...nuovo..." /b/armadio.dump
   ```
5. Controlla che i dati ci siano, poi su Render cambia `DATABASE_URL` con il nuovo indirizzo (Save, rebuild, and deploy).
6. Cancella `armadio.dump` dal computer quando hai finito.

## Spazio

Gli artifact dei repository privati usano lo spazio di GitHub Actions del piano gratuito (circa 500 MB).
Con 14 copie, il limite arriva quando il database supera circa 30 MB. Quando ci si avvicina (le foto pesano),
spostare i backup su un archivio esterno economico (ad esempio Cloudflare R2, 10 GB gratis) oppure ridurre i giorni.
