import { bilan } from "../score.js";
import { jeu, jeuSuivant } from "../jeux.js";
import { el, message, confirmer } from "../ui.js";

const LIBELLE_MEDAILLE = { or: "Médaille d'or", argent: "Médaille d'argent", bronze: "Médaille de bronze" };

// Affiche l'écran de fin pour le jeu indiqué par la route.
export function afficher(conteneur, contexte) {
  const { donnees, progression, route, routePrecedente } = contexte;
  conteneur.replaceChildren();
  const section = el("section", { class: "ecran-fin" });
  conteneur.append(section);

  const exercices = donnees[route.jeu];
  if (!Array.isArray(exercices) || exercices.length === 0) {
    section.append(
      message("Ce jeu n'existe pas", "erreur"),
      el("div", { class: "actions" }, el("a", { class: "retro-btn retro-btn--tertiaire", href: "#jeux" }, "Menu")),
    );
    return;
  }

  const infos = jeu(route.jeu);
  const nomJeu = infos ? infos.nom : route.jeu;
  const resultat = bilan(route.jeu, exercices, progression.lire().reponses);

  section.append(el("h1", {}, `Bilan : ${nomJeu}`));

  if (resultat.restants === 0 && resultat.medaille !== null) {
    section.append(podium(resultat.medaille, route, routePrecedente, exercices));
  } else if (resultat.restants === 0) {
    section.append(encouragement());
  } else {
    const n = resultat.restants;
    section.append(
      message(`Il reste ${n} ${n > 1 ? "exercices" : "exercice"}.`, "info"),
      el("div", { class: "actions" },
        el("a", { class: "retro-btn", href: `#${route.jeu}/${resultat.premierNonRepondu}` }, "Reprendre"),
      ),
    );
  }

  section.append(tableau(route.jeu, exercices, resultat));

  section.append(actions(route.jeu, nomJeu, exercices, donnees, progression));
}

function podium(medaille, route, routePrecedente, exercices) {
  const libelle = LIBELLE_MEDAILLE[medaille];
  const rangMedaille = { or: 1, argent: 2, bronze: 3 }[medaille];

  const dernier = exercices[exercices.length - 1];
  const animee =
    routePrecedente &&
    routePrecedente.ecran === "exercice" &&
    routePrecedente.jeu === route.jeu &&
    routePrecedente.exercice === dernier.id;

  const classes = ["podium"];
  if (animee) classes.push("podium--anime");

  function marche(rang) {
    const bloc = el("div", { class: `podium__marche__bloc` });
    if (rang === rangMedaille) {
      bloc.append(el("div", { class: `medaille medaille--${medaille}` }));
    }
    return el("div", { class: `podium__marche podium__marche--${rang}` },
      bloc,
      el("span", { class: "podium__rang" }, String(rang)),
    );
  }

  const podiumEl = el("div", { class: classes.join(" "), role: "img", "aria-label": libelle },
    marche(2),
    marche(1),
    marche(3),
  );

  return el("div", {},
    podiumEl,
    el("p", { class: "podium__libelle" }, libelle),
  );
}

function encouragement() {
  const lien = el("button", {
    type: "button", class: "retro-btn retro-btn--secondaire",
    onclick: () => document.dispatchEvent(new CustomEvent("memo:ouvrir")),
  }, "Ouvrir le mémo");
  return el("div", { class: "encouragement" },
    el("p", {}, "Les quatre briques demandent un peu de pratique. Relis-les dans le mémo, puis rejoue ce jeu."),
    el("div", { class: "actions" }, lien),
  );
}

function tableau(idJeu, exercices, resultat) {
  const lignesParId = new Map(resultat.lignes.map((l) => [l.exercice, l]));

  const thead = el("thead", {},
    el("tr", {},
      el("th", { scope: "col" }, "Exercice"),
      el("th", { scope: "col" }, "Points"),
    ),
  );

  const tbody = el("tbody", {});
  for (const ex of exercices) {
    const ligne = lignesParId.get(ex.id);
    const points = ligne.points;
    const vide = points === null;
    tbody.append(el("tr", { class: vide ? "est-vide" : null },
      el("td", {}, el("a", { href: `#${idJeu}/${ex.id}` }, `${ex.id} · ${ex.titre}`)),
      el("td", {}, vide ? "—" : `${points}\u00A0/\u00A0${ligne.max}`),
    ));
  }

  const tfoot = el("tfoot", {},
    el("tr", {},
      el("td", {}, "Total"),
      el("td", {}, `${resultat.total}\u00A0/\u00A0${resultat.max} (${resultat.pourcentage}\u00A0%)`),
    ),
  );

  const table = el("table", { class: "table-bilan" },
    el("caption", {}, "Tes points, exercice par exercice"),
    thead,
    tbody,
    tfoot,
  );

  return el("div", { class: "table-defilement" }, table);
}

function actions(idJeu, nomJeu, exercices, donnees, progression) {
  const zone = el("div", { class: "actions" });

  const suivant = jeuSuivant(idJeu);
  const exercicesSuivant = suivant ? donnees[suivant.id] : null;
  if (suivant && Array.isArray(exercicesSuivant) && exercicesSuivant.length > 0) {
    zone.append(el("a", { class: "retro-btn", href: `#${suivant.id}/${exercicesSuivant[0].id}` }, "Jeu suivant"));
  }

  const boutonRejouer = el("button", {
    type: "button", class: "retro-btn retro-btn--secondaire",
    onclick: async () => {
      const ok = await confirmer(`Effacer tes réponses au jeu « ${nomJeu} » et recommencer ?`, { libelleConfirmer: "Effacer et rejouer" });
      if (!ok) return;
      progression.effacerJeu(exercices.map((e) => e.id));
      location.hash = `#${idJeu}/${exercices[0].id}`;
    },
  }, "Rejouer ce jeu");
  zone.append(boutonRejouer);

  zone.append(el("a", { class: "retro-btn retro-btn--tertiaire", href: "#jeux" }, "Menu"));

  return zone;
}

