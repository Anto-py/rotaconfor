import { el } from "../ui.js";

// Squelette affiché pendant le fetch des données.
export function afficherSquelette(conteneur) {
  conteneur.replaceChildren(
    el("div", { class: "squelette", "aria-busy": "true", "aria-label": "Chargement des exercices" },
      el("div", { class: "squelette__bloc squelette__bloc--titre" }),
      el("div", { class: "squelette__bloc" }),
      el("div", { class: "squelette__bloc" }),
      el("div", { class: "squelette__bloc squelette__bloc--court" }),
    ),
  );
}

// Message de cause et de solution ; le détail technique reste replié.
export function afficherErreur(conteneur, erreur) {
  conteneur.replaceChildren(
    el("section", { class: "carte erreur-chargement", role: "alert" },
      el("h1", {}, "Oups"),
      el("p", {}, "Les exercices n'ont pas pu être chargés. Vérifie la connexion, puis recharge la page."),
      el("button", { type: "button", class: "retro-btn", onclick: () => location.reload() }, "Recharger"),
      el("details", { class: "erreur-chargement__detail" },
        el("summary", {}, "Détail pour le formateur"),
        el("p", {}, erreur && erreur.message ? erreur.message : String(erreur)),
      ),
    ),
  );
}
