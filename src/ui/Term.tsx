import { GLOSSARY } from '../gamedata/glossary';

/** Mot du jeu, expliqué au survol, au clic ou au clavier. */
export const Term = ({ word, children }: { word: string; children?: string }) => {
  const entry = GLOSSARY[word];
  if (!entry) return <>{children ?? word}</>;
  return <span className="term" tabIndex={0}>{children ?? word}<span className="tip" role="tooltip"><b>{word}</b>{entry.also && <i>{entry.also}</i>}{entry.text}</span></span>;
};

/** Texte où [[mot]] ou [[mot|forme affichée]] renvoie au lexique. */
export const Rich = ({ text }: { text: string }) => (
  <>{text.split(/\[\[(.+?)\]\]/).map((part, i) => {
    if (i % 2 === 0) return part;
    const [word, shown] = part.split('|');
    return <Term key={i} word={word!}>{shown ?? word!}</Term>;
  })}</>
);
