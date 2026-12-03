# Architecture du site Rendez-Vous

Ce document explique, sans détail d'installation répétitif, comment le domaine, Zoho, GitHub, OVH, les applications et les données sont reliés.

## En une phrase

Zoho fait connaître la destination du domaine, GitHub conserve le code, OVH héberge le site, Docker lance les logiciels, Caddy protège les connexions HTTPS et PostgreSQL conserve les données.

## Les quatre éléments principaux

### 1. Zoho : domaine et courrier

Zoho gère ou reçoit les réglages liés au domaine `rendez-vous-francais.com` :

- Les enregistrements DNS orientent le visiteur vers l'adresse OVH `51.79.165.1`.
- Les enregistrements mail conservent la réception et l'envoi via Zoho Mail.
- Zoho ne contient pas le code du site ni la base de données.
- Resend pourra envoyer les e-mails automatiques de réinitialisation de mot de passe.

### 2. GitHub : mémoire du code

Le dépôt `pimpudev/rendez-vous` conserve toutes les versions du site : pages publiques, compte étudiant, compte admin, sécurité, mise en forme et fichiers de démarrage.

GitHub ne sert pas directement le site. Il fournit une copie fiable du code que le VPS peut récupérer avec `git pull`.

### 3. OVH : hébergement du site

Le VPS OVH possède l'adresse publique `51.79.165.1` et utilise Ubuntu 26.04.

Il héberge :

- Caddy : accès HTTPS et redirection des visiteurs vers Next.js
- Next.js : affichage des pages et traitements côté serveur
- PostgreSQL : données du site
- Docker : isolation et lancement des logiciels
- UFW : pare-feu permettant principalement SSH, HTTP et HTTPS

### 4. Docker : installation regroupée

Docker fonctionne comme un ensemble de petites machines isolées sur le VPS :

| Conteneur | Fonction |
|---|---|
| `rendezvous-app-1` | Application Next.js |
| `rendezvous-db-1` | Base PostgreSQL |
| `rendezvous-caddy-1` | HTTPS, certificat SSL/TLS et redirection |

Les ports 3000 et 5432 ne sont pas exposés directement à Internet. Seuls les ports 80 et 443 passent par Caddy.

## Schéma de fonctionnement

```mermaid
flowchart LR
    Visitor[Visiteur] -->|1. Demande le domaine| ZohoDNS[Zoho DNS]
    ZohoDNS -->|2. Adresse 51.79.165.1| OVH[Serveur OVH]
    OVH --> Caddy[Caddy HTTPS]
    Caddy --> Next[Application Next.js]
    Next --> Database[(PostgreSQL)]
    GitHub[GitHub] -->|3. Nouvelle version| OVH
```

Le visiteur ne communique jamais directement avec PostgreSQL. Il passe obligatoirement par le domaine, Caddy puis Next.js.

## Technologies utilisées

| Technologie | Fonction simple |
|---|---|
| Next.js 16 | Affichage du site et traitement des formulaires côté serveur |
| React 19 | Interactions dans le navigateur |
| TypeScript | Vérification des données et du code |
| PostgreSQL 17 | Stockage durable des comptes, cours, réservations et groupes |
| Better Auth | Comptes e-mail/mot de passe, sessions et réinitialisation |
| Docker Compose | Démarrage et coordination des services |
| Caddy | Certificat HTTPS automatique et reverse proxy |
| Ubuntu 26.04 | Système d'exploitation du VPS |
| UFW | Filtre les connexions entrantes |
| Zoho | DNS et courrier |
| GitHub | Historique, sauvegarde du code et mises à jour |
| OVH | Adresse IP, serveur VPS et réseau |
| Resend | Envoi futur des e-mails de réinitialisation |

## Flux pour une page

1. Le visiteur ouvre `rendez-vous-francais.com`.
2. Le DNS Zoho indique l'adresse du VPS OVH.
3. Caddy reçoit la requête HTTPS.
4. Caddy transmet la requête au conteneur Next.js sur le port interne 3000.
5. Next.js lit les données nécessaires dans PostgreSQL.
6. La page est renvoyée au navigateur par Caddy.

## Flux pour une mise à jour

1. Une modification est validée sur GitHub.
2. Le développeur se connecte au VPS par SSH avec sa clé.
3. Le VPS reçoit le nouveau code avec `git pull`.
4. Docker reconstruit l'application Next.js.
5. Caddy continue de servir le domaine sans exposer les fichiers internes.

## Comptes du site

### Compte étudiant

L'étudiant peut :

- Créer un compte
- Se connecter
- Se déconnecter
- Demander une réinitialisation de mot de passe
- Consulter ses réservations et cours

Better Auth stocke les comptes et les sessions dans PostgreSQL. Les mots de passe ne sont pas conservés en clair.

### Compte admin

L'administrateur utilise l'identifiant `admin` dans le formulaire. L'adresse e-mail de Better Auth reste technique et privée côté interface.

Les opérations admin vérifient la session côté serveur. Une simple page ou un bouton masqué dans l'interface ne suffit pas : chaque API admin vérifie de nouveau les droits.

## Ce qui reste hors du navigateur

Les données sensibles et les secrets sont conservés côté serveur :

- Mot de passe PostgreSQL
- Secret Better Auth
- Clé API Resend
- Connexion SSH au VPS
- Sessions administrateur
- Adresses et notes des étudiants

Ces éléments ne doivent pas être placés dans le dépôt GitHub ni dans des variables préfixées `NEXT_PUBLIC_*`.

## Sécurité

### Réseau

- UFW autorise SSH, HTTP et HTTPS
- PostgreSQL et Next.js ne sont pas publiés directement sur Internet
- Les accès SSH sont prévus par clé ED25519
- Caddy fournit un certificat TLS Let's Encrypt

### Application

- Les routes admin vérifient l'utilisateur côté serveur
- Les cookies de session sont sécurisés
- Les mots de passe sont hachés
- Les sessions ont une durée limitée
- Les entrées JSON ont une taille maximale
- Les erreurs internes ne sont pas renvoyées en détail
- Les réservations publiques sont limitées contre les abus
- Les pages et API sensibles utilisent des règles de cache privées

### Sauvegarde

PostgreSQL possède un volume Docker persistant. Le script [scripts/backup-db.sh](scripts/backup-db.sh) permet de faire une copie SQL compressée.

Une copie locale n'est pas suffisante : il faut prévoir une sauvegarde hors du VPS avec un test de restauration périodique.

## État vérifié

- Le domaine `rendez-vous-francais.com` pointe vers `51.79.165.1`
- HTTPS répond correctement
- Caddy possède un certificat TLS
- Docker Compose lance Next.js, Caddy et PostgreSQL
- PostgreSQL contient les données auth et métier
- Le compte admin existe
- Les pages et comptes étudiants sont disponibles
- Les API admin/student refusent les appels anonymes
- La connexion SSH au VPS fonctionne par clé

## Points encore à compléter

- Connecter Resend pour les e-mails de récupération
- Vérifier le domaine émetteur dans Resend
- Planifier une sauvegarde hors VPS
- Désactiver définitivement l'accès SSH par mot de passe après le test de la clé
- Configurer des alertes serveur, disque et certificat

| Élément | Rôle |
|---|---|
| Zoho | Gestion du domaine si la zone DNS est hébergée chez Zoho, messagerie et enregistrements mail éventuels |
| OVH VPS | Héberge l'adresse IP publique, Ubuntu, Docker, Caddy, Next.js et PostgreSQL |
| Caddy | Termine HTTPS, obtient/rénove les certificats TLS, redirige HTTP vers HTTPS et transmet les requêtes à Next.js |
| Next.js 16 | Rend les pages publiques/admin, exécute les Route Handlers et sert l'application étudiant |
| React 19 / TypeScript | Interface interactive du formulaire, des comptes et de l'espace admin |
| PostgreSQL 17 | Stocke les comptes métiers, sessions auth, réservations, cours, groupes, disponibilités et notes |
| Better Auth | Authentification e-mail/mot de passe, sessions, cookies sécurisés, création admin/étudiant et récupération |
| Resend | Fournit les e-mails transactionnels de récupération de mot de passe ; la clé reste sur le serveur |
| Docker Compose | Orchestre PostgreSQL, l'application Next.js et Caddy sur un réseau Docker privé |

## Noms techniques

- Domaine public : `rendez-vous-francais.com`
- Adresse IPv4 OVH : `51.79.165.1`
- VPS : Ubuntu 26.04 LTS
- Utilisateur de connexion : `ubuntu`
- Accès distant : clé SSH ED25519 dédiée
- Répertoire VPS : `/opt/rendezvous`
- Branche GitHub : `main`
- Certificat TLS : Let's Encrypt via Caddy
- Base PostgreSQL Docker : `rendezvous`
- Conteneur Next.js : `rendezvous-app-1`
- Conteneur PostgreSQL : `rendezvous-db-1`
- Conteneur reverse proxy : `rendezvous-caddy-1`

## Infrastructure OVH

Le VPS OVH fournit l'adresse publique et les ressources serveur. Les ports exposés à Internet sont actuellement :

- 22/TCP : SSH, avec accès prévu par clé
- 80/TCP : HTTP redirigé vers HTTPS
- 443/TCP : HTTPS et HTTP/3
- 5432/TCP : fermé publiquement ; PostgreSQL reste dans le réseau Docker interne
- 3000/TCP : fermé publiquement ; Next.js n'est joint que par Caddy

UFW contrôle le pare-feu Linux. Docker gère son réseau applicatif interne pour isoler PostgreSQL de l'accès Internet.

## Zone DNS Zoho

La zone DNS est gérée chez Zoho pour ce domaine. Les entrées importantes sont :

- `A` racine `rendez-vous-francais.com` -> `51.79.165.1`
- `A` `www` -> `51.79.165.1`, uniquement si `www` doit être utilisé
- `MX`, `TXT` et autres enregistrements mail : conservés pour Zoho Mail
- `TXT` SPF/DKIM/DMARC : à conserver ou compléter pour les e-mails transactionnels

La résolution DNS a été vérifiée depuis Windows et depuis le VPS : elle pointe vers `51.79.165.1`. Le DNS ne porte aucun secret. Sa modification dirige le trafic vers OVH mais ne donne pas accès à la base ni à l'application.

## Application Next.js

Le projet utilise l'App Router de Next.js 16 avec TypeScript. La sortie `standalone` crée une image Docker minimale. Next.js exécute :

- Les pages publiques : accueil, offres, programmes, formulaire
- Les pages étudiant : connexion, inscription, mot de passe oublié, réinitialisation et espace compte
- Les pages admin : tableau de bord, étudiants, groupes, offres et planning
- Les Route Handlers `/api/public/*`, `/api/admin/*`, `/api/student/*` et `/api/auth/*`

Le serveur Next.js écoute sur le port interne 3000. Caddy ne transmet que les noms de domaine autorisés au conteneur Next.js.

## Authentification et autorisation

Better Auth 1.7 utilise PostgreSQL pour les comptes, mots de passe hachés, sessions et jetons de vérification.

- Les étudiants peuvent s'inscrire avec leur e-mail et un mot de passe d'au moins 12 caractères.
- Les sessions durent 12 heures et sont mises à jour toutes 30 minutes.
- Le mot de passe de réinitialisation expire après 1 heure.
- Une réinitialisation révoque les sessions existantes.
- Les comptes admin ne sont pas accessibles par l'inscription publique.
- La page admin demande l'identifiant `admin`, traduit vers l'e-mail technique `pimpudev@protonmail.com` côté formulaire.
- Chaque Route Handler admin appelle `requireAdmin()` au lieu de croire une redirection du proxy.

Le fichier [lib/auth-config.ts](lib/auth-config.ts) porte les règles Better Auth. Le fichier [lib/auth-guard.ts](lib/auth-guard.ts) applique l'autorisation serveur.

## Flux de données

### Visiteur

```mermaid
sequenceDiagram
    participant V as Visiteur
    participant C as Caddy
    participant N as Next.js
    participant P as PostgreSQL
    V->>C: HTTPS rendez-vous-francais.com
    C->>N: Requête reverse proxy
    N->>P: Données publiques
    P-->>N: Offres, groupes, disponibilités
    N-->>C: Page rendue
    C-->>V: Réponse HTTPS
```

### Réservation

```mermaid
sequenceDiagram
    participant E as Étudiant
    participant N as Next.js
    participant P as PostgreSQL
    E->>N: POST /api/public/reservations
    N->>N: Vérifie Origin, JSON, taille et champs
    N->>P: Transaction réservée atomiquement
    P-->>N: Identifiant ou conflit
    N-->>E: Réponse minimale
```

### Connexion admin

```mermaid
sequenceDiagram
    participant A as Administrateur
    participant C as Caddy
    participant N as Next.js
    participant B as Better Auth
    participant P as PostgreSQL
    A->>C: Login admin
    C->>N: POST auth
    N->>B: Vérifie identifiant/mot de passe
    B->>P: Lit le compte et le hachage
    P-->>B: Compte
    B-->>N: Session
    N-->>A: Cookie sécurisé
```

## Durcissement OWASP déjà appliqué

- Autorisation serveur sur toutes les routes admin
- Proxy Next.js utilisé uniquement comme filtre optimiste
- Cookie de session sécurisé sur HTTPS
- Sessions limitées dans le temps
- Réinitialisation de mot de passe avec révocation des sessions
- Rate limiting Better Auth pour les connexions
- Pas d'inscription publique admin
- Vérification `Origin` sur les réservations publiques
- Vérification du `Content-Type` JSON
- Limite réelle de taille de corps avec annulation du flux
- Limite de réservation publique par e-mail normalisé
- Validation des longueurs et types métier
- Erreurs internes génériques pour éviter les détails PostgreSQL
- Réponses admin avec `Cache-Control: private, no-store, max-age=0`
- En-têtes `nosniff`, `DENY`, Referrer-Policy, Permissions-Policy
- CSP minimale pour empêcher les cadres et le chargement d'objets
- HSTS activé seulement avec HTTPS
- Suppression de `X-Powered-By`
- Requêtes SQL paramétrées avec `pg`
- Transactions et verrouillages d'emploi du temps sur les opérations sensibles

## Sécurité restante

Ces éléments sont toujours opérationnels ou devront être complétés :

- Vérifier que tous les `FORWARD`/en-têtes IP sont filtrés par Caddy avant tout futur rate limiting IP
- Configurer `RESEND_API_KEY` et vérifier le domaine émetteur dans Resend
- Créer une sauvegarde hors VPS avec test de restauration
- Ajouter un compte de sauvegarde/monitoring dédié
- Programmer les mises à jour Ubuntu et Docker
- Activer les alertes disque, mémoire, certificat et logs
- Désactiver l'authentification SSH par mot de passe après validation totale de la clé
- Ajouter MFA pour l'administration si nécessaire
- Établir une procédure de rotation des secrets

## Stockage des secrets

Les secrets ne doivent jamais être commités :

- `.env.local` : développement Windows uniquement
- `.env.production` : fichier serveur réel, permissions recommandées `600`
- `.env.production.example` : modèle public sans valeur réelle
- `BETTER_AUTH_SECRET` : secret aléatoire minimum 32 caractères
- `POSTGRES_PASSWORD` : mot de passe différent du mot de passe admin
- `RESEND_API_KEY` : API e-mail côté serveur
- Aucun secret dans le navigateur ou dans `NEXT_PUBLIC_*`

## Sauvegardes

Le script [scripts/backup-db.sh](scripts/backup-db.sh) fait un `pg_dump` compressé du volume PostgreSQL puis conserve 14 jours de sauvegardes locales.

Une sauvegarde locale seule ne suffit pas : il faut ajouter une copie hors VPS vers un stockage séparé et tester une restauration régulière.

## Mise à jour depuis GitHub vers OVH

Les services sont définis dans [docker-compose.production.yml](docker-compose.production.yml) :

```text
Caddy : 80/443 -> Next.js:3000
Next.js : 3000 sur réseau Docker interne
PostgreSQL : 5432 sur réseau Docker interne
Volumes : rendezvous-postgres, caddy-data, caddy-config
```

Les commandes principales :

```bash
cd /opt/rendezvous
git pull --ff-only
docker compose --env-file .env.production -f docker-compose.production.yml up -d --build
docker compose --env-file .env.production -f docker-compose.production.yml ps
```

## Vérifications rapides

```bash
curl -I https://rendez-vous-francais.com
curl -I https://rendez-vous-francais.com/api/admin/reservations
curl -I https://rendez-vous-francais.com/api/student/profile
docker compose --env-file .env.production -f docker-compose.production.yml logs --tail=100 caddy
docker compose --env-file .env.production -f docker-compose.production.yml logs --tail=100 app
```

Les deux routes profil doivent répondre `401` sans session valide.

## État actuel vérifié

- DNS Zoho résout `rendez-vous-francais.com` vers `51.79.165.1`
- HTTPS retourne `200`
- Caddy obtient automatiquement un certificat Let's Encrypt
- Docker Compose lance les trois conteneurs
- PostgreSQL contient les tables auth/métier
- Le compte admin existe et l'API admin accepte une session valide
- Les pages étudiant/admin sont disponibles
- La clé SSH ED25519 est utilisée pour l'accès VPS
- L'identifiant admin visible est `admin`
- Le mot de passe admin reste stocké uniquement comme hachage PostgreSQL
