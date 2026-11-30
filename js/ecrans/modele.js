import { el, texteRiche } from "../ui.js";

const INITIALES = { role: "R", tache: "T", contexte: "C", format: "F" };

// Écran d'entrée : les quatre briques entrent une à une (CSS, délai par --i), puis s'emboîtent.
// La fin de l'animation d'emboîtement de l'assemblage active « Commencer ».
// Aucune minuterie : si l'on quitte l'écran en cours d'animation, rien ne survit au remplacement du DOM.
export function afficher(conteneur, { donnees }) {
  const modele = donnees.modele || {};
  const briques = modele.briques || [];
  const mouvementReduit = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const commencer = el("button", {
    type: "button", class: "retro-btn", disabled: true,
    onclick: () => { location.hash = "#jeux"; },
  }, "Commencer");

  const passer = el("button", {
    type: "button", class: "retro-btn retro-btn--tertiaire modele__passer",
    onclick: () => etatFinal(true),
  }, "Passer l'animation");

  const cartes = briques.map((b, i) =>
    el("article", { class: `modele-carte modele-carte--${b.id}`, style: `--i: ${i}` },
      el("header", { class: "modele-carte__entete" },
        el("span", { class: "brique__pastille modele-carte__pastille", "aria-hidden": "true" }, INITIALES[b.id] || "?"),
        el("h2", { class: "modele-carte__nom" }, b.nom),
      ),
      el("p", { class: "modele-carte__definition" }, texteRiche(b.definition)),
      el("p", { class: "modele-carte__exemple" }, texteRiche(b.exemple)),
    ),
  );

  const assemblage = el("div", { class: "modele__assemblage" }, cartes);

  const section = el("section", { class: "modele" },
    el("div", { class: "modele__haut" }, passer),
    el("h1", { class: "modele__titre" }, "RoTaConFor"),
    modele.titre ? el("p", { class: "modele__sous-titre" }, texteRiche(modele.titre)) : null,
    assemblage,
    el("div", { class: "modele__bas" }, commencer),
  );

  function etatFinal(parClic) {
    section.classList.remove("est-anime");
    section.classList.add("est-final");
    commencer.disabled = false;
    passer.hidden = true;
    if (parClic) commencer.focus();
  }

  conteneur.replaceChildren(section);

  if (mouvementReduit || cartes.length === 0) {
    etatFinal(false);
    return;
  }
  section.classList.add("est-anime");
  // Sur téléphone, l'assemblage dépasse l'écran : on suit chaque carte au moment où elle entre.
  for (const carte of cartes) {
    carte.addEventListener("animationstart", (e) => {
      if (e.animationName === "modele-entree" && section.classList.contains("est-anime")) {
        carte.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    });
  }
  // L'emboîtement (resserrement de l'écart) est porté par l'assemblage, après l'entrée de la dernière carte.
  assemblage.addEventListener("animationend", (e) => {
    if (e.animationName === "modele-emboitement") etatFinal(false);
  });
}
