import { charger } from "./donnees.js";
import { creerProgression } from "./progression.js";
import { analyser } from "./routeur.js";
import { afficherSquelette, afficherErreur } from "./ecrans/chargement.js";
import { installer as installerMemo } from "./ecrans/memo.js";

const ECRANS_EXERCICE = {
  chainon: () => import("./ecrans/chainon.js"),
  detective: () => import("./ecrans/detective.js"),
  saboteur: () => import("./ecrans/saboteur.js"),
};

const ECRAN_FIN = () => import("./ecrans/fin.js");
const ECRAN_MENU = () => import("./ecrans/menu.js");
const ECRAN_MODELE = () => import("./ecrans/modele.js");

const conteneur = document.getElementById("ecran");
const PUBLIC_DEFAUT = "educateurs_cesa";
let routePrecedente = null;

function idPublic() {
  const brut = new URLSearchParams(location.search).get("public");
  return brut && /^[a-z0-9_]+$/.test(brut) ? brut : PUBLIC_DEFAUT;
}

// Lire window.localStorage peut lever une erreur (stockage bloqué) : null active le repli en mémoire.
function stockageDisponible() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

async function router(donnees, progression) {
  const route = analyser(location.hash, donnees);
  if (route.ecran === null) {
    location.replace(progression.existe() ? "#jeux" : "#modele");
    return;
  }
  const contexte = { donnees, progression, route, routePrecedente };
  routePrecedente = route;
  document.getElementById("bouton-memo").hidden = route.ecran !== "exercice" && route.ecran !== "fin";
  const charge = route.ecran === "exercice" ? ECRANS_EXERCICE[route.jeu]
    : route.ecran === "fin" ? ECRAN_FIN
    : route.ecran === "modele" ? ECRAN_MODELE
    : ECRAN_MENU;
  const module = await charge();
  module.afficher(conteneur, contexte);
  window.scrollTo(0, 0);
  conteneur.focus({ preventScroll: true });
}

async function demarrer() {
  afficherSquelette(conteneur);
  const id = idPublic();
  let donnees;
  try {
    donnees = await charger(id);
  } catch (erreur) {
    afficherErreur(conteneur, erreur);
    return;
  }
  const progression = creerProgression(id, stockageDisponible());
  progression.purgerSiExpiree();
  installerMemo({
    donnees,
    bouton: document.getElementById("bouton-memo"),
    panneau: document.getElementById("memo"),
    // Après chaque routage, routePrecedente vaut la route affichée.
    routeCourante: () => routePrecedente,
  });
  window.addEventListener("hashchange", () => router(donnees, progression));
  router(donnees, progression);
}

demarrer();
