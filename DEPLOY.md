# Mettre TripPilot en ligne sur Vercel

Tout se fait dans le navigateur, sans terminal ni clé à copier. Il faut un compte [Vercel](https://vercel.com), et le projet à jour sur GitHub.

**Pourquoi une base hébergée ?** Vercel ne conserve pas les fichiers : `dev.db` y serait perdu. [Turso](https://turso.tech) héberge une base compatible SQLite, donc le code reste le même.

Les noms de menus de Vercel peuvent légèrement changer.

## 1. Importer le projet

1. Ouvrez <https://vercel.com/new> et connectez-vous avec GitHub.
2. Autorisez l'accès au dépôt `trippilot`, puis cliquez sur **Import**.
3. Ouvrez **Environment Variables** et ajoutez une ligne :
   - Nom : `APP_PASSWORD`
   - Valeur : le mot de passe que vous choisissez pour ouvrir l'app. Prenez-en un long et unique.
4. Ne changez rien d'autre et cliquez sur **Deploy**.

À ce stade, le site affiche « il manque la base de données ». **C'est normal.**

## 2. Connecter la base

1. Dans le projet Vercel, ouvrez l'onglet **Storage**, puis choisissez **Turso** (ou passez par <https://vercel.com/marketplace/tursocloud>).
2. Choisissez l'offre gratuite et, si la région est proposée, la plus proche de Paris.
3. Connectez la base au projet `trippilot`. Gardez les noms de variables proposés, sans préfixe : `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN`.

## 3. Redéployer

Onglet **Deployments** > menu `…` du dernier déploiement > **Redeploy**.

Les tables sont créées automatiquement. Le journal (*Build Logs*) doit contenir `Base hébergée à jour.`

## 4. Vérifier

- [ ] Le site demande un mot de passe. Le nom d'utilisateur est libre, par exemple `moi`.
- [ ] Un mauvais mot de passe est refusé.
- [ ] Vous créez un voyage, rechargez la page, et il est toujours là.
- [ ] La carte s'affiche.

La base en ligne démarre vide. Pour y copier un voyage de votre PC : **Réglages > Exporter le voyage (JSON)** en local, puis **Importer un voyage** en ligne.

## Ensuite

- **Mises à jour** : chaque envoi sur la branche `main` de GitHub met le site à jour, base comprise.
- **Changer le mot de passe** : Settings > Environment Variables, puis redéployez.
- **Deux bases séparées** : votre PC et le site ne partagent pas leurs voyages.

## En cas de problème

| Message | Solution |
| --- | --- |
| « il manque le mot de passe » | Ajoutez `APP_PASSWORD` dans Settings > Environment Variables, puis redéployez |
| « il manque la base de données » | Refaites les étapes 2 et 3 |
| « Cette page n'a pas pu s'afficher » | Vérifiez que le journal contient `Base hébergée à jour.` ; le détail de l'erreur est dans l'onglet *Logs* |
| Le déploiement échoue avec « Échec de la mise à jour » | La base est injoignable ou la clé invalide : reconnectez-la dans *Storage*, puis redéployez |
| Rendez-vous « à venir » décalés | Ajoutez `APP_TIMEZONE`, par exemple `Europe/Paris` (valeur par défaut) |

## Pour les personnes à l'aise avec le terminal

- `vercel.json` lance `npm run build:vercel` : création des tables, puis compilation. Les déploiements d'essai (*preview*) ne modifient pas la structure de la base.
- Les fonctions tournent à Paris (`cdg1`). Si votre base est ailleurs, changez `regions`.
- Une base Turso créée hors de Vercel convient aussi : renseignez `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN` à la main.
