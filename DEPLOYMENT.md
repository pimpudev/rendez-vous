# Déploiement VPS OVH

## Prérequis

- Ubuntu 26.04 ou 24.04 LTS sur le VPS 2 OVH
- Domaine `rendez-vous-francais.com`
- Enregistrement DNS `A` du domaine vers l’adresse IPv4 du VPS
- Enregistrement DNS `AAAA` seulement si le VPS a une IPv6 configurée
- Clé SSH locale ajoutée au VPS

## 1. Accès initial

Depuis OVH, configure une clé SSH lors de l'installation du VPS. Depuis Windows :

```powershell
ssh <utilisateur>@<IP_DU_VPS>
```

Une fois connecté :

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y ca-certificates curl git ufw
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo tee /etc/apt/keyrings/docker.asc >/dev/null
sudo chmod a+r /etc/apt/keyrings/docker.asc
. /etc/os-release
printf 'deb [arch=%s signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu %s stable\n' "$(dpkg --print-architecture)" "$VERSION_CODENAME" | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"
exit
```

Reconnecte-toi ensuite en SSH.

## 2. Pare-feu SSH

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

## 3. DNS OVH

Crée ou vérifie dans la zone DNS :

- `rendez-vous-francais.com` -> adresse IPv4 publique du VPS
- `www.rendez-vous-francais.com` -> adresse IPv4 publique du VPS

Attends la propagation DNS avant Caddy. Vérifie depuis ton PC :

```powershell
Resolve-DnsName rendez-vous-francais.com
```

## 4. Déployer

```bash
mkdir -p /opt/rendezvous
cd /opt/rendezvous
git clone https://github.com/pimpudev/rendez-vous.git .
cp .env.production.example .env.production
chmod 600 .env.production
```

Édite `.env.production` sans utiliser les valeurs `CHANGE_ME` :

```bash
nano .env.production
```

Configure the welcome and password-reset emails by verifying `notifications.rendez-vous-francais.com` in Resend. This dedicated sending subdomain keeps Zoho Mail's root-domain records separate. Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL=Rendez-Vous <noreply@notifications.rendez-vous-francais.com>` in `.env.production`. Add only the DNS records Resend displays for this subdomain; do not replace the root domain's Zoho MX records. Restart the application after updating its environment. Without this configuration, password-reset requests are unavailable and welcome emails cannot be delivered. Check application logs if delivery fails, then test a new registration and a password reset using a real mailbox.

Génère un secret Better Auth :

```bash
openssl rand -base64 48
```

Génère aussi un mot de passe PostgreSQL fort :

```bash
openssl rand -base64 32
```

`DATABASE_URL` doit contenir le même mot de passe PostgreSQL après `rendezvous:`.

Démarre :

```bash
docker compose --env-file .env.production -f docker-compose.production.yml up -d --build
docker compose --env-file .env.production -f docker-compose.production.yml ps
```

Applique le schéma :

```bash
docker compose --env-file .env.production -f docker-compose.production.yml exec app npm run db:migrate
docker compose --env-file .env.production -f docker-compose.production.yml exec app npm run db:create-admin
```

Le script demandera le mot de passe admin directement dans le terminal. Ne le partage pas dans Git ou les messages.

## 5. Sauvegardes

Depuis `/opt/rendezvous` :

```bash
sudo mkdir -p /var/backups/rendezvous
sudo cp scripts/backup-db.sh /usr/local/bin/rendezvous-backup
sudo chmod 0755 /usr/local/bin/rendezvous-backup
sudo crontab -e
```

Ajoute :

```cron
15 3 * * * cd /opt/rendezvous && /usr/local/bin/rendezvous-backup >> /var/log/rendezvous-backup.log 2>&1
```

Configure aussi une copie hors VPS vers stockage objet, machine locale ou autre VPS.

## 6. Mise à jour

```bash
cd /opt/rendezvous
git pull --ff-only
docker compose --env-file .env.production -f docker-compose.production.yml up -d --build
docker compose --env-file .env.production -f docker-compose.production.yml exec app npm run db:migrate
```

La migration est nécessaire pour stocker l’image ou la vidéo du bandeau d’accueil dans PostgreSQL. Les vidéos MP4 (H.264) et WebM (VP8/VP9) sont limitées à 50 Mo ; elles sont incluses dans les sauvegardes de la base. Sans média enregistré, le fond bleu reste affiché.

## 7. Vérifications

```bash
curl -I https://rendez-vous-francais.com
docker compose --env-file .env.production -f docker-compose.production.yml logs --tail=100 caddy
docker compose --env-file .env.production -f docker-compose.production.yml logs --tail=100 app
docker compose --env-file .env.production -f docker-compose.production.yml exec db pg_isready -U rendezvous -d rendezvous
```

Le poste Windows ne peut pas valider Docker Compose localement tant que Docker Desktop n’y est pas installé. La validation finale doit être faite sur le VPS.
