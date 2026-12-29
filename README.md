# Assistant Summoners War

Appli personnelle, non officielle et en lecture seule : elle lit mon compte et montre mes monstres et mes runes. Le plan de compte viendra ensuite (voir [SPEC.md](SPEC.md)).

## Installation sur le Mac (une fois)

1. Installer [SWEX](https://github.com/Xzandro/sw-exporter/releases/latest), l'ouvrir. Créer le dossier `Documents/summoners war/Summoners War Exporter Files`, puis le choisir dans les réglages de SWEX (« Files Path » > « Change »). Démarrer le proxy, cliquer sur « Get Cert », importer `ca.pem` dans Trousseaux d'accès (session), puis l'approuver. Fermer SWEX.
2. Facultatif, pour l'envoi automatique : sur GitHub, créer [deux clés à accès limité](https://github.com/settings/personal-access-tokens/new), réservées au dépôt `sw-data`, droit « Contents » : une en lecture et écriture pour le Mac, une en lecture seule pour l'appli.
3. Télécharger ce dépôt (Code > Download ZIP) et ouvrir `mac/Installer.command`. Il copie le plugin dans SWEX et demande la clé d'écriture, si elle existe.
4. Avec les clés : dans l'appli, Réglages, coller la clé de lecture. Sans clé : importer `account.json` avec « Importer un fichier ».

Si macOS bloque un fichier `.command` : Réglages Système > Confidentialité et sécurité > Ouvrir quand même.

## Chaque jour

Fermer le jeu, double-cliquer sur `mac/Mettre à jour mon compte.command`, se connecter au jeu, puis « Récupérer mes informations » dans l'appli. Pour enregistrer les chronos, utiliser `Mesurer mes combats.command`.

Le lanceur remet le réseau comme avant, même après une erreur. Après un arrêt brutal du Mac, il le répare au lancement suivant.

## Développement

`npm ci`, `npm run dev`, `npm test`, `npm run build`. Après une modification du plugin ou de `trim.mjs` : `npm run build:plugin`.
