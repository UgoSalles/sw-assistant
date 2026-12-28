# SPEC : assistant Summoners War

Étape en cours : 2 (import et consultation). État au 2026-12-28.

## Décisions

- Transfert : dépôt GitHub privé `sw-data` (choix d'ugo). Import manuel toujours possible.
- Le Mac écrit `account.json` (export allégé) et `combats.jsonl` (chronos). L'appli ne lit que `account.json` pour l'instant.
- Allègement par liste blanche : ni pseudo, ni identifiant de joueur, ni amis, ni session. Les noms des rubriques de l'export sont gardés, sans leur contenu, pour repérer présélections et reliques.
- L'appli garde les dix derniers exports sur chaque appareil.

## Règles du jeu

- Vérifié (Com2uS, v9.2.0) : une rune peut servir dans plusieurs présélections ; interdit entre deux défenses de siège.
- Vérifié (Com2uS, v9.1.6) : aucun monstre 4★ de naissance à Inferath.
- À confirmer dans le jeu : partage entre défenses d'arène, de siège et de guerre de guilde.

## À vérifier avec le premier vrai export

- [ ] Noms des champs supposés (`tests/fixture.ts`), surtout World Arena.
- [ ] Statistiques de 10 monstres identiques au jeu : arrondis, bonus de sets, artéfacts.
- [ ] Règles des sets Intangible et Immemorial ; reliques.
- [ ] Numéro du donjon et temps d'un combat d'Inferath.

## À vérifier sur le Mac

- [ ] Le lanceur n'a tourné que sur une simulation : `networksetup` peut demander un mot de passe.
- [ ] Le nom de l'application du jeu pour l'ouvrir seul.
- [ ] Essayer un réglage de proxy automatique (PAC) limité aux serveurs du jeu, qui éviterait de changer le réseau.

## Étapes suivantes

3. Inferath de bout en bout. 4. World Arena. 5. Cairos, arène, guilde. 6. Mises à jour automatiques et alertes.
