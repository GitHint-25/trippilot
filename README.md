# TripPilot

My first application created by Claude IA

Application de préparation de voyages : itinéraire par jour, carte, tâches, budget, réservations.

## Lancer en local

Il faut [Node.js](https://nodejs.org) 22.18 ou plus récent. Dans un terminal ouvert dans ce dossier :

```powershell
npm install
npm run setup
npm run dev
```

Ouvrez ensuite <http://localhost:3000>. Un voyage de démonstration est déjà présent.
Pour arrêter l'application : `Ctrl + C` dans le terminal.

`npm install` et `npm run setup` ne servent que la première fois. Ensuite, `npm run dev` suffit.

**Si PowerShell répond « l'exécution de scripts est désactivée »**, écrivez `npm.cmd` à la place de `npm`.

### Au quotidien

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Lance l'app en mode développement |
| `npm run build` puis `npm start` | Lance la version finale, plus rapide, avec la consultation hors ligne |
| `npm test` | Lance les tests automatiques |
| `npm run lint` et `npm run typecheck` | Contrôlent la qualité du code |
| `npm run db:studio` | Ouvre la base de données dans le navigateur |

### Vos données

Tout est dans le fichier `dev.db`. Pour une sauvegarde complète, arrêtez l'app et copiez ce fichier.
Pour un seul voyage : Réglages > Exporter le voyage (JSON), puis « Importer un voyage » depuis l'accueil.

## Mettre en ligne

Voir [DEPLOY.md](DEPLOY.md).

## Bon à savoir

- **Accès** : en local, seul votre ordinateur peut ouvrir l'app. En ligne, un mot de passe est obligatoire (`APP_PASSWORD`). Il est commun à tous : il n'y a pas de comptes séparés.
- **Adresses** : une adresse saisie sans coordonnées est envoyée à OpenStreetMap (Nominatim) pour être placée sur la carte. Le résultat est conservé, chaque adresse n'est demandée qu'une fois.
- **Budget** : seules les dépenses saisies dans Budget sont comptées, pas les coûts estimés des activités ni les prix des hôtels.
- **Devises** : le taux de change se saisit à la main pour chaque dépense.
- **Hors ligne** : consultation seulement, dans la version finale, pour les voyages déjà ouverts sur l'appareil. Le fond de carte demande une connexion.

## Organisation du code

```
prisma/            schéma de la base, migrations, voyage de démo
src/app/           pages et exports (CSV, JSON)
src/components/    éléments d'interface (ui/ = shadcn/ui)
src/lib/           règles métier, sans accès à la base
  entities.ts      champs de chaque type d'élément : formulaires, validation, import
  i18n/fr.ts       tous les textes ; copier en en.ts pour traduire
src/server/        lecture, écriture, géocodage
src/proxy.ts       protection par mot de passe
tests/             tests automatiques
```

Technologies : Next.js 16, TypeScript, Prisma 7, SQLite, Tailwind CSS 4, shadcn/ui, Leaflet.

## Alertes de sécurité npm

`npm audit` signale trois alertes liées à un même composant (`effect`) de l'outil en ligne de commande Prisma. Il sert à préparer la base et ne traite aucune donnée de visiteur. **N'exécutez pas `npm audit fix --force`** : cette commande installerait Prisma 8, incompatible avec ce projet. L'alerte disparaîtra avec une prochaine mise à jour.
