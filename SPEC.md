# SPEC : assistant Summoners War

Import, Inferath, World Arena, Cairos et conseils en ligne, essayés avec un vrai export. État au 2026-12-29.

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
- Reste à faire : chronos mesurés (`combats.jsonl`), menus du jeu (captures).

## Équipes (`TeamBuilder`, commun à Inferath, World Arena et Cairos)

- Une équipe vient d'une source datée (`src/gamedata/cairos.ts`, `inferath.ts`), relevée à la main. Vitesse « à l'écran d'équipe » : totem de 15 % compris, retiré pour obtenir la vitesse de fiche.
- Ordre de tour : seulement si la source le donne. Chaque monstre est alors plafonné à la vitesse du précédent.
- Priorité des runes : choix de l'appli (estimé), modifiable. DEF pour Icaru et les monstres dont les dégâts dépendent de la DEF, d'après le texte des compétences.
- Échanges (`src/engine/swaps.ts`) : un monstre qui donne une rune à un coéquipier passe avant lui. Affiche qui porte la rune au départ et qui se retrouve avec des emplacements vides.
- Monstres possédés mais pas montés, stockage compris : proposés à part, avec ce qui manque (éveil, étoiles, niveau, deuxième éveil, compétences, runes). Le calcul utilise leurs statistiques du jour.
- Un onglet ouvert reste en mémoire : changer d'onglet ne perd ni calcul ni cases cochées. Fermer l'appli, si.

## World Arena

- Équipement de World Arena seulement (`arenaAccount`). Jamais d'équipe toute faite : cinq choix, rôles couverts, effet d'un bannissement, ordre de tour.
- Rôles déduits des effets SWARFARM, sans la cible ni les conditions (estimé). Aucune statistique de victoire : SWLens et Lucksack interdisent la reprise, et les chiffres de METAMMO viennent de SWLens.
- Coach (`src/engine/coach.ts`, demandé par ugo) : règles écrites à la main, appliquées aux effets des compétences (`public/data/skills.json`). Il dit pourquoi deux monstres vont ensemble, ce que les monstres d'en face font à l'équipe, qui bannir et quoi répondre. Chaque phrase montre la compétence qui la prouve. Limites : ni conditions, ni taux, ni runes adverses ; toujours « estimé ».
- Lexique (`src/gamedata/glossary.ts`) : onglet, et mots soulignés expliqués au survol.
- Équipes proposées (`src/engine/pvp.ts`) : construites autour des favoris, d'après les rôles et les compétences (estimé), plus une équipe rapide reprise d'un guide.
- Liens nommés (`LINKS` dans `src/gamedata/arena.ts`) : duos, monstres qui se gênent, contres. Chaque lien donne les deux compétences en cause. Déduits des textes, donc estimés.
- À revoir après le 2027-01-04 (saison 40) : note de version, listes `CITED`, `LINKS` et `BUILDS`.

## Arène, attaque et défense

- Équipes dans `TEMPLATES` (`src/gamedata/arena.ts`) : par place, le premier choix puis les remplaçants cités par la source, sets, seuils, plan, points faibles, améliorations utiles, version plus facile. Relevées à la main. L'essentiel vient d'un guide d'août 2024 : l'écran le dit. « Leo lent » est composée par l'appli (estimé).
- L'appli remplit chaque équipe avec le compte, calcule le verdict en arrière-plan, puis conseille la première jouable.
- Vitesses (`topSpeed`, `followSpeeds`) : le monstre qui ouvre vise sa meilleure VIT possible avec les runes libres et les sets du guide (runes réservées et verrous exclus), ou sa VIT actuelle si elle est déjà meilleure. Les suivants ont un minimum et un maximum pour jouer juste derrière, totem et leader compris. Aucune source ne donne de VIT minimale pour ouvrir : l'écran le dit. La défense et la World Arena n'ont pas ce réglage.
- En attaque, un monstre de la défense garde ses runes : il passe après les autres, et le verdict compte ses seuils ratés (`options.kept`).
- Aucun taux de victoire : aucune source libre n'en publie.

## Arène dimensionnelle

- Petit guide (`src/ui/DimensionArena.tsx`). Le mode prête monstres et runes : le compte ne sert qu'aux invitations et aux parchemins.
- Dates et règles dans `src/gamedata/dimension-arena.ts`, d'après les notes officielles. À mettre à jour à la main à chaque saison. La bêta 2 finit le 2026-12-31 à 15 h 59 (Paris) ; règles suivantes non publiées.

## Cairos

- Six donjons, étages Abysses difficiles, 15 équipes et 6 variantes. Écartées : Nécropole de mobi.gg (deux Raoq, doublon interdit), vidéos sans équipe lisible.
- Les numéros des dernières équipes de l'export (1901 à 2402) ne sont pas identifiés : non affichés. Une capture d'une dernière équipe avec son donjon suffirait.

## Contenus PvE (`pve.ts` et `pve-*.ts`, relevé du 2026-12-29)

| Contenu | Rythme | Équipes |
|---|---|---|
| Passage des dimensions, runes et Vestiges : Karzhan, Ellunia, Lumel, Khalderun, Sacreon, Inferath | 1 énergie toutes les 15 min, 1 000 au plus | Publiées : Inferath, runes d'Ellunia et de Lumel, Vestiges de Karzhan et de Lumel. Ailleurs, construites |
| Raid dimensionnel | dimension différente chaque semaine | Aucune publiée |
| Donjon de Cairos | aucun | Publiées |
| Tribunal d'ascension : Normal et difficile, Hell (une fiche par étage) | le 15 du mois | Publiées ; Hell valable jusqu'au 15 janvier 2027 |
| Challenge d'ascension : cinq Tours d'attribut, Tour céleste | jamais remis à zéro | Aucune publiée |
| Temple du Chaos (le contenu « une fois par mois ») | une semaine dès le premier dimanche | Aucune lisible |
| Rift des mondes, Raid des mondes | aucun | Publiées, anciennes |

- Sans fiche : Boss des mondes, Rift dimensionnel, Salles, donjons secrets, scénario, donjons d'événement. Contenus de guilde : plus tard.
- Seuils (`needs`) : ceux de la source, avec leur raison. Les vitesses de l'équipe de 16 s à la Crypte sont calculées (« estimé »).
- Un remplaçant cité par un guide donne une variante (`swap`), sans le temps ni les victoires de l'équipe d'origine.
- Équipes d'Ellunia et de Lumel, et une de Karzhan : 2025, avant l'équilibrage du 27 novembre 2026. La liste des monstres touchés n'est publiée qu'en image : non lue.
- Non lu : vidéos YouTube (descriptions inaccessibles), équipes du Temple du Chaos et des Dragons sur Vortex Gaming (noms illisibles).
- À refaire à la main : étages de Hell chaque 15 du mois, dates du Temple du Chaos chaque mois.

## Mises à jour

- `.github/workflows/data.yml` : chaque jour, notes officielles (flux public de Steam) ; le lundi, monstres et compétences (SWARFARM). Tests, puis mise en ligne s'il y a du nouveau. Gratuit.
- L'accueil signale les donjons dont tous les guides datent d'avant le dernier équilibrage.
- Pas automatique : trouver et vérifier de nouvelles équipes, lire le contenu d'un équilibrage. Aucun site d'équipes n'offre d'accès libre ; il faut un relevé à la main.

## Événements

- `scripts/update-events.mjs`, chaque jour : annonces officielles en français (titre, dates, lien), puis Spokland pour les donjons du week-end. `public/data/events.json` garde la date du dernier contrôle, réécrite au moins tous les trois jours ; l'écran prévient après cinq jours sans nouvelle.
- Jusqu'à trois dates : missions, récupération, utilisation des vélins. Une date sans fuseau écrit n'est jamais devinée : l'annonce va dans « Ce qui peut manquer ici ».
- « Heure de chaque serveur » : affichée ainsi. L'événement ne disparaît que quand la date est passée sur tous les serveurs.
- Spokland n'écrit pas toujours le fuseau : une fin à 23:59 est à l'heure du serveur, à 06:59 à l'heure de Californie (comparé aux mêmes annonces officielles le 2026-12-29). Autre heure : jour seulement.
- Écrits à la main dans `src/gamedata/events.ts` : gestes conseillés (`GUIDE`) et dates cachées dans les notes de version (`BY_HAND`). Un nouvel événement sans fiche a un conseil général.
- Calculés : Temple du Chaos (premier dimanche au samedi, Com2uS v9.4.1), Tribunal d'ascension (le 15, heure pas publiée).
- Création de la rune ancienne : date donnée par la presse coréenne, sans heure. L'annonce officielle la remplacera dès qu'elle sera relevée.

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

Comparer 10 monstres au jeu, mesurer 30 combats par équipe, puis arène, guilde et siège.
