import { bilan } from "../score.js";
import { JEUX } from "../jeux.js";
import { el, message, confirmer } from "../ui.js";

const LIBELLE_MEDAILLE = { or: "Médaille d'or", argent: "Médaille d'argent", bronze: "Médaille de bronze" };

// Affiche l'écran du menu des jeux.
export function afficher(conteneur, contexte) {
  const { donnees, progression, route } = contexte;
  conteneur.replaceChildren();
  const section = el("section", { class: "ecran-menu" });
  conteneur.append(section);

  section.append(el("h1", {}, "Trois jeux pour apprendre à prompter"));

  if (route && route.message) {
    section.append(message(route.message, "erreur"));
  }

  const reponses = progression.lire().reponses;

  // Calcul de l'état de chaque jeu
  const etats = JEUX.map((jeu) => {
    const exercices = Array.isArray(donnees[jeu.id]) ? donnees[jeu.id] : [];
    const total = exercices.length;
    const b = bilan(jeu.id, exercices, reponses);
    const faits = total - b.restants;
    const etat = faits === 0 ? "pas-commence" : b.restants === 0 ? "termine" : "en-cours";
    return { jeu, exercices, total, b, faits, etat };
  });

  const tousTermines = etats.length > 0 && etats.every((e) => e.etat === "termine");
  if (tousTermines) {
    section.append(message("Parcours complet : tu as joué les trois jeux.", "info"));
  }

  const conseille = etats.find((e) => e.etat !== "termine") || null;

  const liste = el("ol", { class: "cartes-jeux" });
  for (const info of etats) {
    liste.append(carte(info, info === conseille));
  }
  section.append(liste);

  section.append(pied(progression));
}

function carte(info, estConseille) {
  const { jeu, exercices, total, b, faits, etat } = info;

  const destination = etat === "termine"
    ? `#${jeu.id}/fin`
    : `#${jeu.id}/${b.premierNonRepondu}`;

  const classes = ["carte-jeu"];
  if (estConseille) classes.push("est-conseille");

  const attrs = {
    class: classes.join(" "),
    href: destination,
    "data-etat": etat,
  };

  const enfants = [
    el("span", { class: "carte-jeu__numero", "aria-hidden": "true" }, String(jeu.ordre)),
    el("span", { class: "carte-jeu__verbe" }, jeu.verbe),
    el("h2", { class: "carte-jeu__nom" }, jeu.nom),
  ];

  if (estConseille) {
    enfants.push(el("span", { class: "carte-jeu__conseil" }, "À jouer maintenant"));
  }

  enfants.push(zoneEtat(info));

  return el("li", {}, el("a", attrs, enfants));
}

function zoneEtat({ total, b, faits, etat }) {
  if (etat === "pas-commence") {
    const mot = total > 1 ? "exercices" : "exercice";
    return el("div", { class: "carte-jeu__etat" }, `${total} ${mot}`);
  }

  if (etat === "en-cours") {
    const pourcentage = total === 0 ? 0 : Math.round((faits * 100) / total);
    const remplissage = el("div", { class: "barre__remplissage" });
    remplissage.style.width = pourcentage + "%";
    const barre = el("div", {
      class: "barre",
      role: "progressbar",
      "aria-valuemin": "0",
      "aria-valuemax": String(total),
      "aria-valuenow": String(faits),
      "aria-label": `Progression : ${faits} sur ${total}`,
    }, remplissage);
    return el("div", { class: "carte-jeu__etat" },
      el("span", {}, `${faits} sur ${total}`),
      barre,
    );
  }

  // terminé
  if (b.medaille) {
    const m = b.medaille;
    return el("div", { class: "carte-jeu__etat" },
      el("div", { class: "medaille medaille--" + m, "aria-hidden": "true" }),
      el("span", {}, LIBELLE_MEDAILLE[m]),
    );
  }
  return el("div", { class: "carte-jeu__etat" }, "Terminé");
}

function pied(progression) {
  const bouton = el("button", {
    type: "button",
    class: "retro-btn retro-btn--secondaire",
    onclick: async () => {
      const ok = await confirmer(
        "Effacer toute la progression et recommencer comme un nouveau joueur ?",
        { libelleConfirmer: "Tout effacer" },
      );
      if (!ok) return;
      progression.effacerTout();
      location.hash = "#modele";
    },
  }, "Nouveau joueur");

  return el("div", { class: "actions pied-menu" },
    el("a", { class: "retro-btn retro-btn--tertiaire", href: "#modele" }, "Revoir le modèle"),
    bouton,
  );
}
