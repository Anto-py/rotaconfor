import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { valider, charger } from "../js/donnees.js";

const url = new URL("../donnees/educateurs_cesa.json", import.meta.url);
const texte = readFileSync(url, "utf8");
const reel = JSON.parse(texte);

test("le fichier réel est conforme", () => {
  assert.deepEqual(valider(reel), []);
});

test("deux extraits justes dans C1 : message nomme C1", () => {
  const copie = structuredClone(reel);
  const c = copie.chainon.find((e) => e.id === "C1");
  let vus = 0;
  for (const ex of c.extraits) {
    if (vus < 2) {
      ex.juste = true;
      vus += 1;
    } else {
      ex.juste = false;
    }
  }
  const erreurs = valider(copie);
  assert.ok(erreurs.some((m) => m.includes("C1") && m.includes("extraits justes")));
});

test("un extrait de C2 absent de reponse_b : message nomme C2", () => {
  const copie = structuredClone(reel);
  const c = copie.chainon.find((e) => e.id === "C2");
  c.extraits[0].texte = "texte certainement absent de la réponse";
  const erreurs = valider(copie);
  assert.ok(erreurs.some((m) => m.includes("C2") && m.includes("absent de reponse_b")));
});

test("un extrait de C2 pris dans un tableau : message nomme C2", () => {
  const copie = structuredClone(reel);
  const c = copie.chainon.find((e) => e.id === "C2");
  c.reponse_b += "\n| Temps | Activité |\n|---|---|\n| 0 à 15 min | Baromètre |";
  c.extraits[0].texte = "| 0 à 15 min | Baromètre |";
  const erreurs = valider(copie);
  assert.ok(erreurs.some((m) => m.includes("C2") && m.includes("pris dans un tableau")));
});

test("S3 sans brique fautive : message nomme S3", () => {
  const copie = structuredClone(reel);
  const s = copie.saboteur.find((e) => e.id === "S3");
  for (const k of Object.keys(s.verdicts)) s.verdicts[k].fautive = false;
  const erreurs = valider(copie);
  assert.ok(erreurs.some((m) => m.includes("S3") && m.includes("fautive")));
});

test("charger lève une erreur sur un 404", async () => {
  const fetchFactice = async () => ({ ok: false, status: 404 });
  await assert.rejects(() => charger("inconnu", fetchFactice));
});

test("D1 avec invisible et ajouts, ou sans aucun des deux : message nomme D1", () => {
  const deux = structuredClone(reel);
  const d1 = deux.detective.find((e) => e.id === "D1");
  d1.invisible = "x";
  d1.ajouts = "y";
  assert.ok(valider(deux).some((m) => m.includes("D1") && m.includes("2 trouvé")));
  delete d1.invisible;
  delete d1.ajouts;
  assert.ok(valider(deux).some((m) => m.includes("D1") && m.includes("0 trouvé")));
});
