// Enlaza cada descarga con el fichero de la última versión publicada en GitHub Releases.
// Si la consulta falla (sin red, límite de la API, aún sin versiones), los enlaces se quedan
// apuntando a la página de la última versión.
const REPO = "jaso69/wallui";

document.querySelectorAll("[data-year]").forEach((el) => {
  el.textContent = new Date().getFullYear();
});

fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
  headers: { Accept: "application/vnd.github+json" },
})
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((release) => {
    const version = (release.tag_name || "").replace(/^v/, "");
    if (version) {
      document.querySelectorAll("[data-release-version]").forEach((el) => {
        el.textContent = version;
      });
    }
    const assets = release.assets || [];
    document.querySelectorAll("[data-asset]").forEach((link) => {
      const pattern = new RegExp(link.dataset.asset);
      const asset = assets.find((a) => pattern.test(a.name));
      if (!asset) return;
      link.href = asset.browser_download_url;
      link.title = asset.name;
      const size = document.createElement("small");
      size.textContent = `${(asset.size / 1048576).toFixed(1).replace(".", document.documentElement.lang === "es" ? "," : ".")} MB`;
      link.querySelector("span").append(" ", size);
    });
  })
  .catch(() => {});
