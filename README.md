# Silksong

**La soie et l'abîme habillent votre bibliothèque Steam.**

Thème Steam pour [Millennium](https://steambrew.app/), inspiré de **Hollow Knight: Silksong**.

[Page de présentation](https://saruteki.github.io/silksong/) · [Télécharger silksong-theme.zip](https://github.com/SaruTeki/silksong/raw/main/silksong-theme.zip) · [Installation](#installation) · [Après une mise à jour Steam](#après-une-mise-à-jour-steam)

`Steam` `Millennium` `Thème 1.4.0` `Polices incluses` `Thème de fan non officiel`

![Aperçu du thème Silksong : la bibliothèque Steam en verre sarcelle, avec les Hornet sur les panneaux](images/preview.jpg)

Silksong remplace le fond de la bibliothèque par une peinture « soie et abîme » — nuit sarcelle, brume cramoisie, fils de soie dorés — et pose du verre teinté sur les panneaux, les cartes et les fenêtres. Deux illustrations officielles de Hornet passent la tête par-dessus les rebords, et les fenêtres Amis, chat, Réglages Steam et Propriétés du jeu partagent les mêmes couleurs : sarcelle abysse, cramoisi laqué, or antique et os.

## Ce que le thème change

| Bibliothèque | Fenêtres | Finitions |
| --- | --- | --- |
| Fond vectoriel « soie et abîme » | Amis : fond, en-tête, favoris et lignes d'amis | Barre du haut en verre, onglet actif cramoisi |
| Barre latérale et panneau principal en verre teinté | Chat : onglets, messages, saisie et bouton d'envoi | Menus, infobulles, notifications et dialogues à bordure dorée |
| Pages de jeux : bouton Jouer cramoisi, ruban « À la une », succès dorés | Réglages Steam et Propriétés du jeu : barre latérale, onglet actif, cartes, interrupteurs, boutons radio et listes | Titres en Cinzel, interface en Alegreya Sans |

- **Les Hornet** : Hornet de face (48 px) sur le coin haut droit de la barre latérale de la Bibliothèque, Hornet penchée (55 px) sur le coin haut droit du panneau principal, Hornet de face (44 px) sur le bord bas des favoris de la fenêtre Amis. Elles ne prennent pas les clics et s'adaptent à la taille de la fenêtre.
- **Toutes les pages de jeux** : le fond flou natif est atténué pour laisser le thème visible. Le contenu sous le bandeau reste visible même avec le plugin Hide What's New activé, sans modifier ce plugin.
- **Boutique et Communauté** : ces pages web Steam gardent leurs propres couleurs ; le thème habille la barre du haut, les menus et les dialogues autour.
- **Réglages et Propriétés** : les règles communes aux deux fenêtres sont fusionnées dans `css/base.css` ; chaque fenêtre garde ses retouches propres.

## Installation

1. Décompresser `silksong-theme.zip` dans `Steam/millennium/themes/` : l'archive contient déjà le dossier `silksong/`. Pour suivre les mises à jour du dépôt, cloner plutôt celui-ci sous ce nom : `git clone https://github.com/SaruTeki/silksong.git silksong`.
2. Dans Steam : **Millennium > Paramètres > Thèmes**, choisir **Silksong**, puis recharger l'interface quand Steam le propose.
   - Raccourci : ouvrir `steam://millennium/settings/themes/enable/silksong` (menu Démarrer, ou `steam.exe steam://millennium/settings/themes/enable/silksong`).

## Désactivation

Dans **Millennium > Paramètres > Thèmes**, choisir le thème par défaut ou Lumina, puis recharger l'interface. Rien d'autre n'est modifié dans Steam.

## Après une mise à jour Steam

Steam met parfois à jour son interface et renomme les classes CSS de ses fenêtres. Une partie de l'habillage peut alors disparaître jusqu'à ce que le thème soit adapté. Pour le savoir vite, le thème fournit un outil de contrôle : `tools/check-theme.js`.

1. Ouvrir Steam avec le thème Silksong actif.
2. Dans un terminal, dans le dossier du thème, lancer :

   ```
   node tools/check-theme.js
   ```

   Node.js 22 ou plus récent est nécessaire. Si le débogage distant de Millennium utilise un autre port que 8080 : `node tools/check-theme.js --port 8081` (ou la variable `STEAM_CDP_PORT`).
3. Lire les lignes : `[OK]`, `[ÉCHEC]` ou `[IGNORÉ]`. Un `[IGNORÉ]` n'est pas une erreur (élément absent de la vue actuelle, fenêtre fermée). Le script ne modifie rien dans Steam et renvoie le code de sortie 1 dès qu'un contrôle échoue.

Le script lit les styles calculés dans Steam (port de débogage distant, 127.0.0.1:8080) et vérifie : les variables et la police du thème, le fond « soie et abîme », la barre latérale en verre, les Hornet, les étagères de l'accueil et leur masque, la page de jeu (bouton cramoisi, masque du bandeau, contenu visible), le « Résumé post-partie », et, si elles sont ouvertes, les fenêtres Amis, chat, Propriétés du jeu et Réglages.

Si un `[ÉCHEC]` apparaît après une mise à jour : redémarrer Steam une fois, puis relancer le contrôle. Si l'échec persiste, une classe Steam a changé ; il faut la retrouver dans les fichiers de Steam (`Steam/steamui/`, dossier `css/` pour les feuilles de style) et la remplacer dans `css/library.css`, `css/base.css` ou `css/friends.css`. Par exemple, si « Fond « soie et abîme » » échoue, la classe du fond (`.sVA9AvgOey4-`) n'est plus la bonne.

## Compatibilité

- Prévoir Millennium et l'interface Bibliothèque récente de Steam (barre du haut sur deux rangées).
- Le thème est indépendant de Lumina : il ne charge aucun de ses fichiers.
- Les pages Boutique et Communauté sont des pages web Steam : elles gardent leurs propres couleurs bleu marine. L'habillage du thème (barre du haut, barre du bas, menus, infobulles, barres de défilement et fenêtres de dialogue) s'applique autour.
- Le plugin Hide What's New, s'il est activé, continue de masquer sa section « Nouveautés » dans l'accueil de la Bibliothèque ; le thème empêche seulement son masquage erroné du contenu des pages de jeux.
- Testé sur Steam / Millennium avec l'accueil de la Bibliothèque, la page Silksong, la page d'autres jeux (Dead by Daylight), la fenêtre Réglages Steam (Compte, Téléchargements, Interface, Bibliothèque, Stockage, En jeu, Notifications), la fenêtre Propriétés du jeu, la fenêtre de chat, la liste de contacts, la Boutique et la Communauté.

## Contenu

```
silksong/
  skin.json               configuration Millennium (thème, images, patches)
  README.md               ce fichier
  css/base.css            variables, polices, menus, infobulles, boutons, réglages Steam, propriétés du jeu, Hornet
  css/fonts.css           déclarations @font-face locales
  css/library.css         fenêtre principale : fond, barre du haut, panneaux, accueil, page de jeu
  css/friends.css         fenêtres Amis et chat
  friends.custom.css      fichier vide (évite un 404 ; les fenêtres Amis et chat sont stylées par css/friends.css)
  friends.custom.js       fichier vide (évite un 404 ; aucun script perso pour la fenêtre Amis)
  libraryroot.custom.css  fichier vide (évite un 404 dans la fenêtre Réglages)
  libraryroot.custom.js   fichier vide (évite un 404 dans la fenêtre Réglages)
  js/hornets.js           placement des Hornet
  tools/check-theme.js    contrôle rapide du thème (à lancer avec Node.js ; voir « Après une mise à jour Steam »)
  images/
    backdrop.svg          fond « soie et abîme » (vectoriel)
    hornet-peek-front.webp Hornet officielle de face qui passe la tête par-dessus un bord
    hornet-peek-lean.webp  Hornet officielle penchée qui passe la tête par-dessus un bord
    preview.jpg           aperçu du thème
  fonts/                  Cinzel et Alegreya Sans (woff2, latin + latin-ext) et licences OFL
docs/                     page de présentation (GitHub Pages), hors archive du thème
silksong-theme.zip        archive prête à décompresser dans Steam/millennium/themes/
```

## Crédits

- Thème créé par **Arya** (SaruTeki) pour son usage personnel. Thème de fan non officiel.
- **Hollow Knight: Silksong** et **Hornet** appartiennent à **Team Cherry**. Les deux illustrations de Hornet qui passent la tête par-dessus un bord sont les visuels officiels fournis pour ce thème.
- Polices : **Cinzel** (Natanael Gama) et **Alegreya Sans** (Huerta Tipográfica), sous licence SIL Open Font License 1.1 (voir `fonts/OFL-Cinzel.txt` et `fonts/OFL-AlegreyaSans.txt`).
