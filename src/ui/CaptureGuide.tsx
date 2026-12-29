import { useCapture } from './capture';

const DUNGEON = 'https://swarfarm.com/static/herders/images/dungeons/';
/** Mêmes noms que dans mac/plugin/screens.mjs. */
const SCREENS: { id: string; name: string; gives: string; icon?: string }[] = [
  { id: 'tribunal', name: 'Tribunal d’ascension', gives: 'tes étages' },
  { id: 'cairos', name: 'Donjon de Cairos', gives: 'tes meilleurs temps', icon: 'giant_water' },
  { id: 'rift', name: 'Rift des mondes', gives: 'tes meilleurs temps', icon: 'rift_raid' },
  { id: 'dimension', name: 'Passage des dimensions', gives: 'tes étages' },
  { id: 'temple', name: 'Temple du Chaos', gives: 'ton avancée' },
  { id: 'dimension-arena', name: 'Arène dimensionnelle', gives: 'ta saison' },
  { id: 'world-arena', name: 'Arène World', gives: 'ta saison' },
];

/** Pendant la mise à jour : les écrans du jeu à ouvrir, cochés dès que le jeu les envoie. */
export const CaptureGuide = () => {
  const { on, seen } = useCapture();
  if (!on) return null;
  return (
    <section className="capture" aria-live="polite">
      <h2>Ouvre ces écrans dans le jeu <small>{SCREENS.filter((s) => seen.includes(s.id)).length} sur {SCREENS.length}</small></h2>
      <ul>
        {SCREENS.map((s) => {
          const done = seen.includes(s.id);
          return (
            <li key={s.id} className={done ? 'done' : undefined}>
              <span className="tick" aria-hidden="true">{done ? '✓' : s.icon ? <img src={`${DUNGEON}${s.icon}.png`} alt="" width={40} height={40} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} /> : ''}</span>
              <span><b>{s.name}</b><small>{done ? 'reçu' : s.gives}</small></span>
            </li>
          );
        })}
      </ul>
      <p className="hint">Tes combats sont notés aussi. Un écran ouvert qui ne se coche pas ? Passe au suivant. À la fin, ferme le jeu ou clique sur <b>Terminer</b>, en haut.</p>
    </section>
  );
};
