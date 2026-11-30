import { test } from "node:test";
import assert from "node:assert/strict";
import { analyser, construire } from "../js/routeur.js";

const donnees = {
  chainon: [{ id: "C1" }, { id: "C2" }],
  detective: [{ id: "D1" }],
  saboteur: [{ id: "S1" }, { id: "S3" }],
};

test("hash vide", () => {
  assert.deepEqual(analyser("", donnees), { ecran: null });
  assert.deepEqual(analyser("#", donnees), { ecran: null });
});

test("hash modele et jeux", () => {
  assert.deepEqual(analyser("#modele", donnees), { ecran: "modele" });
  assert.deepEqual(analyser("#jeux", donnees), { ecran: "jeux" });
});

test("hash exercice valide", () => {
  assert.deepEqual(analyser("#chainon/C1", donnees), { ecran: "exercice", jeu: "chainon", exercice: "C1" });
});

test("hash fin valide", () => {
  assert.deepEqual(analyser("#saboteur/fin", donnees), { ecran: "fin", jeu: "saboteur" });
});

test("hash exercice absent", () => {
  assert.deepEqual(analyser("#saboteur/S9", donnees), { ecran: "jeux", message: "Cet exercice n'existe pas" });
});

test("hash jeu inconnu", () => {
  assert.deepEqual(analyser("#inconnu/C1", donnees), { ecran: "jeux", message: "Cet exercice n'existe pas" });
});

test("hash jeu sans cible", () => {
  assert.deepEqual(analyser("#chainon", donnees), { ecran: "jeux", message: "Cet exercice n'existe pas" });
});

test("construire inverse d'analyser", () => {
  for (const h of ["#modele", "#jeux", "#chainon/C1", "#saboteur/fin"]) {
    assert.equal(construire(analyser(h, donnees)), h);
  }
});
