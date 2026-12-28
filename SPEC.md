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
- [x] Le jeu s'ouvre par son identifiant `com.com2us.smon.normal.freefull.apple.kr.ios.universal` (relevé sur le Mac, ouverture par le lanceur pas encore essayée).
- [ ] Le certificat approuvé pour SSL seulement suffit au jeu (l'aide de SWEX dit « tout approuver »).
- [ ] Essayer un réglage de proxy automatique (PAC) limité aux serveurs du jeu, qui éviterait de changer le réseau.

## SWEX 1.1.0 sur macOS

- Non validé par Apple : à autoriser une fois dans Confidentialité et sécurité. Comparer d'abord l'empreinte SHA-256 du `.dmg` à celle de la page officielle.
- « Start Proxy » crée le certificat, « Get Cert » le copie dans `~/Desktop/Summoners War Exporter Files/cert/ca.pem` (nom : NodeMITMProxyCA, valable un an).
- D'après son code, SWEX ne déchiffre que les serveurs `lb.qpyou.cn` ; les autres connexions HTTPS passent sans être lues.

## Étapes suivantes

3. Inferath de bout en bout. 4. World Arena. 5. Cairos, arène, guilde. 6. Mises à jour automatiques et alertes.
