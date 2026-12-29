# Mettre TripPilot en ligne sur Vercel

Comptez deux comptes gratuits : [Vercel](https://vercel.com) pour l'application et [Turso](https://turso.tech) pour la base de données.

**Pourquoi Turso ?** Vercel n'a pas de disque permanent : un fichier `dev.db` y serait perdu. Turso héberge une base compatible SQLite, donc le code reste le même.

## 1. Créer la base

1. Créez un compte sur <https://turso.tech>, puis une base nommée `trippilot`, dans une région proche de vous (Europe).
2. Copiez son adresse, qui commence par `libsql://`.
3. Créez un jeton d'accès (*token*) avec droits de lecture et d'écriture, et copiez-le. Traitez-le comme un mot de passe.

## 2. Créer les tables

Dans PowerShell, dans le dossier du projet, en remplaçant les deux valeurs :

```powershell
$env:DATABASE_URL = "libsql://votre-base.turso.io"
$env:TURSO_AUTH_TOKEN = "votre-jeton"
npm run db:deploy
```

Résultat attendu : `Base hébergée à jour.`

Pour ajouter aussi le voyage de démo en ligne (facultatif) : `npm run db:seed`

**Fermez ensuite cette fenêtre PowerShell**, sinon `npm run dev` utiliserait la base en ligne.

## 3. Envoyer l'application

```powershell
npx vercel login
npx vercel link
```

Acceptez les réponses proposées. Ajoutez ensuite les trois réglages ; chaque commande vous demande la valeur :

```powershell
npx vercel env add DATABASE_URL production
npx vercel env add TURSO_AUTH_TOKEN production
npx vercel env add APP_PASSWORD production
```

`APP_PASSWORD` est le mot de passe que vous choisissez pour ouvrir l'app : prenez-en un long. Puis :

```powershell
npx vercel --prod
```

Vercel affiche l'adresse de votre site.

## 4. Vérifier

- [ ] Le site demande un mot de passe. Le nom d'utilisateur est libre, par exemple `moi`.
- [ ] Un mauvais mot de passe est refusé.
- [ ] Vous créez un voyage, rechargez la page, et il est toujours là.
- [ ] La carte s'affiche.

Pour transférer un voyage local : exportez-le en JSON depuis ses réglages, puis importez-le en ligne.

## Mettre à jour plus tard

Si le dossier `prisma/migrations` a changé, refaites d'abord l'étape 2. Ensuite :

```powershell
npx vercel --prod
```

## En cas de problème

| Message | Solution |
| --- | --- |
| « définissez la variable APP_PASSWORD » | Ajoutez-la (étape 3), puis relancez `npx vercel --prod` |
| « Cette page n'a pas pu s'afficher » | Vérifiez `DATABASE_URL` et `TURSO_AUTH_TOKEN`, et que l'étape 2 a réussi. Le détail est dans Vercel, onglet *Logs* |
| Heures « à venir » décalées | Ajoutez `APP_TIMEZONE`, par exemple `Europe/Paris` (valeur par défaut) |
