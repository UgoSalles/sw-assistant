# Règles du projet

- Répondre et écrire l'interface en français, simplement. Lire `SPEC.md` avant de changer un comportement, et le tenir à jour.
- Ce dépôt est public : jamais d'export de compte, de capture personnelle ni de clé. Les tests utilisent un compte inventé (`tests/fixture.ts`).
- Ne jamais inventer une équipe, un chrono, un taux ou un effet de compétence. Toute recommandation porte une source, une date et une confiance : mesuré, guide ou estimé.
- Lecture seule : aucune action dans le jeu.
- Ne pas aspirer SWLens (accord écrit exigé), SWGT (robots.txt) ni SW-TT (extraction abusive interdite).
- Aucun service payant ni fonction ajoutée sans l'accord d'ugo.
- Dexie : ajouter une version au schéma, ne jamais effacer `snapshots`, `settings`, `locks`, `notes` ni `battles`.

## Où est quoi

- `src/import` : lecture et allègement de l'export (`trim.mjs` est aussi compilé dans le plugin), différences.
- `src/gamedata` : monstres, sets, codes de statistiques. `src/engine` : calculs purs. `src/worker` : calculs longs. `src/storage` : base locale et GitHub. `src/ui` : écrans.
- Contenus et équipes publiées : format `src/gamedata/content.ts` et `teams.ts`, fiches dans `pve.ts`, `pve-toa.ts`, `pve-dimensions.ts`, `cairos.ts`, `inferath.ts`, `arena.ts`. Choix de l'équipe conseillée : `src/engine/plan.ts`, verdict avec ses vraies runes : `verdict.ts`. Écran commun : `src/ui/TeamBuilder.tsx`. PvP : `src/engine/pvp.ts`, `coach.ts`, écrans `Pvp.tsx`, `Arena.tsx`, `ArenaTeams.tsx`, `DimensionArena.tsx`. Conseils : `src/engine/advice.ts`.
- Règles de runes (choix d'ugo) : la World Arena a son équipement à part ; les runes de la défense d'arène ne sont jamais proposées ailleurs (`state.ts`) ; partage permis entre contenus PvE. Pas de bouton « C'est fait » : l'export suivant dit ce qu'il a posé.
- Noms français du jeu : Tribunal d'ascension, Challenge d'ascension, Passage des dimensions, Rift des mondes, Temple du Chaos, Arène dimensionnelle.
- `.github/workflows/data.yml` : relève chaque jour les notes officielles et les événements (`public/data/events.json`), le lundi les monstres.
- `mac/plugin` : source du plugin. `mac/sw-assistant-sync.js` est généré par `npm run build:plugin`, à valider avec sa source.
- `mac/app` : appli Mac et `maj.sh`, qui doit marcher avec le bash 3.2 de macOS. `mac/construire.sh` la construit.
- `.github/workflows/mac.yml` : construit et ouvre l'appli sur un Mac de GitHub, avec de faux outils.

## Vérifier

`npx tsc --noEmit`, `npm test`, `npm run build`.
