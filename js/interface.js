"use strict";
const $ = (s) => document.querySelector(s);
const all = (s) => Array.from(document.querySelectorAll(s));
const ic = (nom, n = 18) =>
  `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONES[nom] || ICONES.info}</svg>`;
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fmt = (v) => Number(v).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
const dh = (v) => (v === null ? "À confirmer" : fmt(v) + " DH");
const get = (id) => CATALOGUE.find((f) => f.ref === id);
const fichierPdf = (cle) =>
  typeof PDF_INCLUS === "undefined" ? "catalogues/" + cle + ".pdf" : PDF_INCLUS[cle];
const src = (f) => fichierPdf(f.reseau) + "#page=" + f.page;
const base = {
  service: "",
  client: "",
  op: "",
  max: 0,
  go: 0,
  heures: 0,
  debit: 0,
  texte: "",
  tri: "selection",
  duree: 12,
};
let filtres = { ...base },
  limite = 9,
  periode = 12,
  resultat = [],
  choix = [],
  recents = [],
  page = "offres",
  timer;
try {
  const etat = JSON.parse(sessionStorage.getItem("onde") || "{}");
  choix = (etat.choix || []).filter(get).slice(0, 3);
  recents = (etat.recents || []).filter((v) => typeof v === "string").slice(0, 8);
} catch {}
function sauver() {
  try {
    sessionStorage.setItem("onde", JSON.stringify({ choix, recents }));
  } catch {}
}
function toast(msg) {
  $("#toast").textContent = msg;
  $("#toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").hidden = true), 3200);
}
const services = [
  ["", "Toutes les offres", ""],
  ["mobile", "Mobile", "smartphone"],
  ["data", "Data", "signal-high"],
  ["internet", "Internet fixe", "wifi"],
  ["vpn", "VPN", "shield-check"],
];
all("[data-icon]").forEach((i) => (i.outerHTML = ic(i.dataset.icon)));
$(".services").innerHTML = services
  .map(([v, label, icon]) => `<button data-service="${v}">${icon ? ic(icon) : ""}${label}</button>`)
  .join("");
function marque(op) {
  const code = op === "iam" ? ic("radio-tower", 24) : op === "orange" ? "O" : "i";
  return `<span class="mark ${op}" aria-hidden="true">${code}</span>`;
}
function fournisseur(f) {
  return `<div class="provider">${marque(f.reseau)}<div><b>${RESEAUX[f.reseau]}</b><small>${f.client}</small></div></div>`;
}
function tarif(f) {
  return f.tarif === null
    ? '<span class="noPrice">Tarif à confirmer</span>'
    : `<strong>${fmt(f.tarif)}</strong> <b>DH</b><span> / mois</span>`;
}
function avantages(f) {
  const items = [];
  if (f.go) items.push(["database", f.go + " Go"]);
  if (f.heures) items.push(["phone", f.heures + " h d’appels"]);
  if (f.debit) items.push(["gauge", fmt(f.debit) + " Mb/s"]);
  if (f.services.includes("fibre")) items.push(["phone", "Fixe inclus"]);
  if (f.services.includes("vpn")) items.push(["shield-check", "Intranet"]);
  if (!f.heures && !f.debit && !f.services.includes("vpn")) items.push(["signal-high", "4G"]);
  if (f.services.includes("5g")) items.push(["router", "Box 5G"]);
  if (f.ref === "F29") items.push(["globe", "IP fixe"]);
  if (f.ref === "F24") items.push(["network", "Symétrique"]);
  if (f.ref === "F30") items.push(["signal-high", "4G"]);
  if (f.ref === "F31") items.push(["calendar-days", "Promo 12 mois"]);
  return items.map(([sym, v]) => `<span>${ic(sym, 16)}${v}</span>`).join("");
}
function carte(f) {
  const coche = choix.includes(f.ref);
  return `<article class="card ${coche ? "selected" : ""}" data-ref="${f.ref}">
    <div class="line">${fournisseur(f)}<span class="type">${services.find(([v]) => v === f.services[0])[1]}</span></div>
    <h3>${f.offre}</h3>
    <div class="spec">${avantages(f)}</div>
    <div class="price">${tarif(f)}${f.promo ? "<em>149 DH les 12 premiers mois</em>" : ""}</div>
    <div class="line foot"><button class="compare" data-add="${f.ref}" aria-pressed="${coche}" aria-label="Comparer ${f.offre}"><span class="box">${ic("check", 13)}</span>Comparer</button>
    <button data-detail="${f.ref}" class="textBtn details">Détails ${ic("arrow-right", 16)}</button></div></article>`;
}
function majSelection() {
  $("#badge").textContent = choix.length;
  all("[data-add]").forEach((b) => {
    const present = choix.includes(b.dataset.add);
    b.setAttribute("aria-pressed", String(present));
    b.closest(".card")?.classList.toggle("selected", present);
  });
  const tray = $("#tray");
  tray.hidden = !choix.length || page !== "offres";
  document.body.classList.toggle("hasTray", !tray.hidden);
  tray.innerHTML = `<div class="wrap line"><b>${choix.length}/3 <span>${choix.length===1?"offre sélectionnée":"offres sélectionnées"}</span></b>
  <div class="chips">${choix.map((r) => `<button data-remove="${r}" title="Retirer ${get(r).offre}">${get(r).offre}${ic("x", 15)}</button>`).join("")}</div>
  <button data-empty class="textBtn">Vider</button>
  <a href="#comparateur" class="primary">${choix.length > 1 ? "Comparer" : "Simuler le coût"} ${ic("arrow-right")}</a></div>`;
}
function refresh(reset = true) {
  if (reset) limite = 9;
  resultat = filtrer(CATALOGUE, filtres);
  $("#q").value = filtres.texte;
  for (const key of ["client", "op", "tri"]) {
    const sel = $("#" + key);
    sel.value = filtres[key];
    $("#" + key + "Text").textContent = !sel.value
      ? key === "client"
        ? "Clientèle"
        : "Opérateur"
      : sel.selectedOptions[0].text;
    sel.parentElement.classList.toggle("on", key !== "tri" && !!sel.value);
  }
  const extra = ["go", "heures", "debit"].filter((k) => filtres[k]).length;
  $("#more span").textContent = extra ? "Filtres (" + extra + ")" : "Filtres";
  $("#more").classList.toggle("on", !!extra);
  $("#budget").classList.toggle("on", !!filtres.max);
  $("#budget span").textContent = filtres.max ? "≤ " + dh(filtres.max) : "Budget";
  all("[data-service]").forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.service === filtres.service)),
  );
  $("#reset").hidden = !Object.keys(base).some((k) => filtres[k] !== base[k]);
  $("#export").disabled = !resultat.length;
  const n = resultat.length;
  const conditions = [filtres.texte ? "« " + esc(filtres.texte) + " »" : "", "go", "heures", "debit"]
    .map((k) =>
      ["go", "heures", "debit"].includes(k)
        ? filtres[k]
          ? "≥ " + filtres[k] + " " + { go: "Go", heures: "h", debit: "Mb/s" }[k]
          : ""
        : k,
    )
    .filter(Boolean);
  $("#summary").innerHTML =
    `<b>${n} offre${n > 1 ? "s" : ""}</b>${conditions.length ? " · " + conditions.join(" · ") : ""}`;
  $("#grid").innerHTML = n
    ? resultat.slice(0, limite).map(carte).join("")
    : `<div class="empty">${ic("search", 30)}<h3>Aucune offre compatible</h3><p>Élargissez votre budget ou retirez un critère. Vérifiez aussi les termes de la recherche.</p><button class="primary" data-reset>Réinitialiser les critères</button></div>`;
  $("#pagination").innerHTML =
    n > limite
      ? `<button class="outline" data-plus>Voir plus d’offres (${n - limite} restantes) ${ic("chevron-down")}</button>`
      : "";
  majSelection();
}
function recherche(texte, nouveau = false) {
  if (nouveau) filtres = { ...base };
  filtres.texte = texte.trim();
  if (filtres.texte) {
    recents = [filtres.texte, ...recents.filter((x) => x !== filtres.texte)].slice(0, 8);
    sauver();
  }
  refresh();
  if (page !== "offres") location.hash = "offres";
}
function ajouter(id) {
  if (choix.includes(id)) choix = choix.filter((r) => r !== id);
  else if (choix.length < 3) choix.push(id);
  else {
    toast("Limite de 3 offres. Retirez une offre pour en ajouter une autre.");
    return false;
  }
  sauver();
  majSelection();
  if (page === "comparateur") comparatif();
  return true;
}
function ouvrir(titre, contenu) {
  const m = $("#modal");
  m.innerHTML = `<div class="modalHead line"><h2 id="modalTitle">${titre}</h2><button class="square" data-close aria-label="Fermer">${ic("x", 21)}</button></div>${contenu}`;
  m.showModal();
  m.scrollTop = 0;
}
function reglages(budget) {
  const specs = budget
    ? [["max", "Budget mensuel maximal (DH)", 100000]]
    : [
        ["go", "Données mobiles (Go)", 10000],
        ["heures", "Appels (heures)", 1000],
        ["debit", "Débit (Mb/s)", 10000],
      ];
  ouvrir(
    budget ? "Budget mensuel" : "Besoins minimums",
    `<form id="prefs">
    <p>${budget ? "Le plafond porte sur le tarif mensuel habituel, hors frais ponctuels. Les tarifs inconnus sont exclus si un plafond est fixé." : "Une valeur minimale écarte les offres qui ne précisent pas cette caractéristique."}</p>
    ${specs.map(([k, label, max]) => `<label class="field">${label}<input name="${k}" min="1" max="${max}" type="number" step="1" placeholder="Sans limite" value="${filtres[k] || ""}"></label>`).join("")}
    ${budget ? `<div class="presets">${[100, 200, 350, 500].map((v) => `<button type="button" data-cap="${v}">${v} DH</button>`).join("")}</div>` : ""}
    <div class="line actions"><button type="button" class="textBtn" data-wipe>Effacer</button><button class="primary">Appliquer</button></div></form>`,
  );
  $("#prefs").onsubmit = (e) => {
    e.preventDefault();
    for (const [k, v] of new FormData(e.currentTarget)) filtres[k] = Number(v) || 0;
    $("#modal").close();
    refresh();
  };
}
function historique() {
  ouvrir(
    "Recherches récentes",
    recents.length
      ? recents
          .map(
            (s, i) =>
              `<button class="histRow" data-prev="${i}">${ic("clock-3")} <span>${esc(s)}</span> ${ic("arrow-up-right")}</button>`,
          )
          .join("") +
          '<button class="textBtn details actions" data-clearhist>Effacer l’historique</button>'
      : "<p>Aucune recherche enregistrée dans cet onglet.</p>",
  );
}
function frais(f) {
  return f.frais === null ? "Non précisés" : dh(f.frais);
}
function durees() {
  return `<div class="period" role="group" aria-label="Durée estimée">${[6, 12, 24, 36].map((m) => `<button data-month="${m}" aria-pressed="${m === periode}">${m} mois</button>`).join("")}</div>`;
}
function formule(f, p) {
  if (!p) return "Le tarif mensuel reste à confirmer.";
  const termes = [];
  if (p.debut) termes.push(p.debut + " × " + dh(f.promo.mensuel));
  if (periode > p.debut) termes.push(periode - p.debut + " × " + dh(f.tarif));
  if (f.frais) termes.push(dh(f.frais) + " de frais");
  return termes.join(" + ");
}
function remarque(f, p) {
  if (!p) return "Tarif à confirmer auprès de l’opérateur.";
  const infos = [];
  if (p.minimum)
    infos.push("Engagement minimal de " + p.minimum + " mois, supérieur à la durée simulée.");
  if (f.ref === "F26" || f.ref === "F27") infos.push("Prix de la box à ajouter.");
  else if (p.incomplet) infos.push("Frais non précisés exclus.");
  return infos.join(" ");
}
function estimation(id) {
  const f = get(id),
    p = projection(f, periode);
  $("#calcul").innerHTML = `<div class="line"><b>Estimation</b>${durees()}</div>
    <div class="big">${p ? dh(p.total) : "Sur demande"}</div><p>${formule(f, p)}</p>
    ${remarque(f, p) ? `<small>${remarque(f, p)}</small>` : ""}`;
}
function detail(id) {
  const f = get(id);
  ouvrir(
    "Détail de l’offre",
    `<div id="fiche" data-id="${id}">${fournisseur(f)}
  <h3>${f.offre}</h3><div class="spec">${avantages(f)}</div><p>${f.conditions}</p>
  <div class="pair"><span>Tarif mensuel</span><b>${dh(f.tarif)}</b></div>
  <div class="pair"><span>Frais ponctuels connus</span><b>${frais(f)}</b></div>
  <div id="calcul"></div>
  <div class="line actions"><a class="textBtn" href="${src(f)}" target="_blank" rel="noopener">${ic("file-text")} PDF · p. ${f.page} ${ic("external-link", 15)}</a>
  <button class="primary" data-pick="${id}">${choix.includes(id) ? "Retirer du comparateur" : "Ajouter au comparateur"}</button></div></div>`,
  );
  estimation(id);
}
function comparatif() {
  const items = choix.map(get);
  $("#comparateur").innerHTML =
    `<div class="pageTitle"><h1>Comparateur<span>.</span></h1><p>Simulez vos dépenses pour une ligne, sur la durée de votre choix.</p></div>
  ${!items.length ? `<div class="empty">${ic("scale", 38)}<h3>Quelles offres souhaitez-vous comparer ?</h3><p>Cochez « Comparer » sur une à trois fiches pour estimer leurs coûts.</p><a href="#offres" class="primary">Explorer les offres ${ic("arrow-right")}</a></div>` : tableau(items)}`;
}
function tableau(items) {
  const couts = items.map((f) => projection(f, periode)),
    montants = couts.filter(Boolean).map((p) => p.total),
    max = Math.max(1, ...montants);
  const ecart = montants.length > 1 ? Math.max(...montants) - Math.min(...montants) : null;
  const message =
    ecart === null
      ? ""
      : ecart === 0
        ? "Les coûts chiffrés sont identiques sur " + periode + " mois."
        : "Écart entre les coûts chiffrés sur " + periode + " mois · " + dh(ecart);
  const ligne = (lib, fn) =>
    `<tr><th scope="row">${lib}</th>${items.map((f, i) => `<td>${fn(f, couts[i])}</td>`).join("")}</tr>`;
  return `<div class="line compareTools">${durees()}<div class="toolBtns"><button class="textBtn" data-exportsel>${ic("download")} CSV</button><button class="textBtn" data-print>${ic("printer")} Imprimer</button>
  <button class="textBtn" data-empty>Vider</button></div></div>
  ${message ? `<div class="difference">${ic("chart-column")}<strong>${message}</strong></div>` : ""}
  <div class="scroll"><table><thead><tr><th><a href="#offres" class="textBtn details">${ic("arrow-left")} ${items.length < 3 ? "Ajouter une offre" : "Explorer"}</a></th>
  ${items.map((f) => `<th scope="col"><div class="line">${fournisseur(f)}<button class="square" aria-label="Retirer ${f.offre}" data-remove="${f.ref}">${ic("x")}</button></div><h3>${f.offre}</h3></th>`).join("")}</tr></thead><tbody>
  ${ligne("Coût sur " + periode + " mois", (f, p) => (p ? `<b class="total">${dh(p.total)}</b><div class="bar"><i style="width:${(p.total / max) * 100}%"></i></div><small>${formule(f, p)}</small>` : "Tarif à confirmer"))}
  ${ligne("Moyenne par mois", (_, p) => (p ? dh(p.moyenne) : "—"))}
  ${ligne("Tarif habituel", (f) => dh(f.tarif))}
  ${ligne("Frais ponctuels", frais)}
  ${ligne("Volume", (f) => (f.go ? f.go + " Go" : "—"))}
  ${ligne("Débit annoncé", (f) => (f.debit ? fmt(f.debit) + " Mb/s" : "—"))}
  ${ligne("Appels", (f) => (f.heures ? f.heures + " h" : "—"))}
  ${ligne("Conditions", (f, p) => esc(f.conditions) + " <small>" + remarque(f, p) + "</small>")}
  ${ligne("Source", (f) => `<a class="textBtn details" href="${src(f)}" target="_blank" rel="noopener">Page ${f.page} ${ic("external-link", 15)}</a>`)}
  </tbody></table></div>
  <p class="note">Le calcul additionne les mensualités et les frais ponctuels chiffrés. Les montants non renseignés sont exclus. Un tiret indique une caractéristique non précisée ou sans objet.</p>
  ${new Set(items.map((f) => f.client)).size > 1 ? '<p class="note">Ces offres concernent des clientèles différentes. Vérifiez votre éligibilité.</p>' : ""}`;
}
function catalogues() {
  $("#catalogues").innerHTML =
    `<div class="pageTitle"><h1>Catalogues<span>.</span></h1><p>Accédez aux brochures qui documentent les 31 offres.</p></div>
    <div class="catalogs">${Object.entries(RESEAUX)
      .map(([op, nom]) => {
        const n = CATALOGUE.filter((f) => f.reseau === op).length;
        return `<article class="card">${marque(op)}<h3>${nom}</h3><p>${n} offres · ${{ iam: 31, orange: 4, inwi: 62 }[op]} pages PDF</p>
      <div class="line foot"><a href="${fichierPdf(op)}" target="_blank" rel="noopener" class="textBtn details">Ouvrir ${ic("external-link")}</a>
      <a class="textBtn" href="${fichierPdf(op)}" download="${op}.pdf">${ic("download")} Télécharger</a></div></article>`;
      })
      .join("")}</div>
    <article class="method"><h2>Sources et méthode</h2>
    <p>Les 31 fiches tarifaires sont reprises du jeu de données de <strong>Telecom AI Advisor</strong>. Les pages citées correspondent aux trois brochures ci-dessus. Ces tarifs peuvent évoluer. Le catalogue inwi utilisé couvre les particuliers, ceux d’Orange Maroc et de Maroc Telecom portent sur les entreprises.</p>
    <h3>Ordre des offres</h3><p>Le tri « Sélection » présente d’abord une offre par opérateur, sur la base du tarif le plus bas. À prix égal, le volume de données puis le débit départagent les offres. Le budget s’applique au tarif mensuel habituel. Toute offre de prix inconnu est exclue si un plafond est défini.</p>
    <h3>Calcul des dépenses</h3><p>Le simulateur additionne les mensualités, les promotions et les frais ponctuels chiffrés pour une ligne. Pour ADSL Xtra, les 12 premiers mois coûtent 149 DH chacun, puis le tarif passe à 199 DH. Avec 100 DH de matériel, le montant sur un an est de 1 888 DH. Les montants inconnus restent à confirmer. Une durée simulée plus courte qu’un engagement ne signifie pas que le contrat peut être résilié à cette échéance.</p></article>`;
}
function csv(liste, duree) {
  const titres = [
    "Référence",
    "Opérateur",
    "Offre",
    "Clientèle",
    "Tarif mensuel (DH)",
    "Go",
    "Appels (h)",
    "Mb/s",
    "Frais indiqués (DH)",
    "Mois",
    "Coût estimé (DH)",
    "Conditions",
    "Limites du calcul",
    "PDF",
    "Page",
  ];
  const lignes = liste.map((f) => {
    const p = projection(f, duree);
    return [
      f.ref,
      RESEAUX[f.reseau],
      f.offre,
      f.client,
      f.tarif,
      f.go,
      f.heures,
      f.debit,
      f.frais,
      duree,
      p?.total,
      f.conditions,
      remarque(f, p),
      f.reseau + ".pdf",
      f.page,
    ];
  });
  const corps = [titres, ...lignes]
    .map((row) => row.map((x) => '"' + String(x ?? "").replaceAll('"', '""') + '"').join(";"))
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\uFEFF" + corps], { type: "text/csv;charset=utf-8" }));
  a.download = "Onde-" + duree + "-mois.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function naviguer() {
  page = ["offres", "catalogues", "comparateur"].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "offres";
  all(".page").forEach((el) => (el.hidden = el.id !== page));
  all("nav a").forEach((a) =>
    a.setAttribute("aria-current", a.dataset.page === page ? "page" : "false"),
  );
  if ($("#modal").open) $("#modal").close();
  if (page === "comparateur") comparatif();
  else if (page === "catalogues") catalogues();
  else refresh(false);
  majSelection();
  window.scrollTo(0, 0);
}
$("#search").onsubmit = (e) => {
  e.preventDefault();
  recherche($("#q").value);
};
$("#q").oninput = (e) => {
  if (!e.target.value && filtres.texte) recherche("");
};
for (const k of ["client", "op", "tri"])
  $("#" + k).onchange = (e) => {
    filtres[k] = e.target.value;
    refresh();
  };
$("#budget").onclick = () => reglages(true);
$("#more").onclick = () => reglages(false);
$("#hist").onclick = historique;
$("#export").onclick = () => csv(resultat, 12);
$("#modal").onclick = (e) => {
  if (e.target === $("#modal")) {
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      e.target.close();
  }
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.quick) recherche(d.quick, true);
  if ("service" in d) {
    filtres.service = d.service;
    refresh();
  }
  if (b.id === "reset" || "reset" in d) {
    filtres = { ...base };
    refresh();
  }
  if (d.add) ajouter(d.add);
  if (d.pick) {
    if (choix.length === 3 && !choix.includes(d.pick)) {
      if (!$("#fiche .limite"))
        $("#fiche").insertAdjacentHTML(
          "beforeend",
          '<p class="limite" role="alert">Retirez une des trois offres pour en ajouter une autre.</p>',
        );
    } else if (ajouter(d.pick)) $("#modal").close();
  }
  if (d.remove) ajouter(d.remove);
  if ("empty" in d) {
    choix = [];
    sauver();
    majSelection();
    if (page === "comparateur") comparatif();
  }
  if (d.detail) detail(d.detail);
  if ("plus" in d) {
    limite += 9;
    refresh(false);
  }
  if ("close" in d) $("#modal").close();
  if ("wipe" in d) all("#prefs input").forEach((el) => (el.value = ""));
  if (d.cap) $("#prefs input").value = d.cap;
  if ("prev" in d) {
    $("#modal").close();
    recherche(recents[+d.prev], true);
  }
  if ("clearhist" in d) {
    recents = [];
    sauver();
    $("#modal").close();
    toast("Historique effacé");
  }
  if (d.month) {
    periode = +d.month;
    if ($("#modal").open) estimation($("#fiche").dataset.id);
    else comparatif();
  }
  if ("exportsel" in d) csv(choix.map(get), periode);
  if ("print" in d) window.print();
});
window.addEventListener("hashchange", naviguer);
naviguer();
// Le même bouton reste dans le flux sur les petits écrans.
const etroit = window.matchMedia("(max-width:760px)");
function placeExport() {
  (etroit.matches ? $("#exportSmall") : $(".serviceLine")).append($("#export"));
}
etroit.addEventListener("change", placeExport);
placeExport();
