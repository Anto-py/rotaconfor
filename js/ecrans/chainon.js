import { BRIQUES } from "../jeux.js";
import { pointsChainon } from "../score.js";
import { el, texteRiche, texteSurligne, brique, comparaison, bandeauRetour, enTeteExercice, message } from "../ui.js";

// Noms des briques pour l'affichage.
function nomsBriques(donnees) {
  const map = new Map();
  for (const b of donnees.modele.briques) map.set(b.id, b.nom);
  return map;
}

// Texte d'un extrait sans les ** (pour le rappel du choix).
function sansGras(texte) {
  return String(texte ?? "").replace(/\*\*/g, "");
}

// Affiche l'écran du chaînon manquant pour l'exercice courant.
export function afficher(conteneur, contexte) {
  const { donnees, progression, route } = contexte;
  const exercice = donnees.chainon.find((e) => e.id === route.exercice);
  conteneur.replaceChildren();
  const section = el("section", { class: "ecran-chainon" });
  conteneur.append(section);
  if (!exercice) {
    section.append(message("Cet exercice n'existe pas", "erreur"));
    return;
  }
  const reponse = progression.reponse(exercice.id);
  const noms = nomsBriques(donnees);

  section.append(enTeteExercice({
    idJeu: "chainon",
    exercices: donnees.chainon,
    exercice,
    reponses: progression.lire().reponses,
  }));

  // Prompt complet repliable.
  section.append(el("details", { class: "prompt-complet" },
    el("summary", {}, "Prompt complet"),
    el("div", { class: "prompt-complet__briques" },
      BRIQUES.map((id) => brique(id, noms.get(id) || id, exercice.prompt[id])),
    ),
  ));

  section.append(el("p", { class: "rappel" },
    "La réponse A vient du prompt complet. La réponse B vient du même prompt, privé d'une brique."));

  const etape = !reponse || !reponse.brique
    ? 1
    : reponse.points === undefined ? 2 : 3;

  // Réponse B répondue : on surligne l'extrait JUSTE, jamais celui choisi par le joueur.
  const extraitJuste = etape === 3
    ? (exercice.extraits.find((e) => e.juste) || {}).texte || ""
    : "";
  const contenuA = el("div", { class: "reponse-ia" }, texteRiche(exercice.reponse_a));
  const contenuB = el("div", { class: "reponse-ia" },
    etape === 3 && extraitJuste
      ? texteSurligne(exercice.reponse_b, extraitJuste)
      : texteRiche(exercice.reponse_b),
  );

  section.append(comparaison(
    [
      { etiquette: "Réponse A", contenu: contenuA },
      { etiquette: "Réponse B", contenu: contenuB },
    ],
    { actif: etape === 1 ? 0 : 1, libelle: "Les deux réponses" },
  ).element);

  if (etape === 1) {
    etape1(section, exercice, noms, progression, conteneur, contexte);
  } else if (etape === 2) {
    etape2(section, exercice, noms, reponse, progression, conteneur, contexte);
  } else {
    etatRepondu(section, exercice, noms, reponse, donnees);
  }
}

// Étape 1 : désigner la brique manquante.
function etape1(section, exercice, noms, progression, conteneur, contexte) {
  section.append(el("p", { class: "consigne" }, "Quelle brique manquait pour la réponse B ?"));

  let choix = null;
  const boutons = [];

  const grille = el("div", { class: "choix-briques" });

  for (const id of BRIQUES) {
    const bouton = el("button", {
      type: "button",
      class: "retro-choix choix-brique choix-brique--" + id,
      "aria-pressed": "false",
      onclick: () => choisir(id),
    },
      el("span", { class: "brique__pastille", "aria-hidden": "true" }, initiale(id)),
      el("span", { class: "brique__nom" }, noms.get(id) || id),
    );
    boutons.push({ id, bouton });
    grille.append(bouton);
  }

  const valider = el("button", { type: "button", class: "retro-btn", disabled: true }, "Valider");
  const actions = el("div", { class: "actions" }, valider);

  function choisir(id) {
    choix = id;
    for (const { id: bid, bouton } of boutons) {
      bouton.setAttribute("aria-pressed", String(bid === id));
    }
    valider.disabled = false;
  }

  valider.addEventListener("click", () => {
    if (!choix) return;
    progression.enregistrer(exercice.id, { brique: choix });
    afficher(conteneur, contexte);
  });

  section.append(grille, actions);
}

// Étape 2 : désigner l'extrait qui trahit l'absence.
function etape2(section, exercice, noms, reponse, progression, conteneur, contexte) {
  const juste = reponse.brique === exercice.brique_manquante;
  const nom = noms.get(exercice.brique_manquante) || exercice.brique_manquante;
  const commentaire = juste
    ? `La brique manquante est bien : ${nom}.`
    : `La brique manquante était : ${nom}.`;
  section.append(bandeauRetour(juste, commentaire));

  section.append(el("p", { class: "consigne" }, "Quel extrait de la réponse B trahit cette absence ?"));

  let choix = null;
  const boutons = [];
  const pile = el("div", { class: "choix-extraits" });

  exercice.extraits.forEach((extrait, index) => {
    const bouton = el("button", {
      type: "button",
      class: "retro-choix choix-extrait",
      "aria-pressed": "false",
      onclick: () => choisir(index),
    }, el("q", { class: "choix-extrait__texte" }, texteRiche(extrait.texte)));
    boutons.push(bouton);
    pile.append(bouton);
  });

  const valider = el("button", { type: "button", class: "retro-btn", disabled: true }, "Valider");
  const actions = el("div", { class: "actions" }, valider);

  function choisir(index) {
    choix = index;
    boutons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
    valider.disabled = false;
  }

  valider.addEventListener("click", () => {
    if (choix === null) return;
    const points = pointsChainon(exercice, { brique: reponse.brique, extrait: choix });
    progression.enregistrer(exercice.id, { extrait: choix, points });
    afficher(conteneur, contexte);
  });

  section.append(pile, actions);
}

// État répondu : lecture seule avec verdicts et solution.
function etatRepondu(section, exercice, noms, reponse, donnees) {
  section.append(el("p", { class: "consigne" }, "Solution"));

  const justeBrique = reponse.brique === exercice.brique_manquante;
  const nom = noms.get(exercice.brique_manquante) || exercice.brique_manquante;
  section.append(bandeauRetour(justeBrique,
    justeBrique
      ? `La brique manquante est bien : ${nom}.`
      : `La brique manquante était : ${nom}.`));

  const extraitChoisi = exercice.extraits[reponse.extrait];
  const justeExtrait = !!(extraitChoisi && extraitChoisi.juste);
  section.append(bandeauRetour(justeExtrait,
    justeExtrait
      ? "Tu as repéré l'extrait qui trahit l'absence. Il est surligné dans la réponse B."
      : "L'extrait qui trahissait l'absence est surligné dans la réponse B."));

  const nomChoisi = noms.get(reponse.brique) || reponse.brique;
  const texteExtrait = extraitChoisi ? sansGras(extraitChoisi.texte) : "";
  section.append(el("p", { class: "rappel-choix" },
    `Tu avais choisi : ${nomChoisi}, puis l'extrait « ${texteExtrait} ».`));

  section.append(el("div", { class: "solution" },
    el("h2", {}, "Solution"),
    el("p", {}, texteRiche(exercice.solution)),
  ));

  const index = donnees.chainon.findIndex((e) => e.id === exercice.id);
  const suivant = donnees.chainon[index + 1];
  const lien = suivant
    ? el("a", { class: "retro-btn", href: `#chainon/${suivant.id}` }, "Exercice suivant")
    : el("a", { class: "retro-btn", href: "#chainon/fin" }, "Voir mon bilan");
  section.append(el("div", { class: "actions" }, lien));
}

// Initiale d'une brique pour la pastille du bouton de choix.
function initiale(id) {
  return { role: "R", tache: "T", contexte: "C", format: "F" }[id] || "?";
}

