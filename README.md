# 📱 Story Planner — Instagram

Application web pour planifier et programmer tes stories Instagram à l'avance.

## ✨ Fonctionnalités

- **Upload de photos/vidéos** avec aperçu en temps réel (format phone)
- **Planification** par date et heure précises
- **Rappels navigateur** via l'API Notifications native
- **Rappels email** via EmailJS (gratuit)
- **Dashboard** avec filtres et stats
- **Stockage local** (localStorage) — données 100% privées, aucun serveur
- **Export JSON** pour sauvegarde

---

## 🚀 Déploiement sur GitHub Pages

### Étape 1 — Créer le repository

1. Va sur [github.com](https://github.com) → **New repository**
2. Nom : `story-planner` (ou ce que tu veux)
3. Visibilité : **Public** (requis pour GitHub Pages gratuit)
4. Clique **Create repository**

### Étape 2 — Uploader les fichiers

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/TON-USERNAME/story-planner.git
git push -u origin main
```

### Étape 3 — Activer GitHub Pages

1. Dans ton repo → **Settings** → **Pages**
2. Source : **Deploy from a branch**
3. Branch : **main** / **(root)**
4. Clique **Save**

⏳ Attends 1-2 minutes, ton app sera disponible à :
```
https://TON-USERNAME.github.io/story-planner/
```

---

## 📧 Configuration EmailJS (optionnel)

1. Crée un compte gratuit sur [emailjs.com](https://emailjs.com)
2. **Email Services** → ajoute Gmail / Outlook
3. **Email Templates** → crée un template avec ces variables :
   ```
   Sujet : ⏰ Story Instagram à poster le {{story_date}}
   
   Corps :
   Il est temps de poster ta story !
   
   📅 Date prévue : {{story_date}}
   📝 Texte : {{story_caption}}
   ```
4. Dans l'app → **Paramètres** → colle tes IDs et active les emails

---

## 📂 Structure des fichiers

```
story-planner/
├── index.html    → Structure HTML
├── style.css     → Styles (thème sombre)
├── app.js        → Logique (stockage, notifications, EmailJS)
└── README.md     → Ce fichier
```

---

## ⚠️ Limites de l'API Instagram

Le **posting automatique** de Stories via l'API Meta nécessite :
- Un compte **Business ou Creator**
- Une app Meta approuvée avec permissions `instagram_content_publish`
- Passage par l'API Graph v17+

Pour aller plus loin vers l'automatisation complète :
- **Make (ex-Integromat)** + module Instagram
- **n8n** self-hosted

---

## 🔒 Confidentialité

Toutes les données (photos, textes, dates) sont stockées **uniquement dans ton navigateur** via `localStorage`. Rien n'est envoyé à un serveur externe, sauf si tu configures EmailJS.
