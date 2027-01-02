# RPG-Wall · web del producto

Web estática (HTML, CSS y un poco de JavaScript, sin compilación) publicada en Vercel: https://www.rpg-wall.eu/ (antes wallui.es). Cada push a `main` la vuelve a publicar.

| Fichero | Qué es |
|---|---|
| `index.html` | La página entera |
| `manual.html` | Manual técnico (instalación, red, protocolo, alarmas, problemas) |
| `manual.js` | Buscador del manual e índice desplegable; lee los apartados de la propia página. Los sinónimos (`SYNONYMS`) están al principio |
| `en/` | Las mismas páginas en inglés, con los mismos nombres y anclas: lo que se cambie en una hay que cambiarlo en la otra. Las capturas en inglés, en `assets/capturas/en/` |
| `styles.css` | Estilos |
| `main.js` | Enlaza las descargas con los ficheros de la última versión de GitHub Releases |
| `assets/logo.svg` | Símbolo de RPG (redibujado del de www.rpg.es) e icono de la pestaña |
| `assets/capturas/` | Capturas del programa (WebP), hechas con un videowall de demostración de 3×2 monitores en `--backend window` e imágenes de cámara simuladas |

## Ver en local

```sh
python3 -m http.server 8000   # y abrir http://localhost:8000
```

## Publicar una versión

Las descargas salen de la **última versión** de este repositorio en GitHub Releases. Cada
enlace busca el fichero por su nombre (atributo `data-asset` en `index.html`), así que basta
con subir los instaladores con el nombre que les dan los scripts del programa:

```sh
gh release create v0.1.0 --repo jaso69/wallui --title "RPG-Wall 0.1.0" \
  dist/videowall-0.1.0-instalador.exe dist/videowall-operador-0.1.0-instalador.exe \
  dist/videowall_0.1.0_amd64.deb dist/videowall-operador_0.1.0_amd64.deb \
  dist/videowall-0.1.0-1.fc44.x86_64.rpm dist/videowall-operador-0.1.0-1.fc44.x86_64.rpm \
  dist/videowall-botonera-0.1.0-instalador.exe dist/videowall-botonera_0.1.0_amd64.deb \
  dist/videowall-botonera-0.1.0-1.fc44.x86_64.rpm dist/videowall-botonera-0.1.0.apk
```

Si falta algún fichero, su enlace lleva a la página de la versión.
