export const BRIQUES = ["role", "tache", "contexte", "format"];

export const JEUX = [
  { id: "chainon", ordre: 1, nom: "Le chaînon manquant", verbe: "Reconnaître" },
  { id: "detective", ordre: 2, nom: "Le détective", verbe: "Reconstituer" },
  { id: "saboteur", ordre: 3, nom: "Le saboteur", verbe: "Juger" },
];

export function jeu(id) {
  return JEUX.find((j) => j.id === id);
}

export function jeuSuivant(id) {
  const courant = jeu(id);
  if (!courant) return null;
  const suivant = JEUX.find((j) => j.ordre === courant.ordre + 1);
  return suivant || null;
}
