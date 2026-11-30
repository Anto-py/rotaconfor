import { BRIQUES } from "../jeux.js";
import { pointsSaboteur } from "../score.js";
import { el, texteRiche, brique, ligneCadre, comparaison, bandeauRetour, enTeteExercice, message } from "../ui.js";

// Noms des briques pour l'affichage.
function nomsBriques(donnees) {
  const map = new Map();
  for (const b of donnees.modele.briques) map.set(b.id, b.nom);
  return map;
}

// Affiche l'écran du saboteur pour la manche courante.
export function afficher(conteneur, contexte) {
  const { donnees, progression, route } = contexte;
  const manche = donnees.saboteur.find((m) => m.id === route.exercice);
  conteneur.replaceChildren();
  const section = el("section", { class: "ecran-saboteur" });
  conteneur.append(section);
  if (!manche) {
    section.append(message("Cet exercice n'existe pas", "erreur"));
    return;
  }
  const reponse = progression.reponse(manche.id);
  const noms = nomsBriques(donnees);
  section.append(enTeteExercice({
    idJeu: "saboteur",
    exercices: donnees.saboteur,
    exercice: manche,
    reponses: progression.lire().reponses,
  }));
  section.append(ligneCadre(manche.cadre));
  if (!reponse || reponse.designe === undefined) {
    etape1(section, manche, noms, progression, conteneur, contexte);
  } else if (reponse.points === undefined) {
    etape2(section, manche, noms, reponse, progression, conteneur, contexte);
  } else {
    etatRepondu(section, manche, noms, reponse, progression, donnees);
  }
}

// Contenu d'un prompt : les quatre briques, avec une case si demandé.
function contenuPrompt(manche, index, noms, coche) {
  const prompt = manche.prompts[index];
  return el("div", { class: "prompt-saboteur" },
    BRIQUES.map((id) => brique(
      id,
      noms.get(id) || id,
      prompt[id],
      coche ? { coche: coche(id) } : {},
    )),
  );
}

// Étape 1 : désigner le prompt saboté.
function etape1(section, manche, noms, progression, conteneur, contexte) {
  section.append(el("p", { class: "consigne" }, "Un seul de ces trois prompts est saboté. Lequel ?"));

  let choix = null;
  const boutons = [];

  const panneaux = manche.prompts.map((_, i) => {
    const bouton = el("button", {
      type: "button",
      class: "retro-choix",
      "aria-pressed": "false",
      onclick: () => choisir(i + 1),
    }, "C'est lui le saboté");
    boutons.push(bouton);
    // Le bouton vit dans .prompt-saboteur (contrat CSS : .prompt-saboteur > .retro-choix)
    const contenu = contenuPrompt(manche, i, noms);
    contenu.append(bouton);
    return { etiquette: `Prompt ${i + 1}`, contenu };
  });

  const valider = el("button", { type: "button", class: "retro-btn", disabled: true }, "Valider");
  const actions = el("div", { class: "actions" }, valider);

  function choisir(n) {
    choix = n;
    boutons.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === n)));
    valider.disabled = false;
  }

  const cmp = comparaison(panneaux, { libelle: "Les trois prompts" });

  valider.addEventListener("click", () => {
    if (choix === null) return;
    progression.enregistrer(manche.id, { designe: choix });
    afficher(conteneur, contexte);
  });

  section.append(cmp.element, actions);
}

// Étape 2 : cocher les briques fautives du prompt saboté.
function etape2(section, manche, noms, reponse, progression, conteneur, contexte) {
  section.append(el("p", { class: "consigne" }, "Coche les briques fautives de ce prompt."));

  const juste = reponse.designe === manche.sabote;
  const commentaire = juste
    ? `Le prompt ${reponse.designe} est bien le saboté.`
    : `Le prompt saboté était le prompt ${manche.sabote}.`;
  section.append(bandeauRetour(juste, commentaire));

  const cochees = new Set();
  const coche = (id) => ({
    cochee: cochees.has(id),
    desactivee: false,
    onchange: (estCochee) => {
      if (estCochee) cochees.add(id);
      else cochees.delete(id);
      valider.disabled = cochees.size === 0;
    },
  });

  const prompt = el("div", { class: "prompt-saboteur" },
    el("h2", {}, `Prompt ${manche.sabote}`),
    BRIQUES.map((id) => brique(id, noms.get(id) || id, manche.prompts[manche.sabote - 1][id], { coche: coche(id) })),
  );

  const valider = el("button", { type: "button", class: "retro-btn", disabled: true }, "Valider");
  const actions = el("div", { class: "actions" }, valider);

  valider.addEventListener("click", () => {
    if (cochees.size === 0) return;
    const liste = BRIQUES.filter((id) => cochees.has(id));
    const points = pointsSaboteur(manche, { designe: reponse.designe, cochees: liste });
    progression.enregistrer(manche.id, { cochees: liste, points });
    afficher(conteneur, contexte);
  });

  section.append(prompt, actions);
}

// État répondu : lecture seule avec verdicts et correction.
function etatRepondu(section, manche, noms, reponse, progression, donnees) {
  section.append(el("p", { class: "consigne" }, "Solution"));

  const juste = reponse.designe === manche.sabote;
  const commentaire = juste
    ? `Le prompt ${reponse.designe} est bien le saboté.`
    : `Le prompt saboté était le prompt ${manche.sabote}.`;
  section.append(bandeauRetour(juste, commentaire));

  section.append(el("p", { class: "rappel-choix" }, `Tu avais désigné le prompt ${reponse.designe}.`));

  const cochees = new Set(reponse.cochees || []);
  const prompt = el("div", { class: "prompt-saboteur" },
    el("h2", {}, `Prompt ${manche.sabote}`),
    BRIQUES.map((id) => brique(id, noms.get(id) || id, manche.prompts[manche.sabote - 1][id], {
      coche: { cochee: cochees.has(id), desactivee: true },
    })),
  );
  section.append(prompt);

  section.append(tableVerdicts(manche, noms, cochees));

  section.append(el("div", { class: "correction" },
    el("h2", {}, "Correction proposée"),
    el("p", {}, texteRiche(manche.correction)),
  ));

  const index = donnees.saboteur.findIndex((m) => m.id === manche.id);
  const suivant = donnees.saboteur[index + 1];
  const lien = suivant
    ? el("a", { class: "retro-btn", href: `#saboteur/${suivant.id}` }, "Manche suivante")
    : el("a", { class: "retro-btn", href: "#saboteur/fin" }, "Voir mon bilan");
  section.append(el("div", { class: "actions" }, lien));
}

// Tableau brique par brique des verdicts.
function tableVerdicts(manche, noms, cochees) {
  const entetes = ["Brique", "Ton choix", "Verdict", "Ton jugement", "Pourquoi"];
  const thead = el("thead", {}, el("tr", {}, entetes.map((h) => el("th", { scope: "col" }, h))));

  const lignes = BRIQUES.map((id) => {
    const verdict = manche.verdicts[id] || {};
    const fautive = !!verdict.fautive;
    const cochee = cochees.has(id);
    const juste = cochee === fautive;
    const choix = cochee ? "Cochée fautive" : "Laissée saine";
    return el("tr", {},
      el("td", { "data-libelle": "Brique" }, el("span", { class: "brique__pastille brique__pastille--" + id, "aria-hidden": "true" }, nomInitiale(id)), " ", noms.get(id) || id),
      el("td", { "data-libelle": "Ton choix" }, choix),
      el("td", { "data-libelle": "Verdict" }, fautive ? "Fautive" : "Saine"),
      el("td", { "data-libelle": "Ton jugement", class: juste ? "verdict--juste" : "verdict--faux" }, juste ? "✓ Juste" : "✗ Faux"),
      el("td", { "data-libelle": "Pourquoi" }, verdict.pourquoi ? texteRiche(verdict.pourquoi) : null),
    );
  });

  return el("table", { class: "table-verdicts" },
    el("caption", {}, "Brique par brique"),
    thead,
    el("tbody", {}, lignes),
  );
}

// Initiale d'une brique pour la pastille du tableau.
function nomInitiale(id) {
  return { role: "R", tache: "T", contexte: "C", format: "F" }[id] || "?";
}
