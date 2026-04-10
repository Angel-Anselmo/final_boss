const API = "http://localhost:3000/postits";

let notaEditandoId = null;
let colorSeleccionado = "yellow";
let todasLasNotas = [];
let filtroCategoria = "";
let busquedaActual = "";

// ─────────────────────────────────────
// NAVEGACIÓN
// ─────────────────────────────────────
function irACrear() {
  notaEditandoId = null;
  colorSeleccionado = "yellow";
  document.getElementById("tituloFormulario").textContent = "Nueva Nota";
  document.getElementById("inputTitulo").value = "";
  document.getElementById("inputContenido").value = "";
  document.getElementById("inputCategoria").value = "";
  document.getElementById("errTitulo").textContent = "";
  document.getElementById("errFormulario").style.display = "none";
  document.querySelectorAll(".color-circulo").forEach(el => el.classList.remove("activo"));
  document.querySelector(".color-circulo.yellow").classList.add("activo");
  mostrarVista("vistaFormulario");
}

function irAEditar(nota) {
  notaEditandoId = nota.id;
  colorSeleccionado = nota.color || "yellow";
  document.getElementById("tituloFormulario").textContent = "Editar Nota";
  document.getElementById("inputTitulo").value = nota.titulo || "";
  document.getElementById("inputContenido").value = nota.contenido || "";
  document.getElementById("inputCategoria").value = nota.categoria || "";
  document.getElementById("errTitulo").textContent = "";
  document.getElementById("errFormulario").style.display = "none";
  document.querySelectorAll(".color-circulo").forEach(el => el.classList.remove("activo"));
  const circulo = document.querySelector(`.color-circulo.${colorSeleccionado}`);
  if (circulo) circulo.classList.add("activo");
  mostrarVista("vistaFormulario");
}

function irATablero() {
  mostrarVista("vistaTablero");
  obtenerNotas();
}

function mostrarVista(id) {
  document.getElementById("vistaTablero").style.display = "none";
  document.getElementById("vistaFormulario").style.display = "none";
  document.getElementById(id).style.display = "block";
}

// ─────────────────────────────────────
// COLOR
// ─────────────────────────────────────
function elegirColor(el) {
  document.querySelectorAll(".color-circulo").forEach(o => o.classList.remove("activo"));
  el.classList.add("activo");
  colorSeleccionado = el.dataset.color;
}

// ─────────────────────────────────────
// CRUD
// ─────────────────────────────────────
async function obtenerNotas() {
  ocultarError();
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error("No se pudo conectar con el servidor.");
    const notas = await res.json();
    todasLasNotas = Array.isArray(notas) ? notas : [];
    renderizarCategorias();
    renderizarNotas();
  } catch (err) {
    mostrarError(err.message || "Error al obtener notas.");
  }
}

async function guardarNota() {
  const titulo    = document.getElementById("inputTitulo").value.trim();
  const contenido = document.getElementById("inputContenido").value.trim();
  const categoria = document.getElementById("inputCategoria").value.trim();
  const errTitulo    = document.getElementById("errTitulo");
  const errFormulario = document.getElementById("errFormulario");

  errTitulo.textContent = "";
  errFormulario.style.display = "none";

  if (!titulo) {
    errTitulo.textContent = "El título es obligatorio.";
    document.getElementById("inputTitulo").focus();
    return;
  }

  const metodo = notaEditandoId ? "PUT" : "POST";
  const url    = notaEditandoId ? `${API}/${notaEditandoId}` : API;

  try {
    const res = await fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titulo, contenido, categoria, color: colorSeleccionado })
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || "No se pudo guardar la nota.");
    }
    irATablero();
  } catch (err) {
    errFormulario.textContent = err.message;
    errFormulario.style.display = "block";
  }
}

async function borrarNota(id) {
  if (!confirm("¿Eliminar esta nota?")) return;
  try {
    const res = await fetch(`${API}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("No se pudo eliminar la nota.");
    obtenerNotas();
  } catch (err) {
    mostrarError(err.message || "Error al eliminar.");
  }
}

// ─────────────────────────────────────
// RENDER
// ─────────────────────────────────────
function renderizarNotas() {
  const contenedor   = document.getElementById("contenedorNotas");
  const sinResultados = document.getElementById("sinResultados");

  let notas = todasLasNotas;

  if (filtroCategoria) {
    notas = notas.filter(n =>
      (n.categoria || "General").toLowerCase() === filtroCategoria.toLowerCase()
    );
  }
  if (busquedaActual) {
    const q = busquedaActual.toLowerCase();
    notas = notas.filter(n =>
      (n.titulo    || "").toLowerCase().includes(q) ||
      (n.contenido || "").toLowerCase().includes(q) ||
      (n.categoria || "").toLowerCase().includes(q)
    );
  }

  if (notas.length === 0) {
    contenedor.innerHTML = "";
    sinResultados.style.display = "block";
    return;
  }
  sinResultados.style.display = "none";

  contenedor.innerHTML = notas.map(nota => `
    <div class="nota ${nota.color || 'yellow'}">
      <strong>${escapeHtml(nota.titulo || "")}</strong>
      ${nota.categoria ? `<span class="badge-categoria">${escapeHtml(nota.categoria)}</span>` : ""}
      <p>${escapeHtml(nota.contenido || "")}</p>
      <div class="acciones">
        <button class="btn-icono" onclick='irAEditar(${JSON.stringify(nota)})' title="Editar">✏️</button>
        <button class="btn-icono" onclick="borrarNota(${nota.id})" title="Eliminar">🗑️</button>
      </div>
    </div>
  `).join("");
}

function renderizarCategorias() {
  const cats = [...new Set(todasLasNotas.map(n => n.categoria || "General").filter(Boolean))];
  document.getElementById("botonesCategoria").innerHTML = cats.map(cat => `
    <button class="filtro-btn ${filtroCategoria === cat ? 'activo' : ''}"
            onclick="setFiltro('${escapeHtml(cat)}', this)">
      ${escapeHtml(cat)}
    </button>
  `).join("");
}

function setFiltro(cat, btn) {
  filtroCategoria = cat;
  document.querySelectorAll(".filtro-btn").forEach(b => b.classList.remove("activo"));
  btn.classList.add("activo");
  renderizarNotas();
}

function filtrarNotas() {
  busquedaActual = document.getElementById("buscador").value.trim();
  renderizarNotas();
}

// ─────────────────────────────────────
// UTILIDADES
// ─────────────────────────────────────
function mostrarError(msg) {
  const el = document.getElementById("mensajeError");
  el.textContent = msg;
  el.style.display = "block";
}
function ocultarError() {
  document.getElementById("mensajeError").style.display = "none";
}
function escapeHtml(str) {
  const d = document.createElement("div");
  d.appendChild(document.createTextNode(String(str)));
  return d.innerHTML;
}

// Inicio
obtenerNotas();