import { readAccount } from '../import/account';
import type { Settings } from './db';

/** Lit le dernier export dans le dépôt privé, avec une clé limitée à la lecture. */
export const fetchAccount = async ({ repo, token }: Pick<Settings, 'repo' | 'token'>) => {
  let res: Response;
  try {
    res = await fetch(`https://api.github.com/repos/${repo}/contents/account.json`, {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github.raw+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28' },
    });
  } catch {
    throw new Error('GitHub est injoignable. Tes dernières données restent affichées.');
  }
  if (res.status === 401) throw new Error('GitHub refuse la clé : elle a peut-être expiré. Remplace-la dans Réglages.');
  if (res.status === 403 || res.status === 429) throw new Error("GitHub refuse l'accès : vérifie les droits de la clé, ou réessaie dans quelques minutes.");
  if (res.status === 404) throw new Error("Aucun export trouvé : vérifie le nom du dépôt, les droits de la clé, et que le Mac a déjà envoyé un export.");
  if (!res.ok) throw new Error(`GitHub a répondu avec l'erreur ${res.status}.`);
  return readAccount(await res.text(), new Date().toISOString());
};
