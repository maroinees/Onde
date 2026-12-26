# Onde

Comparateur de 31 offres télécoms marocaines avec simulation du coût pour une ligne sur 6, 12, 24 ou 36 mois.

## Lancer le projet

1. Depuis GitHub, cliquer sur **Code → Download ZIP**, puis extraire l’archive dans un dossier.
2. Ouvrir `index.html` dans Firefox, Chrome ou Edge. Les fichiers du dossier doivent rester ensemble.
3. Pour étudier le code, ouvrir le dossier entier dans VS Code.

L’application fonctionne localement, hors connexion, sans compte ni installation. Les polices, les icônes et les trois brochures sont incluses. Le navigateur peut ouvrir un PDF dans un nouvel onglet ou le télécharger selon ses réglages.

## Un scénario à reproduire

1. Saisir « forfait 25 Go à 100 DH » et choisir **Rechercher**. Deux forfaits à 99 DH apparaissent. L’un est réservé aux particuliers, l’autre aux entreprises.
2. Cocher **Comparer** sur les deux fiches. Choisir **Comparer** dans la barre inférieure.
3. À 24 mois, les deux abonnements représentent 2 376 DH chacun, hors frais inconnus. Les volumes d’appels et les clientèles diffèrent.
4. Essayer « ADSL Xtra » après avoir effacé les filtres. Dans **Détails**, vérifier le passage de 1 888 DH à 12 mois à 4 276 DH à 24 mois. La première année bénéficie d’une promotion et le matériel n’est facturé qu’une fois.

**Exporter en CSV** inclut tous les résultats filtrés avec une projection sur 12 mois. Le bouton **CSV** du comparateur exporte uniquement les offres cochées avec la durée sélectionnée. L’historique conserve jusqu’à huit recherches pour la session de l’onglet si le navigateur autorise le stockage local de session.

## Données et attribution

La base commune des 31 fiches, leurs références F01 à F31 et les trois catalogues proviennent du projet **Telecom AI Advisor**. Révision de référence du dépôt d’origine — `48ca514f5e7ae62bfb4101fdadd3ce30c761cd02`. Les brochures conservent leurs crédits d’origine. Leur présence dans ce dossier est destinée à la consultation locale.

| Source | Fiches | Pages PDF utilisées |
| --- | ---: | --- |
| inwi, grand public | 12 | 32, 51, 57 |
| Orange Maroc, entreprises | 7 | 1, 2 |
| Maroc Telecom, entreprises | 12 | 3, 22, 23, 24, 26 |

Cette version utilise un moteur de règles en JavaScript. L’interface, la comparaison des coûts dans le temps et les tests ont été réalisés avec l’aide de ChatGPT. Pour une utilisation dans un travail universitaire, citer le jeu de données et cette aide, préciser les contributions personnelles et vérifier les conditions du cours.

## Hypothèses et limites

- Les fiches constituent un échantillon. Une recherche vide ne prouve pas qu’une offre n’existe pas. Les prix ne se mettent pas à jour automatiquement.
- Le plafond concerne la mensualité habituelle avant les frais ponctuels. Les minima de volume, d’appels et de débit s’appliquent ensemble. Les prix inconnus sont exclus quand un plafond est fixé.
- Le tri « Sélection » place une première fiche de chaque opérateur avant les autres résultats. Le tri par prix est strictement croissant, avec les tarifs inconnus à la fin.
- La projection additionne les mensualités et les frais ponctuels connus. Elle applique les 12 mois à tarif réduit d’ADSL Xtra et ne chiffre pas les suppléments inconnus. Une durée plus courte que l’engagement ne permet pas de déduire le coût de résiliation.
- Les unités sont le DH par mois, le Go, l’heure et le Mb/s. Les débits sont les valeurs annoncées dans les brochures. Les conditions restent à vérifier auprès des opérateurs.

## Organisation

| Chemin | Contenu |
| --- | --- |
| `index.html` et `style.css` | Accueil, navigation et présentation adaptative |
| `js/catalogue.js` | Fiches, montants, références, promotions et engagements |
| `js/moteur.js` | Analyse des requêtes, filtres, tris et projections |
| `js/interface.js` | Cartes, sélections, historique, liens PDF et export |
| `catalogues/` | Brochures PDF d’origine |
| `tests/regles.cjs` | 25 tests automatisés du moteur |
| `assembler.py` | Génération facultative de la version HTML autonome |

### Vérifications facultatives

Pour exécuter les tests, utiliser Node.js 20 ou plus récent dans le terminal du dossier.

```sh
node --test tests/regles.cjs
```

Pour régénérer le fichier HTML autonome après une modification, exécuter la commande ci-dessous avec Python 3.10 ou plus récent. Aucun paquet Python externe n’est nécessaire.

```sh
python assembler.py
```

Les polices DM Sans et Manrope sont distribuées sous licence SIL Open Font License. Les icônes proviennent de Lucide. Les textes de licence figurent dans `assets/`. L’illustration du paysage et le symbole d’Onde sont des dessins vectoriels propres à cette interface.
