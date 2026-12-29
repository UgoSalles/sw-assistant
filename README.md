# Assistant Summoners War

Appli personnelle, non officielle et en lecture seule : elle lit mon compte et montre mes monstres, mes équipes et les runes à échanger (voir [SPEC.md](SPEC.md)).

En ligne : https://ugosalles.github.io/sw-assistant/

## Installation sur le Mac (une fois)

1. Installer [SWEX](https://github.com/Xzandro/sw-exporter/releases/latest), l'ouvrir, démarrer le proxy, cliquer sur « Get Cert », importer `ca.pem` dans Trousseaux d'accès (session), puis l'approuver. Fermer SWEX.
2. Dans le Terminal :

```
cd ~/Documents/"summoners war"
git clone https://github.com/UgoSalles/sw-assistant.git
sw-assistant/mac/construire.sh
```

« Assistant Summoners War » apparaît dans Applications. L'appli est construite sur le Mac, donc macOS ne la bloque pas.

3. Facultatif, pour envoyer l'export à l'iPhone : créer [deux clés à accès limité](https://github.com/settings/personal-access-tokens/new), réservées au dépôt `sw-data`, droit « Contents ». Celle en lecture et écriture va dans `mac/Ajouter ma clé GitHub.command`, celle en lecture seule dans les Réglages de l'appli, sur l'iPhone.

## Chaque jour

Fermer le jeu, ouvrir l'appli, cliquer sur « Mettre à jour mon compte », puis se connecter au jeu. L'appli reste à l'écoute (écrans ouverts, combats) jusqu'à « Terminer » ou la fermeture du jeu.

Le réseau est remis comme avant, même après une erreur. Après un arrêt brutal du Mac, il est réparé au lancement suivant.

## Développement

`npm ci`, `npm run dev`, `npm test`, `npm run build`. Après une modification du plugin ou de `trim.mjs` : `npm run build:plugin`.
