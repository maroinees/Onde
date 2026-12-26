/* Calculs purs. Les prix absents conservent la valeur null. */
const RESEAUX = { inwi: "inwi", orange: "Orange Maroc", iam: "Maroc Telecom" };
const normalise = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
function projection(f, mois) {
  if (!Number.isInteger(mois) || mois < 1) throw new RangeError("Durée incorrecte");
  if (f.tarif === null) return null;
  const debut = f.promo ? Math.min(mois, f.promo.duree) : 0;
  const abonnement = (mois - debut) * f.tarif + debut * (f.promo?.mensuel ?? 0);
  const total = abonnement + (f.frais ?? 0);
  return {
    abonnement,
    total,
    debut,
    moyenne: total / mois,
    incomplet: f.frais === null || f.ref === "F28",
    minimum: f.engagement && f.engagement > mois ? f.engagement : null,
  };
}
function interprete(texte) {
  const t = normalise(texte).replace(/(\d)\s+(?=\d{3}\b)/g, "$1");
  const n = (r) => Number(t.match(r)?.[1] ?? 0);
  const plafond = n(/(\d+)\s*(?:dh|dhs|mad|dirhams?)\b/) || n(/budget\D{0,18}(\d+)/);
  const go = n(/(\d+)\s*(?:go|gb)\b/);
  const debit =
    n(/(\d+)\s*(?:mb(?:it)?(?:\s*\/\s*s|ps)?|mega(?:s)?)\b/) || 1000 * n(/(\d+)\s*g(?:bit\/s|bps)\b/);
  const heures = n(/(\d+)\s*h(?:eures?)?\b/);
  const client = /\b(?:entreprises?|pro|professionnel\w*|bureau|pme)\b/.test(t)
    ? "Entreprise"
    : /\b(?:particuliers?|maison|personnel\w*)\b/.test(t)
      ? "Particulier"
      : "";
  const op = Object.keys(RESEAUX).filter(
    (k) => t.split(" ").includes(k) || t.includes(normalise(RESEAUX[k])),
  );
  let tech = t.match(/\b(fibre|adsl|5g|4g|dediee|fixe|ftth)\b/)?.[1] ?? "";
  if (tech === "ftth") tech = "fibre";
  const service = /vpn|intranet/.test(t)
    ? "vpn"
    : /data|internet mobile|donnees/.test(t)
      ? "data"
      : /mobile|forfait|appels?|optimis|pro connect/.test(t) || heures
        ? "mobile"
        : debit ||
            ["fibre", "adsl", "fixe", "dediee", "5g"].includes(tech) ||
            (/internet/.test(t) && !go && !tech)
          ? "internet"
          : "";
  const horsVPN = /internet|box|data/.test(t) && !/vpn|intranet/.test(t);
  const ref = t.match(/\bf\d{2}\b/)?.[0];
  const labels = [
    "pro connect",
    "optimis",
    "business box",
    "adsl xtra",
    "liaison louee",
    "premium",
    "box",
    "xtra",
  ].filter((s) => t.includes(s));
  const gamme = t.match(/\b(?:pro connect|optimis)\s+\d+\b/)?.[0];
  if (gamme) labels.push(gamme);
  const cle = ![ref, op.length, service, tech, client, heures, go, debit, plafond, labels.length].some(
    Boolean,
  )
    ? t
        .replace(
          /\b(tout|tous|toutes|les|des|une?|offres?|abonnements?|telecoms?|maroc|comparer|compare|tarifs?|voir|quelles?|sont|operateurs?|proposees?|par|trois)\b/g,
          " ",
        )
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
    : "";
  return {
    horsVPN,
    client,
    op,
    service,
    tech,
    go,
    debit,
    heures,
    plafond,
    labels,
    ref,
    cle,
    strict: /moins de|inferieur a/.test(t),
  };
}
function filtrer(fiches, filtres) {
  const q = interprete(filtres.texte);
  const plafond = Math.min(filtres.max || Infinity, q.plafond ? q.plafond - Number(q.strict) : Infinity);
  const titre = normalise(filtres.texte);
  const offreExacte = fiches.find((f) => normalise(f.offre) === titre);
  const liste = fiches.filter((f) => {
    if (offreExacte && offreExacte.ref !== f.ref) return false;
    if (q.horsVPN && f.services.includes("vpn")) return false;
    const mots = normalise([f.offre, RESEAUX[f.reseau], ...f.services].join(" "));
    if (q.ref && q.ref !== normalise(f.ref)) return false;
    if (q.cle && !mots.includes(q.cle)) return false;
    if (q.labels.some((l) => !mots.includes(l))) return false;
    if (q.tech && !mots.includes(q.tech)) return false;
    if (q.op.length && !q.op.includes(f.reseau)) return false;
    if (filtres.op && filtres.op !== f.reseau) return false;
    if ([q.client, filtres.client].some((c) => c && c !== f.client)) return false;
    if ([q.service, filtres.service].some((c) => c && !f.services.includes(c))) return false;
    if (plafond !== Infinity && (f.tarif === null || f.tarif > plafond)) return false;
    return (
      (f.go || 0) >= Math.max(q.go, filtres.go || 0) &&
      (f.heures || 0) >= Math.max(q.heures, filtres.heures || 0) &&
      (f.debit || 0) >= Math.max(q.debit, filtres.debit || 0)
    );
  });
  const prix = (a, b) =>
    (a.tarif ?? Infinity) - (b.tarif ?? Infinity) ||
    (b.go || 0) - (a.go || 0) ||
    (b.debit || 0) - (a.debit || 0);
  const cout = (a, b) =>
    (projection(a, filtres.duree || 12)?.total ?? Infinity) -
      (projection(b, filtres.duree || 12)?.total ?? Infinity) || prix(a, b);
  liste.sort(
    filtres.tri === "cout"
      ? cout
      : filtres.tri === "volume"
        ? (a, b) => b.go - a.go || prix(a, b)
        : filtres.tri === "debit"
          ? (a, b) => b.debit - a.debit || prix(a, b)
          : prix,
  );
  if (filtres.tri === "selection") {
    const choix = [];
    for (const f of liste) if (!choix.some((x) => x.reseau === f.reseau)) choix.push(f);
    return choix.concat(liste.filter((f) => !choix.includes(f)));
  }
  return liste;
}
if (typeof module !== "undefined") module.exports = { projection, interprete, filtrer };
