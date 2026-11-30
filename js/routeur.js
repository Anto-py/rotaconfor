import { jeu as trouverJeu } from "./jeux.js";

export function analyser(hash, donnees) {
  const h = (hash || "").replace(/^#/, "");
  if (h === "") return { ecran: null };
  if (h === "modele") return { ecran: "modele" };
  if (h === "jeux") return { ecran: "jeux" };

  const morceaux = h.split("/");
  if (morceaux.length === 2) {
    const [idJeu, cible] = morceaux;
    const known = trouverJeu(idJeu);
    if (known && donnees && Array.isArray(donnees[idJeu])) {
      if (cible === "fin") return { ecran: "fin", jeu: idJeu };
      const trouve = donnees[idJeu].some((ex) => ex && ex.id === cible);
      if (trouve) return { ecran: "exercice", jeu: idJeu, exercice: cible };
    }
  }
  return { ecran: "jeux", message: "Cet exercice n'existe pas" };
}

export function construire(route) {
  if (!route) return "#";
  switch (route.ecran) {
    case "modele":
      return "#modele";
    case "jeux":
      return "#jeux";
    case "fin":
      return "#" + route.jeu + "/fin";
    case "exercice":
      return "#" + route.jeu + "/" + route.exercice;
    default:
      return "#";
  }
}
