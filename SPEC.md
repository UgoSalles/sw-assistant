# SPEC : assistant Summoners War

Étapes en cours : 2 (import, en attente d'un vrai export) et 3 (Inferath, codée et testée sur un compte inventé). État au 2026-12-29.

## Décisions

- Transfert : dépôt GitHub privé `sw-data` (choix d'ugo). Import manuel toujours possible.
- Sans clé GitHub, tout reste sur le Mac. Le Mac écrit `account.json` (export allégé) et `combats.jsonl` (chronos). L'appli ne lit que `account.json` pour l'instant.
- Allègement par liste blanche : ni pseudo, ni identifiant de joueur, ni amis, ni session. Les noms des rubriques de l'export sont gardés, sans leur contenu, pour repérer présélections et reliques.
- L'appli garde les dix derniers exports sur chaque appareil.

## Règles du jeu

- Vérifié (Com2uS, v9.2.0) : une rune peut servir dans plusieurs présélections ; interdit entre deux défenses de siège.
- Vérifié (Com2uS, v9.1.6) : aucun monstre 4★ de naissance à Inferath.
- À confirmer dans le jeu : partage entre défenses d'arène, de siège et de guerre de guilde.

## À vérifier avec le premier vrai export

- [ ] Noms des champs supposés (`tests/fixture.ts`), surtout World Arena.
- [ ] Statistiques de 10 monstres identiques au jeu : arrondis, bonus de sets, artéfacts.
- [x] Champs lus dans un vrai export le 2026-12-29 : monstres, stockage (`building_master_id` 25 et `unit_storage_normal_list`), qualité d'origine (`extra`), artéfacts, reliques, decks, dernières équipes (`deck_recent_list`).
- [ ] Effets des reliques : codes déduits de l'export et de gacha.gg, à comparer au jeu. Leur bonus n'est pas dans les statistiques.
- [x] Intangible (code 25) complète un seul set. Immemorial : meules et gemmes (code 99), pas un set.
- [ ] Numéro du donjon et temps d'un combat d'Inferath.

## À vérifier sur le Mac

- [ ] Le lanceur n'a tourné que sur une simulation : `networksetup` peut demander un mot de passe.
- [x] Le jeu s'ouvre par son identifiant `com.com2us.smon.normal.freefull.apple.kr.ios.universal` (relevé sur le Mac, ouverture par le lanceur pas encore essayée).
- [ ] Le certificat approuvé pour SSL seulement suffit au jeu (l'aide de SWEX dit « tout approuver »).
- [ ] Essayer un réglage de proxy automatique (PAC) limité aux serveurs du jeu, qui éviterait de changer le réseau.

## Écrans Monstres et Runes

- Ordre du jeu : Eau, Feu, Vent, Lumière, Ténèbres, puis étoiles et niveau. L'île et le stockage sont séparés ; la recherche regarde partout.
- Fiche : équipement autour du monstre, détail au survol, au clic ou au clavier, équipement World Arena à part.
- Miniatures et symboles de sets : dessins de Com2uS, affichés depuis SWARFARM et jamais copiés dans ce dépôt. Aucune autorisation écrite trouvée. Hors connexion, une initiale les remplace.
- Les champs ajoutés à l'export sont facultatifs : les anciens exports restent lisibles.

## Inferath

- Référence : Fran, Frodo, Raoq, Icaru, « moins de 80 s » en automatique (description de la vidéo de KasperxP, 2026-03-15 ; ni sets, ni statistiques, ni nombre de combats). Les autres vidéos trouvées ne nomment pas leur équipe dans leur texte. Une vidéo ne peut pas être regardée par Claude : une capture des runes de l'auteur aiderait.
- Remplaçants : classés par effets de compétences communs (SWARFARM), confiance « estimé ». Ni puissance, ni conditions, ni recharge comparées.
- Optimiseur (`src/engine/optimizer.ts`, dans un Web Worker) : l'équipe se sert dans l'ordre dégâts, vitesse, survie. Il respecte d'abord les seuils, puis l'objectif. Bon résultat, pas toujours le meilleur possible. Par défaut : set de 4 et vitesse actuels du monstre.
- Toutes les runes du compte sont utilisables, même portées par un autre monstre (présélections, v9.2.0), sauf celles des monstres verrouillés. Les runes Intangible ne sont pas encore utilisées par l'optimiseur.
- Reste à faire : ordre de tour, chronos mesurés (`combats.jsonl`), menus du jeu (captures), niveau et étoiles visés, runes à améliorer.

## Appli Mac

- `mac/app/main.swift` : une fenêtre sur le site en ligne, plus les boutons de mise à jour et de mesure, qui lancent `maj.sh`. À la fin, l'export est importé tout seul par `window.importAccount`.
- Construite sur le Mac par `mac/construire.sh`, signature locale : pas de compte développeur payant. Après une reconstruction, macOS peut redemander l'accès à Documents.
- Ses données sont séparées de celles de Safari ou Chrome.
- Le site est mis à jour en ligne ; reconstruire seulement si `mac/` change.

## SWEX 1.1.0 sur macOS

- Non validé par Apple : à autoriser une fois dans Confidentialité et sécurité. Comparer d'abord l'empreinte SHA-256 du `.dmg` à celle de la page officielle.
- « Start Proxy » crée le certificat, « Get Cert » le copie dans `cert/ca.pem` du dossier de SWEX (nom : NodeMITMProxyCA, valable un an).
- Rien sur le Bureau (choix d'ugo). SWEX garde son dossier dans `~/Library/Application Support/Summoners War Exporter/storage/Config.json` (réglage « Files Path » > « Change ») et le recrée à chaque ouverture. `maj.sh` remplace le Bureau par `~/Documents/summoners war/Summoners War Exporter Files`, SWEX fermé, et garde l'ancien réglage dans `Config.json.avant`. Un autre dossier choisi par ugo est respecté.
- `account.json` et `combats.jsonl` vont dans ce dossier. L'état du lanceur reste dans `~/Library/Application Support/sw-assistant`.
- À vérifier sur le Mac : macOS peut demander d'autoriser l'appli à accéder à Documents. Si Documents est synchronisé avec iCloud, l'export le sera aussi.
- D'après son code, SWEX ne déchiffre que les serveurs `lb.qpyou.cn` ; les autres connexions HTTPS passent sans être lues.

## Étapes suivantes

3. Finir Inferath avec le vrai compte. 4. World Arena. 5. Cairos, arène, guilde. 6. Mises à jour automatiques et alertes.
