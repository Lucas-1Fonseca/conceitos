const API = "http://localhost:3000";
let allConcepts = [];
let activeFilter = "Todos";

/* ─── DATA ─── */
async function fetchAll() {
  const res = await fetch(`${API}/data`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fetchById(id) {
  const res = await fetch(`${API}/data/${id}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function findByCode(code) {
  return allConcepts.find((c) => String(c.codigo) === String(code));
}

/* ─── ROUTER ─── */
function navigate(page) {
  document
    .querySelectorAll(".page")
    .forEach((p) => p.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach((l) => {
    l.classList.toggle("active", l.dataset.page === page);
  });
  const el = document.getElementById(`page-${page}`);
  if (el) el.classList.add("active");
  closeNav();
  window.scrollTo(0, 0);

  if (page === "geral" && !allConcepts.length) loadGeral();
  if (page === "pesquisa" && !allConcepts.length) loadAll();
  if (page === "random" && !allConcepts.length) loadAll();
}

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    navigate(link.dataset.page);
  });
});

/* ─── MOBILE NAV ─── */
const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");
menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
function closeNav() {
  navLinks.classList.remove("open");
}

/* ─── ERROR ─── */
function showError(msg) {
  const el = document.getElementById("error-banner");
  el.textContent = `⚠ ${msg}`;
  el.classList.add("visible");
  setTimeout(() => el.classList.remove("visible"), 6000);
}

/* ─── CARD RENDERER ─── */
function renderCard(concept) {
  const card = document.createElement("div");
  card.className = "concept-card";
  card.innerHTML = `
      <div class="card-header">
        <span class="card-code">${concept.codigo}</span>
        <span class="card-cat">${concept.categoria}${concept.subCategoria ? "<br>" + concept.subCategoria : ""}</span>
      </div>
      <div class="card-title">${concept.titulo}</div>
      <div class="card-desc">${concept.descricaoCurta}</div>
      <div class="card-footer">
        <div class="card-tags">${(concept.relacionados || [])
          .slice(0, 3)
          .map((r) => `<span class="tag">${r}</span>`)
          .join("")}</div>
        <span class="card-arrow">→</span>
      </div>`;
  card.addEventListener("click", () => openModal(concept));
  return card;
}

/* ─── GERAL ─── */
async function loadGeral() {
  const loader = document.getElementById("loader-geral");
  const grid = document.getElementById("grid-geral");
  try {
    if (!allConcepts.length) allConcepts = await fetchAll();
    loader.style.display = "none";
    buildFilters();
    renderGeral(allConcepts);
  } catch (e) {
    loader.style.display = "none";
    showError(
      "Não foi possível conectar à API. Certifique-se de que o servidor está rodando em localhost:3000.",
    );
    grid.innerHTML = `<div class="empty-state"><div class="icon">⚡</div><p>Servidor offline ou inacessível.<br>Inicie o backend com <code style="font-family:var(--font-mono)">node src/server.js</code></p></div>`;
  }
}

function buildFilters() {
  const categories = ["Todos", ...new Set(allConcepts.map((c) => c.categoria))];
  const row = document.getElementById("filter-row");
  row.innerHTML = "";
  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "filter-btn" + (cat === activeFilter ? " active" : "");
    btn.textContent = cat;
    btn.addEventListener("click", () => {
      activeFilter = cat;
      document
        .querySelectorAll(".filter-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filtered =
        cat === "Todos"
          ? allConcepts
          : allConcepts.filter((c) => c.categoria === cat);
      renderGeral(filtered);
    });
    row.appendChild(btn);
  });
}

function renderGeral(list) {
  const grid = document.getElementById("grid-geral");
  const count = document.getElementById("count-geral");
  grid.innerHTML = "";
  count.innerHTML = `Exibindo <strong>${list.length}</strong> de ${allConcepts.length} conceitos`;
  if (!list.length) {
    grid.innerHTML = `<div class="empty-state"><div class="icon">🔎</div><p>Nenhum conceito nesta categoria.</p></div>`;
    return;
  }
  list.forEach((c) => grid.appendChild(renderCard(c)));
}

/* ─── LOAD ALL (shared) ─── */
async function loadAll() {
  if (allConcepts.length) return;
  try {
    allConcepts = await fetchAll();
  } catch (e) {
    showError("Servidor offline.");
  }
}

/* ─── PESQUISA ─── */
const searchInput = document.getElementById("search-input");
const searchClear = document.getElementById("search-clear");

searchInput.addEventListener("input", () => {
  const q = searchInput.value.trim();
  searchClear.classList.toggle("visible", q.length > 0);
  if (!allConcepts.length) {
    loadAll().then(() => doSearch(q));
  } else doSearch(q);
});

searchClear.addEventListener("click", () => {
  searchInput.value = "";
  searchClear.classList.remove("visible");
  doSearch("");
  searchInput.focus();
});

function doSearch(q) {
  const grid = document.getElementById("grid-pesquisa");
  const count = document.getElementById("count-pesquisa");
  grid.innerHTML = "";

  if (!q) {
    count.innerHTML = "";
    grid.innerHTML = `<div class="empty-state"><div class="icon">⌕</div><p>Digite algo para buscar nos conceitos.</p></div>`;
    return;
  }

  const lower = q.toLowerCase();
  const results = allConcepts.filter((c) => {
    return (
      c.titulo.toLowerCase().includes(lower) ||
      c.descricao.toLowerCase().includes(lower) ||
      c.descricaoCurta.toLowerCase().includes(lower) ||
      (c.palavrasChave || []).some((kw) => kw.toLowerCase().includes(lower)) ||
      (c.exemplos || []).some((ex) => ex.toLowerCase().includes(lower)) ||
      String(c.codigo).includes(lower) ||
      c.categoria.toLowerCase().includes(lower)
    );
  });

  count.innerHTML = results.length
    ? `Encontrado(s) <strong>${results.length}</strong> resultado(s) para "<strong>${q}</strong>"`
    : "";

  if (!results.length) {
    grid.innerHTML = `<div class="empty-state"><div class="icon">🔎</div><p>Nenhum resultado para "<strong>${q}</strong>".</p></div>`;
    return;
  }
  results.forEach((c) => grid.appendChild(renderCard(c)));
}

/* ─── RANDOM ─── */
document.getElementById("random-btn").addEventListener("click", showRandom);

function showRandom() {
  if (!allConcepts.length) {
    loadAll().then(showRandom);
    return;
  }
  const concept = allConcepts[Math.floor(Math.random() * allConcepts.length)];
  const wrap = document.getElementById("random-card-wrap");
  wrap.innerHTML = "";
  const card = document.createElement("div");
  card.className = "random-card";
  card.innerHTML = `
      <div class="random-card-header">
        <div style="display:flex;gap:8px;margin-bottom:10px">
          <span class="card-code">${concept.codigo}</span>
          <span class="tag">${concept.categoria}</span>
          ${concept.subCategoria ? `<span class="tag">${concept.subCategoria}</span>` : ""}
        </div>
        <div style="font-family:var(--font-head);font-size:1.5rem;font-weight:800;letter-spacing:-.5px;margin-bottom:4px">${concept.titulo}</div>
        <div style="font-size:.85rem;color:var(--text-dim);font-style:italic">${concept.descricaoCurta}</div>
      </div>
      <div class="random-card-body">
        <div class="modal-section-title">Palavras-chave</div>
        <div class="kw-list" style="margin-bottom:16px">
          ${(concept.palavrasChave || [])
            .slice(0, 3)
            .map((kw) => `<div class="kw-item">${kw}</div>`)
            .join("")}
        </div>
        <button class="random-detail-btn">Ver detalhes completos →</button>
      </div>`;
  card
    .querySelector(".random-detail-btn")
    .addEventListener("click", () => openModal(concept));
  wrap.appendChild(card);
}

/* ─── MODAL ─── */
function openModal(concept) {
  const overlay = document.getElementById("modal-overlay");
  document.getElementById("modal-codes").innerHTML = `
      <span class="card-code">${concept.codigo}</span>
      ${concept.subCategoria ? `<span class="tag">${concept.subCategoria}</span>` : ""}`;
  document.getElementById("modal-title").textContent = concept.titulo;
  document.getElementById("modal-cat").textContent = concept.categoria;

  const body = document.getElementById("modal-body");
  body.innerHTML = `
      <div class="modal-short">${concept.descricaoCurta}</div>
      <p class="modal-desc">${concept.descricao}</p>

      <div class="modal-section-title">Palavras-chave / Dimensões</div>
      <div class="kw-list">
        ${(concept.palavrasChave || []).map((kw) => `<div class="kw-item">${kw}</div>`).join("")}
      </div>

      <div class="modal-section-title">Exemplos</div>
      <div class="ex-list">
        ${(concept.exemplos || []).map((ex) => `<div class="ex-item">${ex}</div>`).join("")}
      </div>

      <div class="modal-section-title">Conceitos relacionados</div>
      <div class="related-chips">
        ${(concept.relacionados || []).map((code) => `<button class="related-chip" data-code="${code}">${code}</button>`).join("")}
      </div>`;

  body.querySelectorAll(".related-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const found = findByCode(chip.dataset.code);
      if (found) openModal(found);
      else
        showError(
          `Conceito ${chip.dataset.code} não encontrado na base local.`,
        );
    });
  });

  overlay.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  document.getElementById("modal-overlay").classList.remove("open");
  document.body.style.overflow = "";
}

document.getElementById("modal-close").addEventListener("click", closeModal);
document.getElementById("modal-overlay").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

/* ─── INIT ─── */
// Pre-load on idle
if ("requestIdleCallback" in window) requestIdleCallback(loadAll);
else setTimeout(loadAll, 800);
