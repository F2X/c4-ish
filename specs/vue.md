# Visualisation

Intention : As an electronics engineer, I want to view the architecture of an existing KiCad project without opening KiCad or any other CAD tool, so that I can understand and document it for design verification.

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

Question : quand le schéma ne dit pas quels composants forment un bloc, l'outil doit-il les regrouper automatiquement d'après leurs connexions ?
