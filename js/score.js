import { BRIQUES } from "./jeux.js";

export const MAX = { chainon: 2, detective: 5, saboteur: 5 };

export function pointsChainon(exercice, { brique, extrait }) {
  let points = 0;
  if (brique === exercice.brique_manquante) points += 1;
  const item = exercice.extraits[extrait];
  if (item && item.juste) points += 1;
  return points;
}

export function pointsDetective({ cases, bonus }) {
  let points = cases.filter((c) => c === true).length;
  if (bonus) points += 1;
  return points;
}

export function pointsSaboteur(exercice, { designe, cochees }) {
  let points = 0;
  if (designe === exercice.sabote) points += 1;
  for (const brique of BRIQUES) {
    const cochee = cochees.includes(brique);
    if (cochee === exercice.verdicts[brique].fautive) points += 1;
  }
  return points;
}

export function medaille(pourcentage) {
  if (pourcentage >= 90) return "or";
  if (pourcentage >= 70) return "argent";
  if (pourcentage >= 50) return "bronze";
  return null;
}

export function bilan(idJeu, exercices, reponses) {
  const maxParExercice = MAX[idJeu];
  const lignes = [];
  let total = 0;
  let restants = 0;
  let premierNonRepondu = null;
  for (const ex of exercices) {
    const reponse = reponses ? reponses[ex.id] : undefined;
    const repondu = reponse && typeof reponse === "object" && Object.prototype.hasOwnProperty.call(reponse, "points");
    if (repondu) {
      lignes.push({ exercice: ex.id, points: reponse.points, max: maxParExercice });
      total += reponse.points;
    } else {
      lignes.push({ exercice: ex.id, points: null, max: maxParExercice });
      restants += 1;
      if (premierNonRepondu === null) premierNonRepondu = ex.id;
    }
  }
  const max = maxParExercice * exercices.length;
  const pourcentage = max === 0 ? 0 : Math.round((total * 100) / max);
  return {
    jeu: idJeu,
    lignes,
    total,
    max,
    pourcentage,
    medaille: medaille(pourcentage),
    restants,
    premierNonRepondu,
  };
}
