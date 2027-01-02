// Menú de las pantallas estrechas. Se abre y se cierra sin JavaScript (es un <details>); aquí
// se cierra al elegir una sección, al tocar fuera o con Escape.
const es = document.documentElement.lang === "es";
const menu = document.querySelector(".menu");
const panel = menu.querySelector(".menu__panel");

// En el manual lleva además el índice de capítulos, el mismo de la página.
const toc = document.querySelectorAll(".toc > ol > li > a");
if (toc.length) {
  const title = document.createElement("p");
  title.textContent = es ? "Capítulos" : "Chapters";
  panel.append(title);
  toc.forEach((a, i) => {
    const link = a.cloneNode(true);
    link.prepend(`${i + 1}. `);
    panel.append(link);
  });
}

// El otro idioma se abre por el mismo apartado: las anclas escritas son iguales en los dos.
const lang = document.querySelector(".lang");
lang.addEventListener("click", () => { lang.hash = location.hash; });

panel.addEventListener("click", (e) => {
  if (e.target.closest("a")) menu.open = false;
});
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) menu.open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || !menu.open) return;
  menu.open = false;
  menu.querySelector("summary").focus();
});

// Las tablas y los ejemplos que no caben a lo ancho se desplazan también con el teclado.
const wide = document.querySelectorAll(".scroll, pre.code");
const reach = () => wide.forEach((el) => {
  if (el.scrollWidth > el.clientWidth) {
    el.tabIndex = 0;
    el.setAttribute("role", "region");
    el.setAttribute("aria-label", es
      ? (el.matches("pre") ? "Ejemplo, se desplaza a lo ancho" : "Tabla, se desplaza a lo ancho")
      : (el.matches("pre") ? "Example, scrolls sideways" : "Table, scrolls sideways"));
  } else {
    ["tabindex", "role", "aria-label"].forEach((a) => el.removeAttribute(a));
  }
});
reach();
addEventListener("resize", reach);
