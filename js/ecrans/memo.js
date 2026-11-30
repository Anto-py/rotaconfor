import { el, brique, texteRiche } from "../ui.js";

// Panneau du mémo, installé une seule fois par main.js. Il se superpose à l'écran courant sans le toucher.
// Ouverture : bouton, ou événement « memo:ouvrir » émis sur document (écran de fin).
// Fermeture : bouton, croix, Échap, ou changement de route.
// routeCourante() rend la route analysée ; le saboteur ajoute la section des types de fautes.
export function installer({ donnees, bouton, panneau, routeCourante }) {
  bouton.setAttribute("aria-controls", panneau.id);
  bouton.setAttribute("aria-expanded", "false");
  panneau.setAttribute("role", "dialog");
  panneau.setAttribute("aria-labelledby", "memo-titre");

  function contenu() {
    const route = routeCourante();
    const auSaboteur = route?.ecran === "exercice" && route.jeu === "saboteur";
    const briques = donnees.modele?.briques || [];
    const types = donnees.types_fautes || [];

    return [
      el("div", { class: "memo__entete" },
        el("h2", { id: "memo-titre", tabindex: "-1" }, "Mémo"),
        el("button", {
          type: "button", class: "memo__fermer", "aria-label": "Fermer le mémo",
          onclick: () => fermer(),
        }, "✕"),
      ),
      el("section", { class: "memo__section" },
        el("h3", {}, "Les quatre briques"),
        el("div", { class: "memo__briques" },
          briques.map((b) => brique(b.id, b.nom, b.definition)),
        ),
      ),
      auSaboteur && types.length
        ? el("section", { class: "memo__section" },
          el("h3", {}, "Types de fautes"),
          el("dl", { class: "memo__fautes" },
            // flatMap : el() n'aplatit qu'un niveau, une liste de paires [dt, dd] s'afficherait en « [object HTMLElement] ».
            types.flatMap((t) => [
              el("dt", {}, texteRiche(t.type)),
              el("dd", {}, texteRiche(t.exemple)),
            ]),
          ),
        )
        : null,
    ];
  }

  function ouvrir() {
    panneau.replaceChildren(...contenu().filter(Boolean));
    panneau.hidden = false;
    bouton.setAttribute("aria-expanded", "true");
    panneau.querySelector("#memo-titre").focus();
  }

  function fermer({ rendreFocus = true } = {}) {
    if (panneau.hidden) return;
    panneau.hidden = true;
    bouton.setAttribute("aria-expanded", "false");
    if (rendreFocus && !bouton.hidden) bouton.focus();
  }

  bouton.addEventListener("click", () => (panneau.hidden ? ouvrir() : fermer()));
  document.addEventListener("memo:ouvrir", ouvrir);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panneau.hidden) {
      e.preventDefault();
      fermer();
    }
  });
  window.addEventListener("hashchange", () => fermer({ rendreFocus: false }));
}
