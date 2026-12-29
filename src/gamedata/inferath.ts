import type { Unit } from '../import/account';
import type { Bestiary } from './monsters';
import type { Source, Team } from './teams';

export const INFERATH = {
  gameVersion: '9.1.6',
  checkedAt: '2026-12-29',
  rules: { label: 'Note officielle 9.1.6', url: 'https://summonerswar.spokland.com/game/update/v9.1.6_update_notice-2026-03-11', date: '2026-03-11', confidence: 'guide' } satisfies Source,
  team: {
    id: 'inferath-5',
    title: 'Inferath, niveau 5',
    time: 'Moins de 80 s annoncées, en automatique',
    note: 'La vidéo ne donne ni sets ni statistiques : au départ, chaque monstre garde son set et sa vitesse.',
    source: { label: 'Vidéo de KasperxP', url: 'https://www.youtube.com/watch?v=MFUqNpcfkEY', date: '2026-03-15', confidence: 'guide' },
    // Ordre de priorité pour les runes (choix de l'appli) : les dégâts d'abord.
    members: [
      { name: 'Raoq', element: 'Fire', master: 11032, goal: 'damage' },
      { name: 'Icaru', element: 'Water', master: 11031, goal: 'damage' },
      { name: 'Frodo', element: 'Water', master: 34311, goal: 'speed', origin: 'Collaboration Le Seigneur des Anneaux, janvier 2026 : vérifie dans le jeu si on peut encore l’obtenir.' },
      { name: 'Fran', element: 'Light', master: 19114, goal: 'tank' },
    ],
  } satisfies Team as Team,
  fourth: {
    names: ['Aragorn', 'Ciri', 'Taor', 'Sigmarus'],
    source: { label: 'Vidéo de Seiishizo', url: 'https://www.youtube.com/watch?v=7UKe9KNJDEI', date: '2026-03-11', confidence: 'guide' } satisfies Source,
  },
};

/** Aucun monstre 4★ de naissance. Un monstre inconnu est refusé, faute de pouvoir vérifier. */
export const allowedInInferath = (unit: Unit, bestiary: Bestiary) => {
  const { natural } = bestiary(unit.master);
  return natural !== null && natural !== 4;
};
