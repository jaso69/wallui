// Manual: buscador por apartados e índice que se despliega en el capítulo que se está leyendo.
// Todo sale de la propia página, sin servidor ni ficheros aparte: al añadir un apartado al
// manual no hay que tocar nada aquí. Va después de menu.js, que copia el índice sin desplegar.
(() => {
  const doc = document.querySelector(".doc");
  const toc = document.querySelector(".toc");
  const tocList = toc.querySelector("ol");

  const ES = document.documentElement.lang === "es";
  const say = (es, en) => (ES ? es : en);

  // Palabras que se buscan y que el manual llama de otra forma.
  const SYNONYMS = ES ? {
    mosaico: ["rejilla", "mosaic"], cuadricula: ["rejilla"], grid: ["rejilla"],
    escena: ["layout"], preset: ["layout"], diseno: ["layout"],
    clave: ["licencia", "contrasena"], password: ["contrasena"], serial: ["licencia"],
    pendrive: ["usb"], usb: ["pendrive"], memoria: ["pendrive"],
    firewall: ["cortafuegos"], wifi: ["red"], ethernet: ["red"],
    bisel: ["marco"], bezel: ["marco"], borde: ["marco"],
    pantalla: ["monitor"], monitor: ["pantalla"], televisor: ["monitor"],
    audio: ["sonido"], volumen: ["sonido"], altavoz: ["sonido"],
    movil: ["android"], tablet: ["android"], tableta: ["android"], apk: ["android"],
    backup: ["copia"], respaldo: ["copia"], restaurar: ["copia"],
    foto: ["imagen"], logo: ["imagen"], pelicula: ["video"], presentacion: ["carrusel", "pdf"],
    sala: ["videowalls"], crisis: ["videowalls"], secundario: ["videowalls"],
    rotar: ["carrusel"], turno: ["carrusel"], navegador: ["web"], internet: ["web", "red"],
    lento: ["rendimiento"], tirones: ["rendimiento"], teclas: ["atajo"], teclado: ["atajo"],
    api: ["protocolo"], error: ["problema"], fallo: ["problema"], iso: ["imagen"],
    lengua: ["idioma"], ingles: ["idioma"], language: ["idioma"], english: ["idioma"],
  } : {
    mosaic: ["grid"], tiling: ["grid"], split: ["grid"], scene: ["layout"], preset: ["layout"],
    key: ["licence"], serial: ["licence"], license: ["licence"], pin: ["password"],
    pendrive: ["usb"], flash: ["usb"], drive: ["usb"], stick: ["usb"], thumb: ["usb"], wifi: ["network"], wireless: ["network"], ethernet: ["network"], lan: ["network"],
    frame: ["bezel"], border: ["bezel"], gap: ["bezel"], display: ["monitor", "screen"], monitor: ["screen"], screen: ["monitor"],
    audio: ["sound"], volume: ["sound"], speaker: ["sound", "loudspeaker"], mute: ["sound"],
    phone: ["android"], mobile: ["android"], tablet: ["android"], apk: ["android"],
    photo: ["image"], picture: ["image"], film: ["video"], movie: ["video"], slideshow: ["carousel"], presentation: ["carousel", "pdf"],
    room: ["videowalls"], crisis: ["videowalls"], rotate: ["carousel"], browser: ["web"], internet: ["web", "network"],
    slow: ["performance"], stutter: ["performance"], lag: ["delay"], hotkey: ["shortcut"], keyboard: ["shortcut"],
    api: ["protocol"], error: ["problem"], troubleshooting: ["problem"], iso: ["image"], restore: ["backup"], copy: ["backup"],
    upgrade: ["update"], shutdown: ["turn off"], reboot: ["restart"], clock: ["time"], spanish: ["language"], english: ["language"],
  };
  const STOP = new Set(say("a al como con de del donde el en es la las lo los me mi o para por que se si su un una y",
    "a an and at can do does for from how i in is it my of on or the to what where with").split(" "));

  // Sin tildes ni mayúsculas, letra por letra, para que las posiciones sigan valiendo en el original.
  const fold = (s) => Array.from({ length: s.length }, (_, i) => s[i].normalize("NFD")[0].toLowerCase()[0]).join("");
  const stem = (w) => (w.length > 4 ? w.replace(/(es|s)$/, "") : w);
  const synonyms = new Map(Object.entries(SYNONYMS).map(([k, v]) => [stem(k), v]));

  const textOf = (el) => {
    let out = "";
    const walk = (n) => {
      if (n.nodeType === Node.TEXT_NODE) out += n.data;
      else if (n.nodeType === Node.ELEMENT_NODE && n.localName !== "svg") {
        n.childNodes.forEach(walk);
        if (n.matches("td, th, br, p, li, .fault span")) out += " ";
      }
    };
    walk(el);
    return out.normalize("NFC").replace(/\s+/g, " ").trim();
  };

  // ---- Apartados: un título (h2, h3 o h4) y los bloques de texto que le siguen ----
  const pending = decodeURIComponent(location.hash.slice(1));
  const hadTarget = pending && document.getElementById(pending);
  const entries = [];
  const chapters = [];
  doc.querySelectorAll(":scope > section").forEach((section) => {
    let entry, h3;
    const chapter = { id: section.id, title: "", subs: [] };
    chapters.push(chapter);
    let last;
    section.querySelectorAll("h2, h3, h4, p, li, tr, pre, dt, dd, figcaption").forEach((el) => {
      if (last && last.contains(el)) return;
      last = el;
      const text = textOf(el);
      if (!el.matches("h2, h3, h4")) {
        if (entry && text) entry.blocks.push({ el, text, folded: fold(text) });
        return;
      }
      if (el.localName === "h2") chapter.title = text;
      else if (!el.id) {
        const base = `${section.id}-${fold(text).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60)}`;
        let id = base;
        for (let n = 2; document.getElementById(id); n++) id = `${base}-${n}`;
        el.id = id;
      }
      const path = [];
      if (el.localName !== "h2") path.push(chapter.title);
      if (el.localName === "h4" && h3) path.push(h3);
      if (el.localName === "h3") {
        h3 = text;
        chapter.subs.push({ el, id: el.id, title: text });
      }
      entry = {
        el, id: el.localName === "h2" ? section.id : el.id, title: text, path,
        level: Number(el.localName[1]), folded: fold(text), parents: fold(path.join(" ")), blocks: [],
      };
      entries.push(entry);
    });
  });
  // Un enlace a un apartado cuyo ancla se acaba de crear.
  if (pending && !hadTarget) document.getElementById(pending)?.scrollIntoView();

  // ---- Búsqueda ----
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = (words, inside) =>
    new RegExp(`${inside ? "" : "(?<![a-z0-9])"}(?:${words.map(escape).join("|")})[a-z0-9]*`, "g");

  const parse = (query) => {
    const words = fold(query.normalize("NFC")).replace(/[¿?¡!«»",;()]/g, " ").split(/\s+/).filter(Boolean);
    const useful = words.filter((w) => !STOP.has(w));
    return [...new Set((useful.length ? useful : words).map(stem))];
  };

  const run = (terms, inside) => {
    const rules = terms.map((t) => ({
      own: pattern([t], inside),
      other: synonyms.has(t) ? pattern(synonyms.get(t), false) : null,
    }));
    const count = (re, s) => (s.match(re) || []).length;
    const found = [];
    for (const e of entries) {
      let hits = 0, score = 0, own = false;
      for (const r of rules) {
        let best = 0;
        [[r.own, 1], [r.other, 0.4]].forEach(([re, weight]) => {
          if (!re) return;
          let s = 0;
          if (count(re, e.folded)) s += 100 + (e.folded.search(re) === 0 ? 20 : 0) + (4 - e.level) * 8;
          const inText = e.blocks.reduce((n, b) => n + count(re, b.folded), 0);
          if (inText) s += 10 + Math.min(inText, 10) * 2;
          if (s) own = true;
          if (count(re, e.parents)) s += 6;
          best = Math.max(best, s * weight);
        });
        if (best) hits++;
        score += best;
      }
      if (own) found.push({ entry: e, hits, score });
    }
    // Valen los apartados con más palabras de las buscadas y también, con la mitad de puntos,
    // los que llevan alguna en el título: «cambiar la hora» tiene que dar con «Hora».
    const most = Math.max(0, ...found.map((f) => f.hits));
    const title = pattern(terms, inside);
    return found.filter((f) => f.hits === most || count(title, f.entry.folded))
      .map((f) => (f.hits === most ? f : { ...f, score: f.score / 2 }))
      .sort((a, b) => b.score - a.score);
  };

  const search = (query) => {
    const terms = parse(query);
    if (!terms.length || terms.join("").length < 2) return null;
    let found = run(terms, false);
    let inside = false;
    if (!found.length) { inside = true; found = run(terms, true); }
    const all = [...terms, ...terms.flatMap((t) => synonyms.get(t) || [])];
    const own = pattern(terms, inside);
    const any = pattern(all, inside);
    return { found, own, any };
  };

  // El bloque del apartado con más palabras distintas de las buscadas.
  const bestBlock = (entry, res) => {
    for (const re of [res.own, res.any]) {
      let best = null, most = 0;
      for (const b of entry.blocks) {
        const n = new Set((b.folded.match(re) || []).map(stem)).size;
        if (n > most) { best = b; most = n; }
      }
      if (best) return best;
    }
    return null;
  };

  const marked = (text, folded, re) => {
    const out = document.createDocumentFragment();
    let at = 0;
    for (const m of folded.matchAll(re)) {
      const mark = document.createElement("mark");
      mark.textContent = text.slice(m.index, m.index + m[0].length);
      out.append(text.slice(at, m.index), mark);
      at = m.index + m[0].length;
    }
    out.append(text.slice(at));
    return out;
  };

  const snippet = (block, re) => {
    const first = Math.max(0, block.folded.search(re));
    let from = 0;
    if (first > 50) from = block.text.indexOf(" ", first - 45) + 1;
    if (from > first) from = first;
    const to = Math.min(block.text.length, from + 150);
    const out = marked(block.text.slice(from, to), block.folded.slice(from, to), re);
    if (from) out.prepend("… ");
    if (to < block.text.length) out.append(" …");
    return out;
  };

  // ---- Ventana del buscador ----
  const icon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
  const dialog = document.createElement("dialog");
  dialog.className = "find";
  dialog.setAttribute("aria-label", say("Buscar en el manual", "Search the manual"));
  dialog.innerHTML = `
    <div class="find__box">${icon}
      <input type="search" placeholder="${say("Buscar en el manual", "Search the manual")}" aria-label="${say("Buscar en el manual", "Search the manual")}" autocomplete="off"
        autocapitalize="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="false"
        aria-autocomplete="list" aria-controls="find-list">
      <button type="button" class="find__close">${say("Cerrar", "Close")}</button></div>
    <p class="find__info" role="status"></p>
    <div class="find__list" id="find-list" role="listbox" aria-label="${say("Resultados", "Results")}"></div>`;
  document.body.append(dialog);
  const input = dialog.querySelector("input");
  const info = dialog.querySelector(".find__info");
  const list = dialog.querySelector(".find__list");
  let result = null, active = -1;

  const activate = (i) => {
    const items = list.children;
    items[active]?.setAttribute("aria-selected", "false");
    active = i;
    items[active]?.setAttribute("aria-selected", "true");
    items[active]?.scrollIntoView({ block: "nearest", behavior: "instant" });
    if (items[active]) input.setAttribute("aria-activedescendant", items[active].id);
    else input.removeAttribute("aria-activedescendant");
  };

  const MAX = 30;
  const draw = () => {
    result = search(input.value);
    list.replaceChildren();
    list.scrollTop = 0;
    const found = result ? result.found : [];
    found.slice(0, MAX).forEach(({ entry }, i) => {
      const a = document.createElement("a");
      a.href = `#${entry.id}`;
      a.id = `find-${i}`;
      a.tabIndex = -1;
      a.setAttribute("role", "option");
      a.setAttribute("aria-selected", "false");
      const add = (cls, ...nodes) => {
        const s = document.createElement("span");
        s.className = cls;
        s.append(...nodes);
        a.append(s);
      };
      if (entry.path.length) add("find__path", entry.path.join(" › "));
      add("find__title", marked(entry.title, entry.folded, result.any));
      const block = bestBlock(entry, result) || entry.blocks[0];
      if (block) add("find__text", snippet(block, block.folded.search(result.own) < 0 ? result.any : result.own));
      list.append(a);
    });
    input.setAttribute("aria-expanded", String(found.length > 0));
    if (!result) info.textContent = say("Escribe una o varias palabras: «cortafuegos», «cambiar hora», «subir vídeo»…",
      "Type one or more words: “firewall”, “change time”, “upload video”…");
    else if (!found.length) info.textContent = say("Ningún apartado con esas palabras. Prueba con otra o con menos.", "No section with those words. Try another one, or fewer.");
    else if (found.length > MAX) info.textContent = say(`${found.length} apartados; se ven los ${MAX} primeros`, `${found.length} sections; the first ${MAX} are shown`);
    else info.textContent = found.length === 1 ? say("1 apartado", "1 section") : `${found.length} ${say("apartados", "sections")}`;
    active = -1;
    activate(found.length ? 0 : -1);
  };

  const unmark = () => window.CSS?.highlights?.delete("busqueda");
  // Resalta las palabras en el apartado sin tocar el contenido de la página.
  const mark = (entry, re) => {
    if (!window.CSS?.highlights || !window.Highlight) return;
    const ranges = [];
    [entry.el, ...entry.blocks.map((b) => b.el)].forEach((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        for (const m of fold(node.data).matchAll(re)) {
          const r = new Range();
          r.setStart(node, m.index);
          r.setEnd(node, m.index + m[0].length);
          ranges.push(r);
        }
      }
    });
    CSS.highlights.set("busqueda", new Highlight(...ranges));
  };

  const go = (i) => {
    const { entry } = result.found[i];
    const block = bestBlock(entry, result);
    dialog.close();
    unmark();
    mark(entry, result.any);
    if (location.hash !== `#${entry.id}`) history.pushState(null, "", `#${entry.id}`);
    // Al título del apartado, salvo que la frase quede tan abajo que no se vería.
    let target = entry.el;
    if (block && entry.folded.search(result.own) < 0) {
      const gap = block.el.getBoundingClientRect().bottom - entry.el.getBoundingClientRect().top;
      if (gap > innerHeight - 140) target = block.el;
    }
    entry.el.tabIndex = -1;
    entry.el.focus({ preventScroll: true });
    target.scrollIntoView();
  };

  const open = () => {
    if (dialog.open) return;
    dialog.showModal();
    input.select();
    draw();
  };

  input.addEventListener("input", draw);
  input.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    const n = list.children.length;
    if (e.key === "ArrowDown" && n) activate((active + 1) % n);
    else if (e.key === "ArrowUp" && n) activate((active - 1 + n) % n);
    else if (e.key === "Enter" && active >= 0) go(active);
    else if (e.key === "Escape") dialog.close();
    else return;
    e.preventDefault();
  });
  list.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    go([...list.children].indexOf(a));
  });
  dialog.querySelector(".find__close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  document.addEventListener("keydown", (e) => {
    if (dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") unmark();
    if (e.key !== "/" || e.target.closest?.("input, textarea, select")) return;
    e.preventDefault();
    open();
  });

  const button = (cls, html) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.innerHTML = html;
    b.setAttribute("aria-label", say("Buscar en el manual", "Search the manual"));
    b.addEventListener("click", open);
    return b;
  };
  toc.prepend(button("toc__find", `${icon}<span>${say("Buscar", "Search")}</span><kbd>/</kbd>`));
  document.querySelector(".menu").before(button("top__find", icon));

  // ---- Índice: subapartados del capítulo que se está leyendo ----
  const links = new Map();
  chapters.forEach((c) => {
    const a = tocList.querySelector(`:scope > li > a[href="#${c.id}"]`);
    if (!a) return;
    c.li = a.parentElement;
    links.set(c.id, a);
    if (!c.subs.length) return;
    // Los que ya estaban escritos en el índice se siguen viendo en las pantallas estrechas.
    const written = new Map([...c.li.querySelectorAll("li a")].map((x) => [x.getAttribute("href"), x.textContent]));
    const ul = document.createElement("ul");
    c.subs.forEach((s) => {
      const li = document.createElement("li");
      const link = document.createElement("a");
      link.href = `#${s.id}`;
      link.textContent = written.get(link.getAttribute("href")) || s.title;
      if (written.has(link.getAttribute("href"))) li.className = "is-written";
      li.append(link);
      ul.append(li);
      links.set(s.id, link);
    });
    c.li.querySelector("ul")?.remove();
    c.li.append(ul);
  });
  toc.classList.add("toc--live");

  let current = null;
  const follow = () => {
    const passed = (el) => el.getBoundingClientRect().top <= 110;
    const chapter = chapters.filter((c) => c.li && passed(document.getElementById(c.id))).pop();
    const sub = chapter?.subs.filter((s) => passed(s.el)).pop();
    const link = links.get(sub ? sub.id : chapter?.id) || null;
    if (link === current) return;
    current?.removeAttribute("aria-current");
    current = link;
    chapters.forEach((c) => c.li?.classList.toggle("is-open", c === chapter));
    if (!link) return;
    link.setAttribute("aria-current", "true");
    const box = tocList.getBoundingClientRect(), at = link.getBoundingClientRect();
    if (at.top < box.top + 30 || at.bottom > box.bottom - 30)
      tocList.scrollTop += at.top - box.top - box.height / 3;
  };
  // Al parar, para que el índice no baile mientras la página se desplaza.
  let timer;
  addEventListener("scroll", () => { clearTimeout(timer); timer = setTimeout(follow, 90); }, { passive: true });
  follow();
})();
