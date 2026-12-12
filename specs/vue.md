# Visualisation

Intent: As an electronics engineer, I want an architecture model of an existing KiCad project, generated from its files and organised in functional blocks and the interfaces between them, viewable without KiCad or any other CAD tool, so that I can understand how the design works and document it for design verification. Reproducing every schematic element is not a goal.

## Cas : comprendre une petite carte d'un coup d'œil

Une ingénieure électronique reçoit le dossier KiCad d'une petite carte, sans avoir KiCad installé.
Le schéma tient sur une seule page. Elle veut voir les grandes fonctions de la carte
(alimentation, microcontrôleur, capteur…) et comment elles se parlent, sans lire chaque
composant un par un.

| Règle | Priorité |
|---|---|
| REQ-VUE-0jvk L'outil ouvre un projet KiCad, tel qu'on le reçoit, sans que KiCad soit installé. | |
| REQ-VUE-dhm0 Pour un schéma d'une seule page, la vue montre des blocs, un par fonction de la carte. | |
| REQ-VUE-me43 Chaque composant du schéma appartient à un seul bloc, et aucun n'est oublié. | |
| REQ-VUE-g46d Un trait relie deux blocs quand ils partagent au moins un fil, et il porte le nom des signaux qui y passent. | |
| REQ-VUE-rcm5 Chaque bloc affiche son nombre de composants, et leur liste quand on le sélectionne. | |
| REQ-VUE-yq2s Sur un schéma d'une seule page, chaque groupe que l'auteur a créé dans KiCad devient un bloc, au nom du groupe, ou « Groupe sans nom » s'il n'en a pas. | |
| REQ-VUE-wb0h Les composants qui ne sont dans aucun groupe forment un bloc à part « Hors groupe ». | |
| REQ-VUE-ngn8 Un composant que le fichier place dans deux groupes qui ne s'emboîtent pas est rangé dans « Hors groupe » et signalé « Dans plusieurs groupes ». | |
| REQ-VUE-saz9 Quand l'auteur n'a créé aucun groupe, l'outil propose un regroupement d'après les connexions, que l'utilisateur confirme ou change. | |
| REQ-VUE-j9t0 Tant qu'il n'est pas confirmé, un regroupement proposé montre ses blocs marqués « Proposé ». | |
| REQ-VUE-ymes Un regroupement confirmé par l'utilisateur est retenu d'une ouverture à l'autre. | |
| REQ-VUE-pccw Un groupe qui contient d'autres groupes devient un bloc qui s'ouvre sur un bloc par sous-groupe, comme une sous-page. | |
| REQ-VUE-9pp9 Dans un tel bloc, les composants qui ne sont dans aucun de ses sous-groupes forment un bloc à part « Hors sous-groupe ». | |
| REQ-VUE-dea6 Un fil qui relie deux blocs sans étiquette posée par l'auteur est un signal sans nom : le trait porte le nombre de signaux sans nom, à côté du nom des autres. | |
| REQ-VUE-367c Sélectionner un trait montre, pour chaque signal sans nom, les broches qu'il relie, par repère du composant et numéro de broche. | |
| REQ-VUE-180t L'outil n'invente jamais de nom pour un signal que l'auteur n'a pas nommé. | |
| [REQ-VUE-ex5f] | |
| [REQ-VUE-r0jy] | |
| [REQ-VUE-0dmc] | |

## Cas : descendre dans un schéma réparti sur plusieurs pages

Une ingénieure électronique reçoit le dossier KiCad d'une carte, sans avoir KiCad installé.
L'auteur a rangé le schéma en pages imbriquées : la page principale montre un rectangle par
sous-page, chacun nommé, et une sous-page peut elle-même contenir des sous-pages. Elle veut
voir d'abord les grandes fonctions de la carte, ouvrir l'une d'elles pour voir ce qu'elle
contient, puis remonter.

| Règle | Priorité |
|---|---|
| REQ-VUE-d8dv Quand le schéma est réparti en sous-pages, chaque sous-page de la page principale devient un bloc, au nom que l'auteur lui a donné. | |
| REQ-VUE-r0jy Ouvrir un bloc qui contient des sous-pages affiche une vue de même forme, un bloc par sous-page : on descend d'un niveau. | |
| REQ-VUE-0dmc La vue montre toujours où l'on se trouve (par exemple `Carte › Alimentation`) et permet de remonter d'un niveau. | |
| REQ-VUE-vabx Les composants posés sur la page principale, hors de toute sous-page, forment un bloc à part « Hors sous-pages ». | |
| REQ-VUE-cvpj Quand le projet a plusieurs pages principales, le plus haut niveau de la vue montre un bloc par page principale, au nom que l'auteur lui a donné. | |
| REQ-VUE-g8m3 Les règles sur la page principale valent pour chacune d'elles. | |
| REQ-VUE-bsdg Le nombre de composants d'un bloc compte aussi ceux de toutes ses sous-pages. | |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-me43] | |
| [REQ-VUE-g46d] | |
| [REQ-VUE-rcm5] | |

## Cas : ouvrir un dossier où il manque une sous-page

Une ingénieure électronique reçoit le dossier KiCad d'une carte, sans avoir KiCad installé.
Le schéma est rangé en pages imbriquées, chaque sous-page étant un fichier à part ; sur la
page principale, le rectangle de chaque sous-page porte ses points de connexion, qui nomment
les fils qui en entrent et en sortent. L'auteur a oublié l'un de ces fichiers. Elle veut
quand même voir la carte et savoir ce qui manque.

| Règle | Priorité |
|---|---|
| REQ-VUE-dmdd Si une sous-page manque, l'outil ouvre quand même le projet et montre tout le reste. | |
| REQ-VUE-a44v Le bloc de la sous-page manquante apparaît, marqué en toutes lettres « Sous-page manquante », avec le nom du fichier attendu. | |
| REQ-VUE-4g6v Les traits de ce bloc vers les autres restent affichés, d'après les points de connexion dessinés sur la page principale. | |
| REQ-VUE-265b Le nombre de composants du bloc manquant s'affiche « inconnu », et le total de la carte est signalé incomplet. | |
| REQ-VUE-9agn À l'ouverture, un message liste les fichiers manquants. | |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-d8dv] | |
| [REQ-VUE-g46d] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-bsdg] | |

## Cas : repérer les oublis de câblage

Une ingénieure électronique doit vérifier une carte avant sa fabrication, à partir du dossier
KiCad et sans avoir KiCad installé. Le schéma est rangé en pages imbriquées, et l'auteur
marque les fils d'alimentation avec des symboles d'alimentation (comme le 3,3 V ou la masse).
Elle veut que la vue lui montre ce qui a été oublié, sans relire chaque composant.

| Règle | Priorité |
|---|---|
| REQ-VUE-bftj Un composant dont aucune patte n'est reliée à un fil est signalé « Non relié », sur son bloc et dans la liste du bloc, sauf si l'auteur a marqué toutes ses pattes non connectées. | |
| REQ-VUE-es47 Un composant dont une partie seulement des pattes est reliée à un fil, et dont une autre patte n'est reliée à aucun fil sans que l'auteur l'ait marquée non connectée, est signalé « Patte non reliée », avec le nombre de pattes concernées. | |
| REQ-VUE-we3m Les trous de fixation, les logos et les repères d'alignement ne sont pas des composants : ils ne sont ni comptés, ni listés, ni signalés « Non relié ». | |
| REQ-VUE-t608 Les trous de fixation et les logos ne sont pas dessinés dans la vue. | |
| REQ-VUE-ke4h Un bloc dont le contenu est connu et où n'entre aucun fil marqué comme alimentation par l'auteur est signalé « Sans alimentation ». | |
| REQ-VUE-nq7r Quand aucun fil de la carte n'est marqué comme alimentation, le contrôle « Sans alimentation » n'est pas fait : aucun bloc n'est signalé, et le résumé des signalements le dit en une ligne. | |
| REQ-VUE-w79b Chaque signalement dit en mots ce qui ne va pas, jamais par la seule couleur. | |
| REQ-VUE-jsxp Un résumé liste tous les signalements de la carte ; choisir une ligne montre le bloc concerné. | |
| [REQ-VUE-d8dv] | |
| [REQ-VUE-me43] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-g46d] | |

## Cas : voir un produit fait de deux cartes reliées par un câble

Une ingénieure électronique reçoit un produit fait de deux cartes, sans avoir KiCad installé.
Chaque carte est un projet KiCad à part ; un câble relie un connecteur de l'une à un
connecteur de l'autre, et aucun des deux dossiers ne décrit le câble lui-même. Elle veut
voir le produit entier sur une seule vue, ce qui passe dans le câble, puis le détail de
chaque carte.

| Règle | Priorité |
|---|---|
| REQ-VUE-srac L'outil ouvre ensemble plusieurs projets KiCad d'un même produit, et la vue la plus haute montre un bloc par carte, au nom de son projet. | |
| REQ-VUE-4rek Ouvrir le bloc d'une carte montre les blocs de cette carte, comme si elle était ouverte seule. | |
| REQ-VUE-kzwv Un trait relie deux cartes quand un câble branche un connecteur de l'une sur un connecteur de l'autre, et il porte le nom des signaux qui passent dans le câble. | |
| REQ-VUE-j962 Quand les deux cartes nomment différemment le même fil du câble, le trait montre les deux noms. | |
| REQ-VUE-gve9 Quand les dossiers ne disent pas quel connecteur est branché sur lequel, l'outil demande à l'utilisateur de l'indiquer. | |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-g46d] | |
| [REQ-VUE-0dmc] | |

## Cas : exporter la vue pour un rapport de revue de conception

Une ingénieure électronique prépare la revue de conception d'une carte, sans avoir KiCad
installé, et écrit un rapport auquel elle veut joindre la vue de l'architecture. Dans KiCad,
l'auteur a rempli le cartouche du schéma : nom du projet, révision et date. Elle veut un
export qu'un relecteur comprenne sans l'outil, même imprimé.

| Règle | Priorité |
|---|---|
| REQ-VUE-f0mg La vue affichée s'exporte en image et en PDF. | |
| REQ-VUE-56e0 L'export reproduit le niveau affiché, avec le chemin (par exemple `Carte › Alimentation`) écrit en titre. | |
| REQ-VUE-ksk5 L'export porte le titre du cartouche, la révision et la date inscrites par l'auteur dans KiCad, et la date de l'export. | |
| REQ-VUE-fmfg Les signalements restent lisibles dans l'export, y compris imprimé en noir et blanc. | |
| REQ-VUE-vf46 Un seul PDF peut contenir tous les niveaux de la carte, un niveau par page. | |
| [REQ-VUE-0dmc] | |
| [REQ-VUE-w79b] | |

## Cas : ouvrir un dossier qui ne s'ouvre pas du tout

Une ingénieure électronique choisit un dossier dans l'outil, sans avoir KiCad installé. Un
projet KiCad se compose d'un fichier de projet, le point d'entrée, et d'une page principale
d'où partent les éventuelles sous-pages. Ici, rien ne peut s'afficher : le dossier ne contient
aucun projet KiCad, ou la page principale est abîmée ou introuvable. Elle veut comprendre
pourquoi et savoir quoi faire.

| Règle | Priorité |
|---|---|
| REQ-VUE-p1ct Quand le projet ne peut pas s'ouvrir du tout, l'outil affiche un message d'erreur en pleine page, à la place de la vue. | |
| REQ-VUE-k231 Le message dit la raison en mots simples, et elle change selon le cas : aucun projet KiCad, projet dans l'ancien format de KiCad 4 ou 5, page principale abîmée, page principale introuvable. | |
| REQ-VUE-y3jh Le message nomme le dossier ou le fichier en cause. | |
| REQ-VUE-ysfg Le message dit quoi faire ensuite : choisir un autre dossier, ou redemander le fichier à l'auteur. | |
| REQ-VUE-4b6x Quand la page principale est abîmée, aucune vue partielle n'est montrée. | |
| [REQ-VUE-0jvk] | |

## Cas : ouvrir un fichier enregistré par une version de KiCad non prise en charge

Une ingénieure électronique ouvre une carte dans l'outil, sans avoir KiCad installé. KiCad
change son format de fichier d'une version à l'autre, et chaque fichier indique la version
qui l'a enregistré ; l'outil ne sait lire qu'une liste de versions. Le schéma est rangé en
pages imbriquées, et l'un des fichiers vient d'une version que l'outil ne lit pas. Elle veut
savoir ce qui est refusé, pourquoi, et quelles versions marchent.

| Règle | Priorité |
|---|---|
| REQ-VUE-bbhn L'outil affiche la liste des versions de KiCad qu'il sait lire. | |
| REQ-VUE-0cx8 L'outil lit au moins les fichiers de la version la plus récente de KiCad. | |
| REQ-VUE-ntmy Une sous-page d'une version non prise en charge est refusée : son bloc est marqué « Version de KiCad non prise en charge » avec le nom du fichier, et le reste de la carte s'affiche. | |
| REQ-VUE-1f7b Quand la page principale vient d'une version non prise en charge, le message d'erreur en pleine page donne cette raison. | |
| REQ-VUE-j88k Chaque refus pour version donne la version trouvée et les versions prises en charge. | |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-p1ct] | |
| [REQ-VUE-y3jh] | |

## Cas : ouvrir une carte dont un fichier est illisible faute de droits

Une ingénieure électronique ouvre une carte depuis un dossier partagé, sans avoir KiCad
installé. Le schéma est rangé en pages imbriquées, chaque page dans son propre fichier. Tous
les fichiers sont là, mais l'un d'eux est protégé par des droits d'accès qui ne la concernent
pas : l'outil le voit, mais ne peut pas le lire. Elle veut voir ce qui est lisible, savoir ce
qui ne l'est pas, et savoir quoi faire.

| Règle | Priorité |
|---|---|
| REQ-VUE-6bd9 Un fichier de sous-page présent mais illisible est signalé en erreur : son bloc est marqué « Fichier illisible » avec le nom du fichier, et le reste de la carte s'affiche. | |
| REQ-VUE-ay3m Le nombre de composants d'un bloc illisible s'affiche « inconnu », et le total de la carte est signalé incomplet. | |
| REQ-VUE-wj13 À l'ouverture, un message liste les fichiers illisibles. | |
| REQ-VUE-tqh8 Quand la page principale est illisible, le message d'erreur en pleine page donne cette raison. | |
| REQ-VUE-atn9 Le message dit que l'accès au fichier est refusé et invite à demander l'accès à la personne qui a partagé le dossier. | |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-p1ct] | |
| [REQ-VUE-y3jh] | |

## Cas : vérifier le câblage d'une carte dont un bloc a un contenu inconnu

Avant la fabrication, une ingénieure électronique vérifie le câblage d'une carte sans avoir
KiCad installé : l'outil signale les composants reliés à aucun fil et les blocs où n'entre
aucun fil d'alimentation. Le schéma est rangé en pages imbriquées, et une sous-page manque
dans le dossier : du bloc correspondant, on ne connaît que les points de connexion. Elle ne
veut pas de fausse alerte sur ce bloc, mais elle veut savoir qu'il n'a pas été vérifié.

| Règle | Priorité |
|---|---|
| REQ-VUE-4rdp Un bloc dont la sous-page manque est exclu des contrôles « Sans alimentation » et « Non relié ». | |
| REQ-VUE-zx24 Il en va de même pour un bloc illisible ou d'une version de KiCad non prise en charge : tout bloc au contenu inconnu est exclu des contrôles. | |
| REQ-VUE-3wck Le résumé des signalements indique chaque bloc non contrôlé, avec la raison. | |
| [REQ-VUE-a44v] | |
| [REQ-VUE-4g6v] | |
| [REQ-VUE-jsxp] | |
| [REQ-VUE-ke4h] | |

## Cas : voir une carte dont deux blocs réutilisent le même fichier de sous-page

Une ingénieure électronique ouvre une carte qui pilote deux moteurs identiques, sans avoir
KiCad installé. Le circuit d'un moteur est dessiné une seule fois, dans un fichier de
sous-page, et la page principale l'utilise deux fois, sous deux noms. Sur la carte fabriquée,
chaque utilisation a ses propres composants, avec ses propres repères. Elle veut voir la carte
telle qu'on la fabrique, et savoir que les deux blocs sont le même dessin.

| Règle | Priorité |
|---|---|
| REQ-VUE-5thg Quand deux sous-pages renvoient au même fichier, chacune devient un bloc avec ses propres composants. Ces composants comptent dans le total de la carte autant de fois que le fichier est utilisé. | |
| REQ-VUE-vw3m Dans chaque bloc, les composants portent les repères de leur copie. | |
| REQ-VUE-1h6w Chaque bloc indique qu'il réutilise un fichier commun, avec le nom du fichier et les noms des autres blocs qui l'utilisent. | |
| [REQ-VUE-d8dv] | |
| [REQ-VUE-me43] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-bsdg] | |

## Cas : exporter la vue d'une carte dont le cartouche est incomplet

Une ingénieure électronique prépare une revue de conception sans avoir KiCad installé, et
exporte la vue pour le rapport. L'auteur du schéma a laissé vides certaines cases du
cartouche, le cadre d'identification du plan : révision et date. Elle ne veut pas que l'outil
invente ces valeurs, et elle veut que le rapport montre qu'elles manquent.

| Règle | Priorité |
|---|---|
| REQ-VUE-gckg Quand le cartouche n'a pas de révision, l'export n'écrit rien à sa place et porte l'avertissement « Révision non renseignée dans KiCad ». | |
| REQ-VUE-j9qf Quand le cartouche n'a pas de date, l'export n'écrit rien à sa place et porte l'avertissement « Date non renseignée dans KiCad ». | |
| REQ-VUE-kzsf Quand le cartouche n'a pas de titre, l'export n'écrit rien à sa place et porte l'avertissement « Titre non renseigné dans KiCad ». | |
| REQ-VUE-5fq4 Chaque information manquante du cartouche apparaît aussi dans le résumé des signalements de la vue. | |
| [REQ-VUE-ksk5] | |
| [REQ-VUE-f0mg] | |
| [REQ-VUE-fmfg] | |
| [REQ-VUE-jsxp] | |

## Cas : voir une carte dont des sous-pages n'ont pas de nom ou portent le même nom

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Le schéma est rangé en
pages imbriquées, et chaque sous-page devient un bloc au nom que l'auteur lui a donné. Mais
deux sous-pages portent le même nom, et une autre n'en a pas. Elle veut pouvoir distinguer
chaque bloc, et savoir que les noms posent problème.

| Règle | Priorité |
|---|---|
| REQ-VUE-qk4w Une sous-page sans nom devient un bloc qui porte le nom de son fichier, marqué « Sans nom dans KiCad ». | |
| REQ-VUE-k1nq Quand deux sous-pages d'une même page portent le même nom, leurs deux blocs sont marqués « Nom en double » et affichent chacun le nom de leur fichier. | |
| REQ-VUE-xzj6 Ces deux signalements apparaissent dans le résumé des signalements de la vue. | |
| REQ-VUE-xhe5 Dans le chemin affiché en haut de la vue, un bloc sans nom ou au nom en double est désigné par son nom suivi du nom de son fichier. | |
| [REQ-VUE-d8dv] | |
| [REQ-VUE-0dmc] | |
| [REQ-VUE-jsxp] | |

## Cas : voir un produit dont l'utilisateur a mal indiqué le branchement du câble

Une ingénieure électronique ouvre ensemble les deux cartes d'un produit, reliées par un câble,
sans avoir KiCad installé. Les dossiers ne disent pas quel connecteur est branché sur lequel :
elle l'indique elle-même, et se trompe de connecteur. Elle veut être alertée de l'erreur, sans
que l'outil change son choix à sa place.

| Règle | Priorité |
|---|---|
| REQ-VUE-2gvj Quand les deux connecteurs appariés par l'utilisateur n'ont pas le même nombre de broches, le trait du câble est marqué « Nombres de broches différents », avec le nombre de broches de chacun. | |
| REQ-VUE-4g6q La broche de blindage d'un connecteur ne compte pas dans la comparaison du nombre de broches. | |
| REQ-VUE-7efm Quand le câble amène une alimentation d'une carte sur la masse ou sur une autre alimentation de l'autre carte, le trait est marqué « Alimentation croisée », avec le nom des deux fils. | |
| REQ-VUE-s3w4 L'outil ne corrige jamais de lui-même l'appariement indiqué par l'utilisateur, mais peut en proposer un. | |
| REQ-VUE-4d3m L'utilisateur peut modifier à tout moment l'appariement qu'il a indiqué. | |
| REQ-VUE-g9jt Ces signalements apparaissent dans le résumé des signalements de la vue. | |
| [REQ-VUE-gve9] | |
| [REQ-VUE-kzwv] | |
| [REQ-VUE-j962] | |
| [REQ-VUE-jsxp] | |

## Cas : voir une carte dont les blocs sont reliés sans fil dessiné

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. L'auteur n'a pas tiré
de fils pour l'alimentation : il a posé dans chaque bloc des symboles d'alimentation de même
nom, et il a relié un signal de redémarrage par une étiquette globale. Pour KiCad, ces
éléments de même nom forment un seul fil. Elle veut voir ces liaisons sans que la vue soit
noyée sous les traits d'alimentation.

| Règle | Priorité |
|---|---|
| REQ-VUE-aajx Deux blocs partagent aussi un fil quand ils portent chacun un symbole d'alimentation qui n'est pas marqué local, ou une étiquette globale, du même nom, même sans fil dessiné entre eux. | |
| REQ-VUE-xqb1 Les alimentations et la masse ne sont pas dessinées en traits entre les blocs : chaque bloc affiche la liste des alimentations qu'il reçoit. | |
| REQ-VUE-k2z4 Un symbole d'alimentation posé dans un bloc compte comme un fil d'alimentation qui entre dans ce bloc. | |
| REQ-VUE-37mg L'outil ne cherche pas quel bloc produit une alimentation : un bloc qui la reçoit n'est jamais signalé parce qu'aucun bloc ne la produit. | |
| REQ-VUE-gsx5 Deux fils dont les noms ne diffèrent que par les majuscules sont deux fils différents : « SDA » et « sda » ne relient pas deux blocs. | |
| REQ-VUE-601h Sur un schéma d'une seule page, des étiquettes locales de même nom relient aussi les blocs entre eux. Sur des pages différentes, elles ne les relient pas. | |
| REQ-VUE-a5qe Une patte d'alimentation invisible relie le composant au fil d'alimentation du même nom, et compte comme un fil d'alimentation qui entre dans son bloc. | |
| REQ-VUE-ejb5 Une étiquette ou un symbole qui ne touche aucun fil ne relie rien. | |
| REQ-VUE-86c2 Quand deux fils ne diffèrent que par les majuscules, ils sont signalés « Noms proches » dans le résumé des signalements. | |
| [REQ-VUE-g46d] | |
| [REQ-VUE-ke4h] | |

## Cas : compter les composants d'une carte qui porte aussi des symboles sans rôle de composant

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Un bloc annonce plus
d'éléments qu'il n'a de vrais composants : l'auteur y a posé des symboles d'alimentation, qui
ne sont que des étiquettes de fil. La carte porte aussi des points de test et des repères
d'alignement pour la machine de pose. Elle veut que le nombre de composants corresponde à ce
qui sera monté sur la carte.

| Règle | Priorité |
|---|---|
| REQ-VUE-w5w7 Un symbole dont le repère commence par « # » (symbole d'alimentation, drapeau d'alimentation) n'est pas un composant : il n'est ni compté, ni listé, ni signalé. | |
| REQ-VUE-0dc6 Un symbole marqué « Exclure de la carte » dans KiCad n'est pas un composant : il n'est ni compté, ni listé, ni signalé. | |
| REQ-VUE-040m Un point de test qui n'est qu'une pastille du circuit imprimé, sans pièce montée, n'est ni compté ni listé. | |
| REQ-VUE-q00t Un point de test qui est une pièce montée (picot, boucle) est compté et listé comme un composant. | |
| REQ-VUE-hhcy Un point de test qui est une pièce montée (picot, boucle) est soumis au contrôle « Non relié » ; une pastille ne l'est pas. | |
| REQ-VUE-v5ya Un point de test dont l'empreinte n'est pas renseignée est compté, et signalé « Point de test sans empreinte » dans le résumé des signalements. | |
| [REQ-VUE-me43] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-bftj] | |
| [REQ-VUE-jsxp] | |

## Cas : voir une carte dont un composant a ses parties réparties sur plusieurs blocs

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Un circuit intégré
regroupe plusieurs fonctions dans un seul boîtier, et l'auteur a dessiné chacune de ses
parties sur une sous-page différente. Sur la carte fabriquée, il n'y a qu'une seule puce.
Elle veut que le compte des composants reflète la carte, et savoir où se trouve chaque partie.

| Règle | Priorité |
|---|---|
| REQ-VUE-r431 Un composant dont les parties sont réparties dans plusieurs blocs compte une seule fois, dans le total de la carte comme dans celui de tout bloc qui contient plusieurs de ses parties. | |
| REQ-VUE-5rrq Ce composant appartient au bloc qui contient sa partie de plus petit numéro. | |
| REQ-VUE-02j8 Les autres blocs où apparaît une de ses parties la listent avec la mention « Partie de <repère>, compté dans <bloc> », sans la compter. | |
| REQ-VUE-kckm Partager un composant ne crée pas de trait entre deux blocs. | |
| [REQ-VUE-me43] | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-bsdg] | |
| [REQ-VUE-g46d] | |

## Cas : exporter une carte dont les pages n'ont pas le même cartouche

Une ingénieure électronique exporte la vue d'une carte pour une revue de conception, sans
avoir KiCad installé. Dans KiCad, chaque page a son propre cartouche : l'auteur a mis à jour
la révision et la date de la page principale, mais pas celles d'une sous-page. Elle veut savoir
quelle révision porte l'export, et être alertée de l'écart.

| Règle | Priorité |
|---|---|
| REQ-VUE-1kz3 Le titre du cartouche, la révision et la date de l'export viennent du cartouche de la page principale de la carte, quel que soit le niveau exporté. | |
| REQ-VUE-radn Quand une sous-page a une révision ou une date différente de celles de la page principale, elle est signalée « Cartouche différent » dans le résumé des signalements, avec les deux valeurs. | |
| REQ-VUE-rmkr Pour un produit de plusieurs cartes, l'export de la vue la plus haute porte le nom, la révision et la date de chaque carte. | |
| REQ-VUE-1e2d Une sous-page dont le fichier sert à plusieurs blocs n'est signalée « Cartouche différent » qu'une fois, avec la liste de ces blocs. | |
| [REQ-VUE-ksk5] | |
| [REQ-VUE-56e0] | |
| [REQ-VUE-srac] | |
| [REQ-VUE-jsxp] | |

## Cas : voir un produit dont l'appariement du câble a été proposé par l'outil sans être confirmé

Une ingénieure électronique ouvre ensemble les deux cartes d'un produit, reliées par un câble,
sans avoir KiCad installé. Les dossiers ne disent pas quel connecteur est branché sur lequel :
l'outil le lui demande et suggère une réponse. Pressée, elle ferme la question sans confirmer,
puis exporte la vue. Elle ne veut pas que la suggestion passe pour un fait établi.

| Règle | Priorité |
|---|---|
| REQ-VUE-1yy0 Quand l'outil demande quel connecteur est branché sur lequel, il peut présenter un appariement proposé, que l'utilisateur confirme ou change. | |
| REQ-VUE-bsvd Tant qu'il n'est pas confirmé, un appariement proposé est dessiné marqué « Proposé », distinct d'un appariement confirmé. | |
| REQ-VUE-htvy L'outil ne propose jamais un appariement qui serait signalé « Alimentation croisée ». | |
| REQ-VUE-2atr L'export d'une vue qui contient un appariement non confirmé le montre avec la mention « Proposé, non confirmé ». | |
| REQ-VUE-kdt2 L'outil ne propose un appariement qu'entre deux connecteurs de même nombre de broches qui ont au moins un nom de signal en commun. | |
| [REQ-VUE-gve9] | |
| [REQ-VUE-s3w4] | |
| [REQ-VUE-4d3m] | |
| [REQ-VUE-kzwv] | |

## Cas : voir un produit dont personne n'a indiqué le branchement du câble

Une ingénieure électronique ouvre ensemble les deux cartes d'un produit, sans avoir KiCad
installé. Les dossiers ne disent pas quel connecteur du câble est branché sur lequel, et
l'outil n'a aucune réponse à suggérer. Elle ne connaît pas la réponse et ferme la question.
Elle veut quand même voir et exporter les deux cartes, sans que le manque passe inaperçu.

| Règle | Priorité |
|---|---|
| REQ-VUE-zaey Quand l'utilisateur ferme la question de l'appariement sans répondre et que l'outil n'a rien proposé, les cartes s'affichent sans trait de câble entre elles, avec la mention « Câble non indiqué ». | |
| REQ-VUE-k9zq « Câble non indiqué » apparaît dans le résumé des signalements, et choisir cette ligne repose la question de l'appariement. | |
| REQ-VUE-h9nv L'export d'une vue où le câble n'est pas indiqué porte la mention « Câble non indiqué ». | |
| [REQ-VUE-gve9] | |
| [REQ-VUE-1yy0] | |
| [REQ-VUE-4rek] | |
| [REQ-VUE-jsxp] | |

## Cas : rouvrir un produit dont le branchement du câble a déjà été indiqué

Une ingénieure électronique a ouvert ensemble les deux cartes d'un produit, sans avoir KiCad
installé, et a indiqué quel connecteur du câble est branché sur lequel. Elle rouvre le produit
les jours suivants, pendant que l'auteur continue de modifier ses cartes, puis le transmet à
un collègue. Les dossiers KiCad appartiennent à l'auteur : elle ne doit pas les modifier.

| Règle | Priorité |
|---|---|
| REQ-VUE-ex5f L'outil ne modifie jamais les fichiers des projets KiCad qu'il ouvre. | |
| REQ-VUE-k78p L'outil retient, d'une ouverture à l'autre, les projets ouverts ensemble et l'appariement confirmé du câble. | |
| REQ-VUE-r619 Un appariement proposé par l'outil et jamais confirmé n'est pas retenu. | |
| REQ-VUE-qtq6 Quand un projet a changé depuis (connecteur disparu, nombre de broches différent), l'appariement retenu est gardé et signalé « Appariement à revoir ». | |
| REQ-VUE-8b95 L'utilisateur peut enregistrer les projets ouverts ensemble et leur appariement dans un fichier à part, et le transmettre à un collègue qui retrouve la même vue. | |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-srac] | |
| [REQ-VUE-gve9] | |
| [REQ-VUE-4d3m] | |

## Cas : ouvrir une carte dont un fichier de sous-page est abîmé

Une ingénieure électronique reçoit le dossier d'une carte et l'ouvre sans avoir KiCad
installé. Le schéma est rangé en pages imbriquées. Le fichier d'une sous-page est bien dans
le dossier, mais il est abîmé : vide, coupé pendant l'envoi, ou pas un fichier KiCad. Elle
veut voir le reste de la carte, savoir quel fichier pose problème, et quoi faire.

| Règle | Priorité |
|---|---|
| REQ-VUE-7zcm Un fichier de sous-page présent mais abîmé (vide, coupé, ou qui n'est pas un fichier KiCad) est signalé en erreur : son bloc est marqué « Fichier abîmé » avec le nom du fichier, et le reste de la carte s'affiche. | |
| REQ-VUE-tv60 Le nombre de composants d'un bloc abîmé s'affiche « inconnu », et le total de la carte est signalé incomplet. | |
| REQ-VUE-26gt Le message d'ouverture qui liste les fichiers illisibles liste aussi les fichiers abîmés, chacun avec sa raison. | |
| REQ-VUE-56y5 Pour un fichier abîmé, le message invite à redemander le fichier à l'auteur. | |
| [REQ-VUE-zx24] | |
| [REQ-VUE-wj13] | |
| [REQ-VUE-4b6x] | |
| [REQ-VUE-0jvk] | |

## Cas : voir un bloc dont une seule des sous-pages manque

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Le schéma est rangé en
pages imbriquées sur deux niveaux : un bloc contient trois sous-pages, dont deux sont là et
une manque dans le dossier. Depuis la vue d'ensemble, sans ouvrir le bloc, elle veut savoir
s'il est complet et si ce qui est connu a bien été vérifié.

| Règle | Priorité |
|---|---|
| REQ-VUE-cp52 Quand un bloc contient une sous-page au contenu inconnu, son nombre de composants compte ceux qui sont connus et est signalé incomplet. | |
| REQ-VUE-7cpe Ce bloc reste soumis aux contrôles « Sans alimentation » et « Non relié » pour son contenu connu ; seule la sous-page au contenu inconnu en est exclue. | |
| REQ-VUE-8m37 Ce bloc porte, dès le niveau au-dessus, la mention du nombre de ses sous-pages au contenu inconnu. | |
| [REQ-VUE-bsdg] | |
| [REQ-VUE-265b] | |
| [REQ-VUE-zx24] | |
| [REQ-VUE-ke4h] | |

## Cas : ouvrir un dossier qui contient plusieurs projets KiCad

Une ingénieure électronique reçoit le dossier d'une carte et l'ouvre sans avoir KiCad
installé. L'auteur y a laissé deux projets, par exemple une ancienne et une nouvelle version,
et rien ne dit lequel est le bon. Elle veut regarder la bonne version, et que son export de
revue dise laquelle elle a regardée.

| Règle | Priorité |
|---|---|
| REQ-VUE-gjkk Quand le dossier ouvert contient plusieurs projets KiCad, l'outil demande à l'utilisateur lequel ouvrir, en les listant par leur nom de fichier. | |
| REQ-VUE-kse7 L'outil n'en choisit jamais un de lui-même, même si un seul est plus récent. | |
| REQ-VUE-ztdt La vue et ses exports nomment le fichier projet ouvert. | |
| REQ-VUE-jxts L'utilisateur peut ensuite ouvrir les autres projets du dossier ensemble, s'il le souhaite, comme les cartes d'un même produit. | |
| [REQ-VUE-0jvk] | |
| [REQ-VUE-srac] | |
| [REQ-VUE-k231] | |

## Cas : ouvrir une sous-page dont l'auteur a regroupé les composants

Une ingénieure électronique ouvre une carte répartie en sous-pages, sans avoir KiCad installé.
La sous-page « Alimentation » n'a pas de sous-page à elle, mais l'auteur y a créé des groupes
dans KiCad, un par circuit qui fabrique une tension. Elle ouvre le bloc « Alimentation » et veut
voir ces briques plutôt qu'une liste à plat de ses composants.

| Règle | Priorité |
|---|---|
| REQ-VUE-8mh4 Ouvrir le bloc d'une sous-page qui n'a pas de sous-page, mais où l'auteur a créé des groupes, affiche un bloc par groupe, au nom du groupe, ou « Groupe sans nom » s'il n'en a pas. | |
| REQ-VUE-yvxj Dans ce bloc, les composants qui ne sont dans aucun groupe forment un bloc à part « Hors groupe ». | |
| REQ-VUE-43pv Une sous-page sans sous-page ni groupe ne s'ouvre pas sur d'autres blocs : l'outil n'y propose pas de regroupement, et on voit sa liste de composants. | |
| [REQ-VUE-pccw] | |
| [REQ-VUE-me43] | |
| [REQ-VUE-rcm5] | |

## Cas : ouvrir une sous-page qui a des sous-pages et des composants posés directement sur elle

Une ingénieure électronique ouvre une carte répartie en sous-pages, sans avoir KiCad installé.
La sous-page « Alimentation » a deux sous-pages à elle, et l'auteur a aussi posé quelques
composants directement dessus : le connecteur d'entrée, un fusible, des condensateurs. Elle ouvre
le bloc « Alimentation » et veut savoir où sont ces composants.

| Règle | Priorité |
|---|---|
| REQ-VUE-gjxq Ouvrir le bloc d'une sous-page qui a des sous-pages montre aussi un bloc « Hors sous-pages », avec les composants posés directement sur elle. | |
| [REQ-VUE-vabx] | |
| [REQ-VUE-r0jy] | |
| REQ-VUE-mhzf À tout niveau, un groupe de l'auteur fait de composants posés hors des sous-pages devient un bloc à côté des blocs de sous-pages. « Hors sous-pages » ne garde que les composants qui ne sont dans aucun groupe. | |
| [REQ-VUE-me43] | |

## Cas : voir une carte dont un groupe ne contient aucun composant

Une ingénieure électronique ouvre une carte d'une seule page, sans avoir KiCad installé. L'auteur
y a créé des groupes, dont un qui ne contient que le logo et un texte, et un autre qui ne contient
que des trous de fixation. Elle veut savoir si ces groupes apparaissent dans la vue.

| Règle | Priorité |
|---|---|
| REQ-VUE-4n2g Un groupe qui ne contient ni composant ni sous-page (seulement du texte, des dessins, des logos ou des trous de fixation) ne devient pas un bloc. | |
| [REQ-VUE-yq2s] | |
| [REQ-VUE-we3m] | |

## Cas : rouvrir une carte où l'auteur a créé des groupes après un regroupement confirmé

Une ingénieure électronique ouvre une carte d'une seule page, sans avoir KiCad installé. L'auteur
n'y avait créé aucun groupe : un lundi, elle confirme le regroupement que l'outil lui propose.
Le mardi, l'auteur crée des groupes dans KiCad. Elle rouvre le projet et veut savoir ce que devient
son regroupement.

| Règle | Priorité |
|---|---|
| REQ-VUE-aq7a Quand le schéma contient des groupes de l'auteur alors qu'un regroupement avait été confirmé, ce sont les groupes de l'auteur qui forment les blocs. | |
| REQ-VUE-syv6 Le regroupement confirmé est alors gardé à part, marqué « Obsolète », et l'utilisateur peut encore l'afficher. | |
| REQ-VUE-k7zc À cette ouverture, la vue signale en une ligne que les groupes de l'auteur remplacent le regroupement confirmé. | |
| [REQ-VUE-yq2s] | |
| [REQ-VUE-saz9] | |
| [REQ-VUE-ymes] | |

## Cas : savoir sur quel critère l'outil reconnaît un trou de fixation, un logo ou un repère

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. La carte porte des trous
de fixation, un logo et des repères d'alignement. Elle veut savoir comment l'outil les distingue
des composants, pour être sûre qu'aucune vraie pièce ne disparaît du compte.

| Règle | Priorité |
|---|---|
| REQ-VUE-vjse Un symbole qui n'a aucune patte et que l'auteur a exclu de la nomenclature est traité comme un trou de fixation, un logo ou un repère d'alignement. | |
| REQ-VUE-ppe4 Un composant qui n'a aucune patte mais figure dans la nomenclature est compté et listé, et n'est pas signalé « Non relié ». | |
| [REQ-VUE-we3m] | |
| [REQ-VUE-t608] | |
| [REQ-VUE-040m] | |

Source : mesure sur la bibliothèque de symboles KiCad 10.0.8 installée (22 911 symboles) et 12 schémas publics. Sur 63 symboles sans patte, 20 sont de vraies pièces ; sur les 38 sans patte et exclus de la nomenclature, un seul en est une (une vis).

## Cas : voir une carte dont une pièce a toutes ses pattes marquées non connectées

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Une entretoise métallique,
soudée sur la carte, a deux pattes, et l'auteur a marqué chacune « non connecté » : elle n'est
reliée à rien, exprès. Elle ne veut pas d'alerte pour une pièce que l'auteur a déclarée libre.

| Règle | Priorité |
|---|---|
| [REQ-VUE-bftj] | |
| [REQ-VUE-es47] | |

## Cas : voir une carte dont un composant est marqué « Ne pas monter »

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Dans le bloc « Capteur »,
qui a 10 composants, l'auteur a marqué une résistance « Ne pas monter » : sa place est prévue sur
le circuit imprimé, mais on ne la soude pas sur cette version. Elle veut savoir ce que le bloc
contient vraiment.

| Règle | Priorité |
|---|---|
| REQ-VUE-z0dk Un composant marqué « Ne pas monter » dans KiCad est compté et listé, avec la mention « Ne pas monter ». | |
| REQ-VUE-ypht Un composant posé dans une sous-page marquée « Ne pas monter » est traité comme s'il était marqué lui-même. | |
| REQ-VUE-61ha Un composant situé dans une zone que l'auteur a marquée « Ne pas monter » est traité comme s'il était marqué lui-même. | |
| [REQ-VUE-0dc6] | |

## Cas : voir une carte dont des composants ne sont pas encore numérotés

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. L'auteur n'a pas encore
lancé la numérotation : dans le bloc « Capteur », trois résistances portent toutes le repère
« R? », et une seule est reliée au trait qui va vers le bloc « Alimentation ». Elle veut savoir ce
que le bloc contient et quelle broche part où.

| Règle | Priorité |
|---|---|
| REQ-VUE-f8jz Un composant dont le repère finit par « ? » est compté et listé sous ce repère, avec la mention « Non numéroté ». | |
| REQ-VUE-yqnm Quand des composants ne sont pas numérotés, le résumé des signalements le dit, avec leur nombre. | |
| REQ-VUE-rdph Dans la liste des broches d'un trait, la broche d'un composant non numéroté est désignée par son repère, sa valeur et son numéro de broche, avec la mention « Non numéroté ». | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-367c] | |

## Cas : voir une carte où deux composants portent le même repère

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Par erreur, l'auteur a
donné le repère « R1 » à deux résistances : une de 10k dans le bloc « Capteur », une de 1k dans
le bloc « Radio ». Elle veut savoir si la carte est cohérente.

| Règle | Priorité |
|---|---|
| REQ-VUE-f7yf Deux composants qui portent le même repère et le même numéro de partie sont comptés comme deux composants. | |
| REQ-VUE-n23n Ils sont signalés « Repère en double », sur leur bloc et dans le résumé des signalements. | |
| [REQ-VUE-r431] | |

## Cas : distinguer deux composants qui portent le même repère

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Par erreur, l'auteur a
donné le repère « R1 » à deux résistances : une de 10k dans le bloc « Capteur », une de 1k dans
le bloc « Radio ». Un trait relie les deux blocs par la broche 2 de l'une et la broche 1 de
l'autre. Quand elle sélectionne ce trait, elle veut savoir de quelle résistance il s'agit.

| Règle | Priorité |
|---|---|
| REQ-VUE-hstk Partout où la vue cite un repère en double, elle l'accompagne de la valeur du composant et du nom de son bloc. | |
| [REQ-VUE-rcm5] | |
| [REQ-VUE-367c] | |

## Cas : voir une carte que l'auteur modifie pendant la lecture

Une ingénieure électronique a ouvert le projet d'une carte sans avoir KiCad installé. Pendant
qu'elle lit la vue, l'auteur corrige la carte et enregistre la sous-page « Alimentation », où il
ajoute un condensateur. Elle veut savoir que sa vue n'est plus à jour, sans perdre ce qu'elle est
en train de regarder.

| Règle | Priorité |
|---|---|
| REQ-VUE-sv2k Quand un fichier du projet change pendant que la vue est ouverte, la vue l'indique par « Projet modifié depuis l'ouverture », et l'utilisateur la recharge quand il le décide. | |
| [REQ-VUE-ex5f] | |

## Cas : rouvrir une carte où l'auteur a ajouté un composant après un regroupement confirmé

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. L'auteur n'y a créé aucun
groupe : un lundi, elle confirme le regroupement que l'outil lui propose. Le mardi, l'auteur
ajoute au schéma un condensateur relié au capteur, et elle rouvre la carte. Elle veut garder son
travail du lundi et savoir où est passé le nouveau composant.

| Règle | Priorité |
|---|---|
| REQ-VUE-ekz9 Un composant apparu depuis la confirmation est placé dans le bloc que l'outil propose d'après ses connexions, marqué « Proposé » tant que l'utilisateur ne l'a pas confirmé. | |
| [REQ-VUE-ymes] | |
| [REQ-VUE-j9t0] | |

## Cas : rouvrir une carte où l'auteur a supprimé des composants après un regroupement confirmé

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. L'auteur n'y a créé aucun
groupe : un lundi, elle confirme le regroupement que l'outil lui propose. Le bloc « Capteur »
contient trois composants, le petit bloc « Option » une seule résistance. Le mardi, l'auteur
supprime une résistance du bloc « Capteur » et celle du bloc « Option », et elle rouvre la carte.
Elle veut voir ce qui a changé depuis sa confirmation.

| Règle | Priorité |
|---|---|
| REQ-VUE-mebh Un composant supprimé depuis la confirmation disparaît de son bloc, et la vue signale en une ligne les composants retirés depuis la confirmation. | |
| REQ-VUE-pqyy Un bloc du regroupement confirmé qui n'a plus aucun composant disparaît, et la vue le signale. | |
| [REQ-VUE-ymes] | |

## Cas : rouvrir le même projet inchangé

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. L'auteur n'y a créé aucun
groupe : l'outil propose un regroupement, qu'elle ne confirme pas. Elle en envoie une capture à
un collègue, ferme l'outil, puis rouvre le lendemain le même projet, que personne n'a modifié.
Elle veut que la capture d'hier corresponde toujours à ce qu'elle voit.

| Règle | Priorité |
|---|---|
| REQ-VUE-35yv Deux ouvertures du même projet inchangé proposent le même regroupement. | |
| REQ-VUE-7xp9 Deux ouvertures du même projet inchangé placent les blocs au même endroit. | |
| REQ-VUE-99vm Deux exports du même projet inchangé, au même niveau, sont identiques, à la date de l'export près. | |
| [REQ-VUE-saz9] | |

## Cas : partager un regroupement confirmé avec l'équipe

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. L'auteur n'y a créé aucun
groupe : elle confirme le regroupement que l'outil lui propose, après y avoir déplacé deux
composants. Le projet est dans un dépôt que toute l'équipe partage, et un collègue ouvrira la
même carte le lendemain. Elle veut qu'il retrouve son regroupement.

| Règle | Priorité |
|---|---|
| REQ-VUE-fvax Un regroupement confirmé est enregistré dans un fichier à part, posé dans le dossier du projet, à côté des fichiers KiCad. | |
| [REQ-VUE-ymes] | |
| [REQ-VUE-ex5f] | |
| [REQ-VUE-8b95] | |

## Cas : confirmer un regroupement depuis un dossier en lecture seule

Une ingénieure électronique ouvre une carte sans avoir KiCad installé, depuis un dossier où elle
n'a pas le droit d'écrire, comme un partage réseau de l'équipe. L'auteur n'y a créé aucun
groupe : elle ajuste le regroupement proposé, puis le confirme. Elle veut garder son travail le
temps de sa lecture, et savoir qu'il ne sera pas enregistré.

| Règle | Priorité |
|---|---|
| REQ-VUE-x1b9 Quand le dossier du projet est en lecture seule, le regroupement est confirmé pour la durée de l'ouverture seulement, marqué « Non enregistré », et la vue dit pourquoi. | |
| [REQ-VUE-fvax] | |
| [REQ-VUE-ex5f] | |

## Cas : ouvrir chez un collègue un fichier de produit de plusieurs cartes

Une ingénieure électronique a ouvert ensemble les deux cartes d'un même produit, indiqué quels
connecteurs se branchent ensemble, et tout enregistré dans un fichier de produit. Elle l'envoie à
un collègue qui a cloné le même dépôt, avec les mêmes sous-dossiers, mais à un autre endroit de
son ordinateur. Il veut retrouver la même vue sans rien régler.

| Règle | Priorité |
|---|---|
| REQ-VUE-wxr6 Le fichier de produit désigne chaque carte par son chemin à partir de son propre dossier. | |
| [REQ-VUE-8b95] | |

## Cas : ouvrir un fichier de produit dont une carte est introuvable

Une ingénieure électronique envoie à un collègue le fichier de produit de deux cartes. Il
l'enregistre à côté de son clone du dépôt, mais n'a pas récupéré le dossier de la seconde carte,
rangé dans un autre dépôt. Il veut quand même voir ce qui est disponible, sans perdre ce qu'elle
a indiqué sur les connecteurs.

| Règle | Priorité |
|---|---|
| REQ-VUE-6frx Quand une carte du fichier de produit est introuvable, l'outil ouvre les autres cartes, et le bloc de la carte manquante est marqué « Carte introuvable », avec le chemin cherché. | |
| REQ-VUE-evzz Le nombre de composants de la carte introuvable s'affiche « inconnu », et le total du produit est signalé incomplet. | |
| REQ-VUE-2av5 Les appariements avec la carte introuvable sont gardés dans le fichier de produit, et la vue les marque « Non vérifiés ». | |
| [REQ-VUE-srac] | |

## Cas : revenir sur un regroupement confirmé trop tôt

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. L'auteur n'y a créé aucun
groupe : elle déplace une résistance d'un bloc proposé vers un autre, puis confirme le
regroupement trop tôt, alors qu'elle voulait encore séparer un bloc en deux. Elle veut reprendre
son travail sans le perdre, ou repartir de la proposition de départ.

| Règle | Priorité |
|---|---|
| REQ-VUE-cq9g L'utilisateur peut annuler une confirmation : le regroupement redevient « Proposé », avec ses ajustements, et le fichier à part ne le retient plus. | |
| REQ-VUE-sdzh L'utilisateur peut revenir à la proposition d'origine de l'outil, ce qui efface ses ajustements. | |
| [REQ-VUE-saz9] | |
| [REQ-VUE-j9t0] | |
| [REQ-VUE-fvax] | |

## Cas : supprimer un appariement indiqué par erreur

Une ingénieure électronique a ouvert ensemble les deux cartes d'un même produit et indiqué qu'un
connecteur de la première se branche sur un connecteur de la seconde. Elle l'a enregistré dans le
fichier de produit. L'auteur lui apprend ensuite qu'aucun câble ne relie les deux cartes. Elle ne
veut pas remplacer l'appariement par un autre : elle veut l'enlever.

| Règle | Priorité |
|---|---|
| REQ-VUE-e91r L'utilisateur peut supprimer un appariement qu'il a indiqué. | |
| REQ-VUE-nz30 Un appariement supprimé n'est plus retenu, ni d'une ouverture à l'autre, ni dans le fichier de produit. | |
| [REQ-VUE-4d3m] | |
| [REQ-VUE-k78p] | |

## Cas : indiquer qu'aucun câble ne relie deux cartes

Une ingénieure électronique a ouvert ensemble les deux cartes d'un même produit. Elle supprime
l'appariement qu'elle avait indiqué entre elles, parce que l'auteur lui a appris qu'aucun câble ne
les relie. Elle ne veut pas qu'on lui signale un câble manquant à chaque ouverture.

| Règle | Priorité |
|---|---|
| REQ-VUE-2yec L'utilisateur qui supprime un appariement peut indiquer qu'aucun câble ne relie ces cartes. Elles s'affichent alors sans trait de câble, avec la mention « Sans câble », et rien n'est signalé. | |
| [REQ-VUE-zaey] | |
| [REQ-VUE-k9zq] | |
| [REQ-VUE-h9nv] | |

## Cas : trouver une sous-page que l'auteur a placée dans un groupe

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Sur la page principale,
l'auteur a fait un groupe qui contient le rectangle d'une sous-page et une résistance posée à côté.
Elle veut savoir où trouver cette sous-page dans la vue.

| Règle | Priorité |
|---|---|
| REQ-VUE-3sk4 Une sous-page que l'auteur a placée dans un groupe devient un bloc à l'intérieur du bloc de ce groupe. | |
| REQ-VUE-pv2f Dans le bloc de ce groupe, les composants qui ne sont ni dans une sous-page ni dans un sous-groupe forment le bloc « Hors sous-groupe ». | |
| [REQ-VUE-pccw] | |
| [REQ-VUE-9pp9] | |
| [REQ-VUE-4n2g] | |

## Cas : distinguer deux groupes du même nom

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. L'auteur y a fait deux
groupes nommés « Capteur » : l'un contient le capteur de température, l'autre le capteur de
pression. Elle voit deux blocs et veut savoir lequel ouvrir.

| Règle | Priorité |
|---|---|
| REQ-VUE-2h63 Quand plusieurs groupes portent le même nom, chaque bloc est suivi du repère du composant de plus petit repère qu'il contient. | |
| [REQ-VUE-yq2s] | |

## Cas : repérer deux groupes du même nom

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. L'auteur y a fait deux
groupes nommés « Capteur ». Elle se demande s'il l'a voulu ou s'il s'est trompé, et veut le noter
dans ses remarques de revue.

| Règle | Priorité |
|---|---|
| REQ-VUE-pgyg Les blocs de groupes qui portent le même nom sont signalés « Nom de groupe en double ». | |
| REQ-VUE-njde Ce signalement apparaît dans le résumé des signalements de la vue. | |
| [REQ-VUE-2h63] | |

## Cas : repérer un bloc qui ne reçoit que la masse

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Le bloc du capteur ne
reçoit qu'un seul fil d'alimentation : la masse. Aucune tension positive n'y entre, le capteur ne
peut pas fonctionner, et c'est sans doute un oubli de l'auteur. Elle veut que la vue le lui
montre.

| Règle | Priorité |
|---|---|
| REQ-VUE-ge2v Un bloc qui ne reçoit que la masse est signalé « Sans alimentation ». | |
| REQ-VUE-ttzp Un fil d'alimentation est la masse quand son nom commence par `GND` ou `Earth`. | |
| [REQ-VUE-ke4h] | |
| [REQ-VUE-7efm] | |
| [REQ-VUE-xqb1] | |

## Cas : vérifier l'alimentation d'un bloc relié par une étiquette globale

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Dans la sous-page USB,
l'auteur n'a pas posé de symbole d'alimentation sur le 5 V qui arrive par la prise : il y a mis une
étiquette globale du même nom que le symbole d'alimentation posé dans le bloc d'alimentation. Elle
ne veut pas de fausse alerte quand le fil est marqué ailleurs, mais veut voir l'oubli quand il ne
l'est nulle part.

| Règle | Priorité |
|---|---|
| REQ-VUE-znwq Un fil est une alimentation dans tout bloc où il entre, dès qu'un symbole d'alimentation le marque quelque part sur la carte. | |
| [REQ-VUE-ke4h] | |
| [REQ-VUE-aajx] | |

## Cas : recevoir une proposition de regroupement sur une page où tout touche la masse

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. La page principale contient
trente composants, sans groupe de l'auteur, et tous touchent la masse ; la plupart touchent aussi le
3,3 V. Elle veut que l'outil lui propose des blocs qui ont un sens, pas un seul bloc qui contient
tout.

| Règle | Priorité |
|---|---|
| REQ-VUE-vzy6 Pour proposer un regroupement, l'outil ne tient compte ni des fils d'alimentation ni de la masse. | |
| REQ-VUE-296b Un composant qui n'est relié qu'à des alimentations ou à la masse est placé dans le bloc « Hors groupe » de la proposition. | |
| [REQ-VUE-saz9] | |
| [REQ-VUE-ttzp] | |

## Cas : voir les groupes d'une sous-page utilisée deux fois

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Le même fichier de schéma
sert aux deux voies d'un amplificateur stéréo, et l'auteur y a fait un groupe « Filtre ». Elle veut
trouver le filtre de chaque voie, avec ses propres composants, sans fausse alerte.

| Règle | Priorité |
|---|---|
| REQ-VUE-6zpk Dans une sous-page dont le fichier est utilisé plusieurs fois, chaque copie a ses propres blocs de groupe, avec les composants de cette copie. | |
| REQ-VUE-r7vh Des groupes de même nom qui sont dans des copies différentes d'une même sous-page ne sont pas signalés « Nom de groupe en double ». | |
| [REQ-VUE-5thg] | |
| [REQ-VUE-vw3m] | |
| [REQ-VUE-8mh4] | |
| [REQ-VUE-pgyg] | |

## Cas : voir un bloc de conception posé depuis une bibliothèque

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Pour l'entrée USB, l'auteur
a posé depuis une bibliothèque un morceau de schéma tout fait, que KiCad enregistre comme un groupe
sans nom relié à cette bibliothèque. Elle veut le retrouver comme un bloc, sous un nom qui lui dise
ce qu'il fait.

| Règle | Priorité |
|---|---|
| REQ-VUE-k7dx Un bloc de conception posé depuis une bibliothèque compte comme un groupe créé par l'auteur. | |
| REQ-VUE-dp5w Quand il n'a pas de nom, son bloc prend le nom du bloc de conception dans sa bibliothèque. | |
| [REQ-VUE-yq2s] | |
| [REQ-VUE-8mh4] | |

## Cas : revoir une version précise d'une carte à variantes

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. L'auteur y a défini deux
variantes : dans l'une, une résistance et le module Wi-Fi ne sont pas montés, dans l'autre ils le
sont. Elle doit revoir la version haut de gamme, et veut que son export dise de quelle version il
s'agit.

| Règle | Priorité |
|---|---|
| REQ-VUE-sdm2 L'utilisateur choisit la variante affichée. Sans choix, la vue montre les valeurs sans variante. La variante affichée est nommée dans la vue et dans l'export. | |
| [REQ-VUE-z0dk] | |

## Cas : savoir ce que contenait une sous-page manquante d'un projet KiCad 6

Une ingénieure électronique ouvre une carte faite avec KiCad 6, sans avoir KiCad installé. Le
fichier d'une sous-page manque, mais la page principale liste encore les composants de cette
sous-page, avec leur repère et leur valeur. Elle veut savoir quels composants manquent, pour le
dire à l'auteur.

| Règle | Priorité |
|---|---|
| REQ-VUE-5xny Quand la page principale liste encore les composants d'une sous-page manquante, le bloc de cette sous-page les liste avec leur repère et leur valeur, marqués « D'après la page principale », et en donne le nombre au lieu de « inconnu ». Le total de la carte reste signalé incomplet. | |
| [REQ-VUE-dmdd] | |
| [REQ-VUE-a44v] | |
| [REQ-VUE-265b] | |

## Cas : ouvrir une carte enregistrée par une version de développement de KiCad

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. L'auteur l'a enregistrée
avec une version de test de KiCad, pas encore sortie, qui écrit un numéro de format ne
correspondant à aucune version publiée. Elle veut comprendre pourquoi un fichier est refusé, ou
savoir qu'il a été lu malgré tout.

| Règle | Priorité |
|---|---|
| REQ-VUE-gmt0 Quand le numéro de format d'un fichier ne correspond à aucune version publiée de KiCad, le refus parle de « Version de développement de KiCad » et donne la version écrite dans le fichier et le numéro de format. | |
| REQ-VUE-yjjw Un fichier d'une version de développement plus ancienne qu'une version prise en charge est lu comme cette version, et marqué « Version de développement ». | |
| [REQ-VUE-ntmy] | |
| [REQ-VUE-j88k] | |

## Cas : ouvrir une carte dont une sous-page se contient elle-même

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Par erreur, l'auteur a posé
dans une sous-page un rectangle de sous-page qui renvoie au même fichier. Elle veut voir la carte
quand même, sans boucle infinie ni composants comptés plusieurs fois, et savoir où est l'erreur.

| Règle | Priorité |
|---|---|
| REQ-VUE-p4dg Une sous-page qui se contient elle-même, directement ou par d'autres sous-pages, n'est ouverte qu'une fois. Le bloc où la boucle revient est marqué « Sous-page en boucle », avec le nom du fichier, et le reste de la carte s'affiche. | |
| REQ-VUE-45pe Un bloc « Sous-page en boucle » n'est pas compté dans le total de la carte, et il est exclu des contrôles. | |
| [REQ-VUE-dmdd] | |
| [REQ-VUE-zx24] | |

## Cas : lire un trait qui porte un bus

Une ingénieure électronique ouvre une carte sans avoir KiCad installé. Le processeur et la mémoire
sont reliés par un bus de huit fils, que l'auteur a nommé d'une seule étiquette, et par un signal à
part. Elle veut un trait lisible, puis le détail des huit fils quand elle en a besoin.

| Règle | Priorité |
|---|---|
| REQ-VUE-wjv5 Les signaux d'un même bus apparaissent sur le trait sous le nom du bus, avec leur nombre. Sélectionner le trait montre chacun d'eux. | |
| [REQ-VUE-g46d] | |

## Cas : exporter un projet à plusieurs pages principales

Une ingénieure électronique ouvre un projet sans avoir KiCad installé. L'auteur y a mis deux pages
principales, chacune avec son cartouche, son titre et sa révision. Elle exporte la vue la plus
haute pour sa revue et veut que l'export dise de quelles révisions il s'agit, sans en cacher une.

| Règle | Priorité |
|---|---|
| REQ-VUE-97qz Quand le projet a plusieurs pages principales, l'export de la vue la plus haute porte le titre, la révision et la date du cartouche de chacune. | |
| [REQ-VUE-cvpj] | |
| [REQ-VUE-g8m3] | |
| [REQ-VUE-ksk5] | |
| [REQ-VUE-rmkr] | |
