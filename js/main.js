import { charger } from "./donnees.js";
import { creerProgression } from "./progression.js";
import { analyser } from "./routeur.js";
import { JEUX } from "./jeux.js";
import { el, message } from "./ui.js";
import { afficherSquelette, afficherErreur } from "./ecrans/chargement.js";

// Écrans disponibles. Un jeu absent de cette table passe par l'écran provisoire.
const ECRANS_EXERCICE = {
  chainon: () => import("./ecrans/chainon.js"),
  detective: () => import("./ecrans/detective.js"),
  saboteur: () => import("./ecrans/saboteur.js"),
};

const ECRAN_FIN = () => import("./ecrans/fin.js");
const ECRAN_MENU = () => import("./ecrans/menu.js");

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

// Écran provisoire tant que l'écran du modèle n'est pas écrit.
function ecranProvisoire(contexte) {
  const { donnees, route } = contexte;
  conteneur.replaceChildren(
    el("section", { class: "carte" },
      el("h1", {}, "Jeux (écran provisoire)"),
      route.message ? message(route.message, "erreur") : null,
      JEUX.map((j) => el("div", {},
        el("h2", {}, `${j.ordre}. ${j.nom}`),
        el("p", {}, (donnees[j.id] || []).map((ex) => [el("a", { href: `#${j.id}/${ex.id}` }, ex.id), " "])),
      )),
    ),
  );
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
    : route.ecran === "jeux" ? ECRAN_MENU
    : null;
  if (charge) {
    const module = await charge();
    module.afficher(conteneur, contexte);
  } else {
    ecranProvisoire(contexte);
  }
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
  window.addEventListener("hashchange", () => router(donnees, progression));
  router(donnees, progression);
}

demarrer();
