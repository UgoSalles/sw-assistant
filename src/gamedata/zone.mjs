/** « 2026-12-31T15:59 » à l'heure d'une ville, en temps universel. Commun à l'appli et au relevé.
 * @param {string} local @param {string} zone */
export const toUtc = (local, zone) => {
  const wall = Date.parse(`${local}:00Z`);
  /** @param {number} at */
  const offset = (at) => Date.parse(`${new Date(at).toLocaleString('sv-SE', { timeZone: zone }).replace(' ', 'T')}Z`) - at;
  return new Date(wall - offset(wall - offset(wall))).toISOString();
};
