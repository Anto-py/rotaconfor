import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pointsChainon, pointsDetective, pointsSaboteur, medaille, bilan } from "../js/score.js";

const url = new URL("../donnees/educateurs_cesa.json", import.meta.url);
const donnees = JSON.parse(readFileSync(url, "utf8"));

const exerciceChainon = {
  brique_manquante: "contexte",
  extraits: [{ texte: "a", juste: false }, { texte: "b", juste: true }, { texte: "c", juste: false }],
};

test("pointsChainon bonne brique et bon extrait", () => {
  assert.equal(pointsChainon(exerciceChainon, { brique: "contexte", extrait: 1 }), 2);
});

test("pointsChainon mauvaise brique et bon extrait", () => {
  assert.equal(pointsChainon(exerciceChainon, { brique: "role", extrait: 1 }), 1);
});

test("pointsChainon tout faux", () => {
  assert.equal(pointsChainon(exerciceChainon, { brique: "role", extrait: 0 }), 0);
});

test("pointsDetective compte les cases plus le bonus", () => {
  assert.equal(pointsDetective({ cases: [true, false, true, true], bonus: false }), 3);
  assert.equal(pointsDetective({ cases: [true, true, true, true], bonus: true }), 5);
  assert.equal(pointsDetective({ cases: [false, false, false, false], bonus: false }), 0);
});

const S1 = donnees.saboteur.find((e) => e.id === "S1");

test("pointsSaboteur désigne 2 et coche tache et contexte donne 4", () => {
  assert.equal(pointsSaboteur(S1, { designe: 2, cochees: ["tache", "contexte"] }), 4);
});

test("pointsSaboteur désigne 2 et coche tache donne 5", () => {
  assert.equal(pointsSaboteur(S1, { designe: 2, cochees: ["tache"] }), 5);
});

test("pointsSaboteur désigne 1 et coche tache donne 4", () => {
  assert.equal(pointsSaboteur(S1, { designe: 1, cochees: ["tache"] }), 4);
});

test("medaille aux seuils", () => {
  assert.equal(medaille(90), "or");
  assert.equal(medaille(89), "argent");
  assert.equal(medaille(70), "argent");
  assert.equal(medaille(69), "bronze");
  assert.equal(medaille(50), "bronze");
  assert.equal(medaille(49), null);
});

test("bilan d'un jeu à moitié répondu", () => {
  const exercices = [{ id: "D1" }, { id: "D2" }, { id: "D3" }, { id: "D4" }];
  const reponses = {
    D1: { points: 5 },
    D2: { points: 3 },
  };
  const b = bilan("detective", exercices, reponses);
  assert.equal(b.jeu, "detective");
  assert.equal(b.max, 20);
  assert.equal(b.total, 8);
  assert.equal(b.pourcentage, 40);
  assert.equal(b.medaille, null);
  assert.equal(b.restants, 2);
  assert.equal(b.premierNonRepondu, "D3");
  assert.deepEqual(b.lignes[1], { exercice: "D2", points: 3, max: 5 });
  assert.deepEqual(b.lignes[2], { exercice: "D3", points: null, max: 5 });
});
