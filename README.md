# Boussole · L'envol

Suivi du coaching : formulaire d'orientation, visio de cadrage, dossier unique du coaché, séances guidées par trames versionnées, agenda relié à Google Agenda, notifications.
Next.js 15 + Supabase (base, comptes, fichiers) + Resend (e-mails) + Google Calendar API.

## Démarrage rapide
1. Supabase : créer le projet, exécuter `supabase/schema.sql` dans le SQL Editor.
2. Copier `.env.example` en `.env.local` et remplir (ce fichier ne doit jamais être publié).
3. `npm install`
4. Premier responsable : `node --env-file=.env.local scripts/create-responsable.mjs email motdepasse "Nom Prénom"`
5. `npm run dev`, puis http://localhost:3000/login

Le guide complet (Supabase, e-mails, Google Agenda, Vercel) a été fourni dans la conversation.

## Pages
- `/orientation` : formulaire public à insérer dans le site (`?embed=1` pour l'iframe)
- `/admin` : tableau de bord, dossiers, agenda, notes, et pour les responsables : équipe, trames, retours, journal, paramètres

## Accès aux données
Les lectures passent par les règles d'accès de la base (RLS) : un coach ne voit que ses dossiers, ses rendez-vous et ses notes ; le responsable voit tout, sauf les notes personnelles des coachs. Les écritures passent par le serveur après vérification.
