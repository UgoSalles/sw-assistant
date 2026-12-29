import { useState } from 'react';
import { GLOSSARY } from '../gamedata/glossary';

export const Glossary = () => {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const found = Object.entries(GLOSSARY).filter(([word, e]) => `${word} ${e.also ?? ''} ${e.text}`.toLowerCase().includes(query));
  return (
    <>
      <h1>Lexique</h1>
      <div className="toolbar"><input type="search" placeholder="Chercher un mot, en français ou en anglais" aria-label="Chercher un mot" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      {found.length === 0 && <p className="empty">Mot absent du lexique.</p>}
      {[...new Set(found.map(([, e]) => e.group))].map((group) => (
        <section key={group}>
          <h2>{group}</h2>
          <dl className="glossary">
            {found.filter(([, e]) => e.group === group).map(([word, e]) => <div key={word}><dt>{word}{e.also && <small> {e.also}</small>}</dt><dd>{e.text}</dd></div>)}
          </dl>
        </section>
      ))}
      <p className="hint">Valeurs des effets : SWARFARM, relevées le 29 décembre 2026. Le mot français peut différer un peu de celui de ton jeu : dis-le-moi si c’est le cas.</p>
    </>
  );
};
