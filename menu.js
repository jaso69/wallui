// Menú de las pantallas estrechas. Se abre y se cierra sin JavaScript (es un <details>); aquí
// se cierra al elegir una sección, al tocar fuera o con Escape.
const menu = document.querySelector(".menu");
const panel = menu.querySelector(".menu__panel");

// En el manual lleva además el índice de capítulos, el mismo de la página.
const toc = document.querySelectorAll(".toc a");
if (toc.length) {
  const title = document.createElement("p");
  title.textContent = "Capítulos";
  panel.append(title);
  toc.forEach((a, i) => {
    const link = a.cloneNode(true);
    link.prepend(`${i + 1}. `);
    panel.append(link);
  });
}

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
