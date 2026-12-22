# Client Testimonial Photos

Drop client avatar photos into this folder, then reference each file inside:
`PK_frontend/src/content/testimonials.ts`

Example:
- File placed here: `PK_frontend/public/testimonials/arjun-mehta.webp`
- Path in `testimonials.ts`: `avatarSrc: "/testimonials/arjun-mehta.webp"`

Tips:
- Avatars render as a **38×38 px circle** (`object-fit: cover`).
- Square images around **160×160 – 256×256 px** in **`.webp`** (or `.jpg`/`.png`) look crisp on Retina screens and load fast.
- If a file is missing or `avatarSrc` is omitted, the card automatically falls back to the client's initials.
