# B+D Kids · Regalos con Magia — presentación

Deck web de la presentación **B+D KIDS · REGALOS CON MAGIA** (WOHL para B+D, 15 dic 2026), 4 slides a 1920 × 1080.

- **Portada** · **Redes** (grilla de Instagram + post pinneado) · **Mail** (newsletter desktop y mobile) · **Cierre**
- Sitio estático, sin build: `index.html` + `styles.css` + `deck.js`. En Vercel: *Framework Preset → Other*, sin build command, output en la raíz.
- Texto, folios y títulos en HTML nativo (Helvetica Neue LT Pro / Founders Grotesk); posts y mockups, recortes del PDF en `assets/`.
- El slide se compone en un lienzo de 1920 × 1080 y se escala para entrar en pantalla.

## Navegación

← → / espacio / rueda / swipe · `G` vista general · `F` pantalla completa · `#N` link a un slide.

## Local

```bash
python3 -m http.server 8000
```

## Assets que se reemplazan por los de Figma

El deck toma estos archivos si existen; si no, usa el still/recorte del PDF:

- `assets/posts/hero.mp4` — video del post pinneado (se reproduce en la slide Redes y en el visor).
- `assets/posts/p17.jpg p34.jpg p26.jpg p14.jpg p25.jpg p24.jpg p22.jpg p23.jpg` — los 8 posts de la grilla, 1080 × 1350.
- `assets/mail-full.png` — newsletter completo (frame MAIL_NEWSLETTER, 1200 × 3331). Con esta imagen ambas versiones (desktop y mobile) se scrollean.
