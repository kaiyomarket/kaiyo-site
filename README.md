# Kaiyo – kaiyomarket.com

La marketplace de la pêche, organisée comme un port :
- **les Pontons** : chaque magasin de pêche gère son propre stand ;
- **le Quai des Arrivages** : achats groupés de leurres eging, en direct des fabricants ;
- **le Phare** : conseils et guides.

Site en 4 langues : français (`/fr`), espagnol (`/es`), italien (`/it`) et anglais (`/en`).
La langue du visiteur est détectée automatiquement.

## Technique

- Next.js (dossier `src/app/[lang]`), Tailwind CSS
- Textes traduits : `src/app/[lang]/dictionaries/*.json`
- Hébergement prévu : Vercel

## Lancer le site en local

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000
