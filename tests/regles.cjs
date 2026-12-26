const { test } = require("node:test");
const assert = require("node:assert/strict");
const data = require("../js/catalogue.js");
const { filtrer, projection } = require("../js/moteur.js");
const resultats = (texte, crit = {}) => filtrer(data, { texte, tri: "selection", ...crit });
const ids = (...args) => resultats(...args).map((f) => f.ref);
const cout = (ref, n) =>
  projection(
    data.find((f) => f.ref === ref),
    n,
  );
test("31 identifiants uniques", () => assert.equal(new Set(ids("")).size, 31));
test("chaque opérateur apparaît dans les trois premières cartes", () =>
  assert.equal(
    new Set(
      resultats("")
        .slice(0, 3)
        .map((f) => f.reseau),
    ).size,
    3,
  ));
test("libellés des 31 fiches", () => {
  for (const f of data) assert.deepEqual(ids(f.offre), [f.ref], f.offre);
});
test("12 forfaits mobiles", () => assert.equal(ids("offres mobiles").length, 12));
test("6 offres de données professionnelles", () => assert.equal(ids("Data entreprise").length, 6));
test("10 accès Internet professionnels", () => assert.equal(ids("Internet professionnel").length, 10));
test("budget et volume", () => assert.deepEqual(ids("Forfait 25Go à 100 DH"), ["F03", "F10"]));
test("plafond strict", () => assert.deepEqual(ids("forfait 25 Go à moins de 99 DH"), []));
test("fibre 200 Mb/s", () => assert.deepEqual(ids("fibre 200 Mbps à 500 DH"), ["F21"]));
test("volumes et heures d’appels combinés", () =>
  assert.deepEqual(ids("forfait 25 Go à 100 DH", { heures: 2 }), ["F10"]));
test("volumes minimaux cumulés", () =>
  assert.deepEqual(ids("mobile 11 Go à 100 DH", { go: 25 }), ["F03", "F10"]));
test("opérateur et clientèle", () => assert.deepEqual(ids("inwi entreprise"), []));
test("VPN sans tarif", () => assert.deepEqual(ids("vpn"), ["F25"]));
test("budget et prix inconnu", () => assert.deepEqual(ids("vpn", { max: 300 }), []));
test("aucune offre pour une question météo", () => assert.deepEqual(ids("Quel temps fait-il ?"), []));
test("prix inconnu jamais remplacé par zéro", () => assert.equal(cout("F24", 12), null));
test("ordre par prix", () => {
  const p = resultats("", { tri: "prix" }).map((f) => f.tarif ?? Infinity);
  assert.deepEqual(
    p,
    [...p].sort((a, b) => a - b),
  );
});
test("promotion à 6 mois", () => assert.equal(cout("F31", 6).total, 994));
test("promotion à 12 mois", () => assert.equal(cout("F31", 12).total, 1888));
test("retour au prix normal à 24 mois", () => assert.equal(cout("F31", 24).total, 4276));
test("frais de fibre appliqués une seule fois", () => assert.equal(cout("F21", 24).total, 12200));
test("engagement minimal signalé", () => assert.equal(cout("F21", 6).minimum, 12));
test("durée négative refusée", () => assert.throws(() => cout("F31", -1), RangeError));
test("frais inconnus signalés", () => assert.equal(cout("F26", 12).incomplet, true));
test("durée et coûts de toutes les offres chiffrées", () => {
  for (const f of data.filter((x) => x.tarif !== null))
    for (const m of [6, 12, 24, 36]) {
      const calcul = projection(f, m);
      assert.ok(Number.isFinite(calcul.total) && calcul.total > 0);
      assert.equal(calcul.moyenne, calcul.total / m);
    }
});
