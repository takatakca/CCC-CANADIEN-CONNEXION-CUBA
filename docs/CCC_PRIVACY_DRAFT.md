# CCC — Projet de politique de confidentialité

**Document de travail. Approbation en attente.** Les trois versions décrivent le fonctionnement envisagé pour Connexion Cuba. Les profils et la messagerie restent désactivés. Ce document doit être complété, approuvé puis publié avant toute collecte de renseignements personnels par CCC.

## Décisions à consigner avant publication

| Sujet | Éléments à confirmer dans les trois versions |
| --- | --- |
| Responsable et recours | Entité qui exploite CCC, coordonnées professionnelles vérifiées de Pierre Lévesque, procédure de demande et de plainte, recours et façon de vérifier l’identité. |
| Âge et visibilité | Méthode de vérification des 18 ans, nécessité de conserver la date de naissance, champs visibles par les autres membres et règles d’accès de la modération. |
| Destinataires et lieux | Services d’identité, d’hébergement, de vérification d’âge et de messagerie utilisés, renseignements transmis, lieux de traitement et possibilité d’accès hors Québec, y compris par les membres à l’étranger. |
| Conservation et suppression | Durée et motif par catégorie, y compris signalements, journaux et sauvegardes. Préciser ce qui arrive aux échanges et aux données de l’autre membre lors de la suppression d’un profil. |
| Contrôles à vérifier | Moyens d’activer et de retirer chaque choix, conséquences d’un refus, témoins et journaux techniques réels, preuve de retrait, protections en place et essais des demandes d’accès, de correction et de suppression. |
| Publication | Version, date d’entrée en vigueur, emplacement du lien avant la collecte et mode d’annonce des changements. Consigner la validation juridique et la décision de publication. |

Le contrat de l’API et le schéma de données décrivent le périmètre à vérifier. Le guide de la Commission d’accès à l’information du Québec sert de référence pour la rédaction. [Contrat CCC](CCC_API_V1_CONTRACT.md) · [Schéma CCC](CCC_DB_SCHEMA.md) · [Commission d’accès à l’information du Québec](https://www.cai.gouv.qc.ca/protection-renseignements-personnels/information-entreprises-privees/collecte-renseignements-personnels_entreprises)

## Français — Version proposée

### Qui peut utiliser Connexion Cuba ?

CCC s’adresserait aux personnes de 18 ans et plus. La création de profils et la messagerie sont actuellement désactivées.

### Comment CCC utiliserait-il vos renseignements ?

- **Compte et profil.** Lors de votre connexion, TAK Auth fournirait un identifiant de compte à CCC. Le formulaire vous demanderait un nom à afficher et votre date de naissance pour vérifier votre âge.
- **Choix de confidentialité.** CCC vous demanderait votre accord pour chaque utilisation proposée et enregistrerait votre choix, sa date et la version de l’avis présenté. Vous pourriez retirer votre accord à tout moment. Le retrait mettrait immédiatement fin à l’utilisation visée.
- **Lieu et suivi.** Le partage de votre ville ou région serait facultatif et désactivé par défaut. Vous pourriez le désactiver à tout moment pour masquer immédiatement cette information. CCC ne prévoit ni carte de vos déplacements ni suivi en arrière-plan. Les témoins facultatifs et les outils de suivi exigeraient votre accord préalable.
- **Conversations et sécurité.** Un intérêt réciproque permettrait d’échanger des messages avec l’autre membre. CCC conserverait les messages pour vous donner accès à la conversation. Un blocage empêcherait les échanges dans les deux sens. Si vous signalez un profil ou un message, les personnes chargées de la modération pourraient examiner le motif et les éléments signalés.

### Qui pourrait voir vos renseignements et pendant combien de temps ?

Le membre avec qui vous échangez pourrait se trouver hors Québec. Les renseignements visibles sur votre profil, les accès des prestataires, les lieux de traitement et les durées de conservation restent à confirmer avant l’ouverture.

### Comment exercer vos droits ?

Vous pourriez demander l’accès à vos renseignements, leur rectification ou leur suppression, retirer votre consentement ou déposer une plainte auprès de **Pierre Lévesque**, responsable de la protection des renseignements personnels. Ses coordonnées et la marche à suivre restent à confirmer avant l’ouverture.

## English — Proposed version

### Who can use Connexion Cuba?

CCC would be for people aged 18 and over. Profile creation and messaging are currently disabled.

### What information would CCC use and why?

- **Account and profile.** When you sign in, TAK Auth would provide CCC with an account identifier. The profile form would ask for a display name and your date of birth to check your age.
- **Privacy choices.** CCC would ask for your consent for each proposed use and record your choice, the date and the version of the notice you saw. You could withdraw your consent at any time. The use covered by that consent would stop immediately.
- **Location and tracking.** Sharing your city or region would be optional and off by default. You could turn it off at any time to hide that information immediately. CCC has no plans to map your movements or track you in the background. Optional cookies and tracking tools would require your prior consent.
- **Conversations and safety.** You could exchange messages with another member once you both express interest. CCC would store messages so you could access the conversation. Blocking would stop exchanges in both directions. If you report a profile or message, moderators could review your reason and the reported material.

### Who could see your information and how long would CCC keep it?

The person you message could be outside Québec. The profile details other members could see, service providers’ access, processing locations and retention periods still need to be confirmed before launch.

### How could you exercise your rights?

You could request access to your information, ask to correct or delete it, withdraw your consent or file a complaint with **Pierre Lévesque**, the privacy officer. His contact details and the request process still need to be confirmed before launch.

## Español — Versión propuesta

### ¿Quién podría usar Connexion Cuba?

CCC estaría destinado a personas de 18 años o más. La creación de perfiles y la mensajería están desactivadas por el momento.

### ¿Qué datos utilizaría CCC y para qué?

- **Cuenta y perfil.** Al iniciar sesión, TAK Auth proporcionaría a CCC un identificador de cuenta. El formulario le pediría un nombre para mostrar en su perfil y su fecha de nacimiento para comprobar su edad.
- **Opciones de privacidad.** CCC le pediría su consentimiento para cada uso propuesto y registraría su elección, la fecha y la versión del aviso que se le mostró. Podría retirar su consentimiento en cualquier momento. El uso correspondiente cesaría de inmediato.
- **Ubicación y seguimiento.** Compartir su ciudad o región sería opcional y estaría desactivado de forma predeterminada. Podría desactivar esta opción en cualquier momento para ocultar ese dato de inmediato. CCC no prevé mostrar sus desplazamientos en un mapa ni hacer un seguimiento de su ubicación en segundo plano. Las cookies opcionales y las herramientas de seguimiento requerirían su consentimiento previo.
- **Conversaciones y seguridad.** Podría intercambiar mensajes con otra persona cuando ambas hayan expresado interés. CCC guardaría los mensajes para que usted pudiera consultar la conversación. El bloqueo impediría los intercambios en ambos sentidos. Si denuncia un perfil o un mensaje, el equipo de moderación podría revisar el motivo y el contenido denunciado.

### ¿Quién podría ver sus datos y durante cuánto tiempo se conservarían?

La persona con quien intercambie mensajes podría estar fuera de Quebec. Queda por confirmar qué datos del perfil verían los demás miembros, a qué datos accederían los proveedores, dónde se tratarían y cuánto tiempo se conservarían. Estos puntos se definirían antes de la apertura.

### ¿Cómo podría ejercer sus derechos?

Podría solicitar el acceso a sus datos, pedir que se corrijan o eliminen, retirar su consentimiento o presentar una queja ante **Pierre Lévesque**, responsable de la protección de datos personales. Sus datos de contacto y el procedimiento de solicitud están pendientes de confirmación antes de la apertura.
