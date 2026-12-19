# Reglas del repo

Trabajamos dos personas en este repo: las reglas se escriben acá (y en el README), no en la memoria de cada uno.

- **Deploy**: siempre con `npm run deploy`. Nunca subir `dist/` ni la rama `gh-pages` a mano.
  Antes, commitear y pushear a `main`: el commit de deploy lleva el hash de `main`, y si lo publicado no está en
  `main`, el próximo deploy de la otra persona lo pisa.
- **Documentación**: toda funcionalidad nueva o cambio de comportamiento se documenta en el `README.md`
  en el mismo commit.

El funcionamiento del sitio (qué se edita dónde, singles, modo 3D, parámetros de prueba) está en el `README.md`.
