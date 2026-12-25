# MLSx Rabat · Impact Day — Agenda live

Mini-site d'une page avec l'agenda en direct (session en cours, à suivre, compte à rebours, annonce),
les speakers, les infos pratiques et les partenaires. Page admin pour modifier le programme en live.

- `/` : site public (se met à jour tout seul toutes les 15 s)
- `/admin` : page admin (mot de passe)
- `/?t=14:30` : simule l'heure 14:30 le jour J (pour tester l'affichage « en cours »)

## Déployer sur Vercel (une seule fois)

1. Sur vercel.com → **Add New… → Project** → importer ce repo GitHub → **Deploy** (aucun réglage, pas de build).
2. Dans le projet Vercel → **Storage** → **Create / Connect** → **Upstash for Redis** (gratuit) → le connecter au projet.
   Vercel ajoute tout seul les variables `KV_REST_API_URL` et `KV_REST_API_TOKEN`.
3. **Settings → Environment Variables** → ajouter `ADMIN_PASSWORD` = le mot de passe de l'admin.
4. **Deployments → Redeploy** pour prendre en compte les variables.

Sans l'étape 2, le site marche quand même (il lit `data/agenda.json`), mais l'admin ne peut pas enregistrer.

## Modifier le programme

Aller sur `/admin`, entrer le mot de passe, modifier, **Enregistrer** : le site se met à jour pour tout le monde
en moins de 15 secondes. Bouton « Décaler les horaires » pour décaler toutes les sessions suivantes en cas de retard.

## Structure

```
index.html        site public
admin.html        admin
api/agenda.js     GET (lecture) / POST (enregistrement, protégé par ADMIN_PASSWORD) — stockage Upstash Redis
data/agenda.json  programme par défaut
assets/           logos, speakers, fonds
vercel.json       en-têtes de cache
```
