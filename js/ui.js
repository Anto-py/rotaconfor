// Aides DOM partagées par les écrans. Aucun innerHTML : tout texte passe par textContent.

const INITIALES = { role: "R", tache: "T", contexte: "C", format: "F" };

// Crée un élément. attrs : class, id, type, disabled, aria-*, data-*, onclick (fonction), etc.
export function el(tag, attrs = {}, ...enfants) {
  const noeud = document.createElement(tag);
  for (const [cle, valeur] of Object.entries(attrs)) {
    if (valeur === undefined || valeur === null || valeur === false) continue;
    if (cle.startsWith("on") && typeof valeur === "function") {
      noeud.addEventListener(cle.slice(2), valeur);
    } else if (cle === "class") {
      noeud.className = valeur;
    } else if (valeur === true) {
      noeud.setAttribute(cle, "");
    } else {
      noeud.setAttribute(cle, String(valeur));
    }
  }
  for (const enfant of enfants.flat()) {
    if (enfant === null || enfant === undefined || enfant === false) continue;
    noeud.append(enfant instanceof Node ? enfant : document.createTextNode(String(enfant)));
  }
  return noeud;
}

// Rend un texte des données : "\n" devient <br>, "**x**" devient <strong>x</strong>,
// et une suite de lignes qui commencent par « | » devient un <table> (tableau Markdown, en-tête avant « |---| »).
export function texteRiche(texte) {
  const fragment = document.createDocumentFragment();
  // Typographie française : espace insécable avant : ; ! ? » et après «, pour qu'aucun signe ne passe seul à la ligne.
  const typo = String(texte ?? "").replace(/ ([:;!?»])/g, "\u00A0$1").replace(/« /g, "«\u00A0");
  const lignes = typo.split("\n");
  let i = 0;
  let texteEnCours = [];
  const viderTexte = () => {
    // Les lignes vides qui touchent un tableau n'ajoutent pas de <br> : le tableau est déjà un bloc.
    while (texteEnCours.length && texteEnCours[texteEnCours.length - 1].trim() === "") texteEnCours.pop();
    texteEnCours.forEach((ligne, n) => {
      if (n > 0) fragment.append(document.createElement("br"));
      fragment.append(enLigne(ligne));
    });
    texteEnCours = [];
  };
  while (i < lignes.length) {
    if (estLigneTableau(lignes[i])) {
      viderTexte();
      const bloc = [];
      while (i < lignes.length && estLigneTableau(lignes[i])) bloc.push(lignes[i++]);
      fragment.append(tableau(bloc));
      while (i < lignes.length && lignes[i].trim() === "") i++;
    } else {
      texteEnCours.push(lignes[i++]);
    }
  }
  viderTexte();
  return fragment;
}

// Gras et texte simple d'une ligne.
function enLigne(ligne) {
  const fragment = document.createDocumentFragment();
  ligne.split(/(\*\*[^*]+\*\*)/).forEach((morceau) => {
    if (!morceau) return;
    if (morceau.startsWith("**") && morceau.endsWith("**") && morceau.length > 4) {
      fragment.append(el("strong", {}, morceau.slice(2, -2)));
    } else {
      fragment.append(document.createTextNode(morceau));
    }
  });
  return fragment;
}

const estLigneTableau = (ligne) => ligne.trimStart().startsWith("|");

function cellules(ligne) {
  return ligne.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

const estSeparateur = (ligne) => cellules(ligne).every((c) => /^:?-{3,}:?$/.test(c));

// Tableau Markdown. Chaque cellule porte le nom de sa colonne (data-libelle) pour l'affichage en fiches sur téléphone.
function tableau(bloc) {
  const iSep = bloc.findIndex(estSeparateur);
  const entete = iSep > 0 ? cellules(bloc[iSep - 1]) : [];
  const corps = bloc.filter((_, n) => n !== iSep && !(iSep > 0 && n === iSep - 1));
  return el("div", { class: "tableau-reponse" },
    el("table", {},
      entete.length ? el("thead", {}, el("tr", {}, entete.map((c) => el("th", { scope: "col" }, enLigne(c))))) : null,
      el("tbody", {}, corps.map((ligne) =>
        el("tr", {}, cellules(ligne).map((c, n) => el("td", { "data-libelle": entete[n] }, enLigne(c)))),
      )),
    ),
  );
}

// Comme texteRiche, en entourant la première occurrence d'extrait d'un <mark class="surlignage">.
// SPECS : un extrait qui contient du gras inclut la paire **…** entière, donc la découpe ne casse pas le gras.
export function texteSurligne(texte, extrait) {
  const source = String(texte ?? "");
  const position = extrait ? source.indexOf(extrait) : -1;
  if (position < 0) return texteRiche(source);
  const fragment = document.createDocumentFragment();
  fragment.append(
    texteRiche(source.slice(0, position)),
    el("mark", { class: "surlignage" }, texteRiche(extrait)),
    texteRiche(source.slice(position + extrait.length)),
  );
  return fragment;
}

// Une brique de prompt : pastille colorée avec initiale, nom, texte.
// options.coche : { cochee, desactivee, onchange(cochee) } ajoute une case « Fautive ».
export function brique(idBrique, nom, texte, options = {}) {
  const enfants = [
    el("span", { class: "brique__pastille", "aria-hidden": "true" }, INITIALES[idBrique] || "?"),
    el("span", { class: "brique__nom" }, nom),
    el("p", { class: "brique__texte" }, texteRiche(texte)),
  ];
  if (options.coche) {
    const { cochee, desactivee, onchange } = options.coche;
    const input = el("input", { type: "checkbox", checked: !!cochee, disabled: !!desactivee });
    if (onchange) input.addEventListener("change", () => onchange(input.checked));
    enfants.push(el("label", { class: "case" }, input, el("span", {}, "Fautive")));
  }
  return el("div", { class: "brique brique--" + idBrique, "data-brique": idBrique }, enfants);
}

// Ligne Cadre (outil utilisé), hors briques, jamais cochable.
export function ligneCadre(texte) {
  return el("p", { class: "cadre-ligne" }, el("span", { class: "cadre-ligne__etiquette" }, "Cadre"), " ", texteRiche(texte));
}

// Comparaison de textes : onglets sous 900 px, côte à côte au-delà (géré en CSS).
// panneaux : [{ etiquette, contenu: Node }]. Retourne { element, ouvrir(index) }.
let compteurComparaison = 0;
export function comparaison(panneaux, { actif = 0, libelle = "Textes à comparer" } = {}) {
  const groupe = "cmp" + ++compteurComparaison;
  const boutons = [];
  const zones = [];
  function ouvrir(index) {
    boutons.forEach((b, i) => {
      b.setAttribute("aria-selected", String(i === index));
      b.tabIndex = i === index ? 0 : -1;
    });
    zones.forEach((z, i) => z.classList.toggle("est-inactif", i !== index));
  }
  panneaux.forEach((p, i) => {
    boutons.push(el("button", {
      type: "button", class: "onglet", role: "tab", id: `${groupe}-o${i}`,
      "aria-controls": `${groupe}-p${i}`, onclick: () => ouvrir(i),
    }, p.etiquette));
    zones.push(el("section", {
      class: "panneau-onglet", role: "tabpanel", id: `${groupe}-p${i}`, "aria-labelledby": `${groupe}-o${i}`,
    }, el("h3", { class: "panneau-onglet__titre" }, p.etiquette), p.contenu));
  });
  const liste = el("div", { class: "onglets", role: "tablist", "aria-label": libelle }, boutons);
  liste.addEventListener("keydown", (e) => {
    const courant = boutons.findIndex((b) => b.getAttribute("aria-selected") === "true");
    const pas = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!pas) return;
    const suivant = (courant + pas + boutons.length) % boutons.length;
    ouvrir(suivant);
    boutons[suivant].focus();
  });
  const element = el("div", { class: "comparaison comparaison--" + panneaux.length }, liste, zones);
  ouvrir(actif);
  return { element, ouvrir };
}

// Bandeau de retour : icône et mot, jamais de chiffre.
export function bandeauRetour(juste, commentaire) {
  return el("div", { class: "bandeau-retour bandeau-retour--" + (juste ? "juste" : "faux"), role: "status" },
    el("span", { class: "bandeau-retour__icone", "aria-hidden": "true" }, juste ? "✓" : "✗"),
    el("strong", { class: "bandeau-retour__mot" }, juste ? "Juste" : "Faux"),
    commentaire ? el("span", { class: "bandeau-retour__commentaire" }, texteRiche(commentaire)) : null,
  );
}

// En-tête d'exercice : titre, difficulté, pastilles de progression (liens vers chaque exercice).
export function enTeteExercice({ idJeu, exercices, exercice, reponses }) {
  const pastilles = el("ol", { class: "pastilles" }, exercices.map((ex, i) => {
    const repondu = reponses[ex.id] && Object.prototype.hasOwnProperty.call(reponses[ex.id], "points");
    const classes = ["pastille", repondu ? "est-repondu" : "", ex.id === exercice.id ? "est-courant" : ""].join(" ").trim();
    return el("li", {}, el("a", {
      class: classes, href: `#${idJeu}/${ex.id}`,
      "aria-current": ex.id === exercice.id ? "step" : null,
      "aria-label": `Exercice ${i + 1}${repondu ? ", répondu" : ""}`,
    }, String(i + 1)));
  }));
  return el("header", { class: "entete-exercice" },
    el("h1", { class: "entete-exercice__titre" }, exercice.titre),
    el("span", { class: "retro-jeton retro-jeton--" + exercice.difficulte }, exercice.difficulte),
    pastilles,
  );
}

// Message d'information ou d'erreur dans la page.
export function message(texte, type = "info") {
  return el("p", { class: "message message--" + type, role: type === "erreur" ? "alert" : "status" }, texte);
}

// Confirmation dans la page (jamais confirm()). Résout true ou false.
export function confirmer(texte, { libelleConfirmer = "Confirmer", libelleAnnuler = "Annuler" } = {}) {
  const zone = document.getElementById("confirmation");
  return new Promise((resoudre) => {
    function fermer(resultat) {
      zone.hidden = true;
      zone.replaceChildren();
      document.removeEventListener("keydown", surTouche);
      resoudre(resultat);
    }
    function surTouche(e) { if (e.key === "Escape") fermer(false); }
    const annuler = el("button", { type: "button", class: "retro-btn retro-btn--tertiaire", onclick: () => fermer(false) }, libelleAnnuler);
    zone.replaceChildren(
      el("p", { class: "bandeau-confirmation__texte" }, texte),
      el("div", { class: "actions" }, annuler,
        el("button", { type: "button", class: "retro-btn", onclick: () => fermer(true) }, libelleConfirmer)),
    );
    zone.hidden = false;
    document.addEventListener("keydown", surTouche);
    annuler.focus();
  });
}
