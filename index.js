const express = require('express');
const fs = require('fs');
const cors = require('cors');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const PATH_DB = './db.json';

const readData = () => {
  try {
    const data = fs.readFileSync(PATH_DB, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    return { postits: [] };
  }
};

const writeData = (data) => {
  fs.writeFileSync(PATH_DB, JSON.stringify(data, null, 2));
};

// GET: Obtener todos
app.get('/postits', (req, res) => {
  const data = readData();
  res.json(data.postits);
});

// POST: Crear
app.post('/postits', (req, res) => {
  const { titulo, contenido, categoria, color } = req.body;

  if (!titulo || titulo.trim() === "") {
    return res.status(400).json({ error: "El título es obligatorio" });
  }

  const data = readData();
  const nuevo = {
    id: Date.now(),
    titulo: titulo.trim(),
    contenido: contenido?.trim() || "",
    categoria: categoria?.trim() || "General",
    color: color || "yellow"
  };

  data.postits.push(nuevo);
  writeData(data);
  res.status(201).json(nuevo);
});

// PUT: Editar
app.put('/postits/:id', (req, res) => {
  const { titulo, contenido, categoria, color } = req.body;
  const id = parseInt(req.params.id);

  if (!titulo || titulo.trim() === "") {
    return res.status(400).json({ error: "El título es obligatorio" });
  }

  const data = readData();
  const index = data.postits.findIndex(p => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: "No se encontró la nota con ID " + id });
  }

  data.postits[index] = {
    ...data.postits[index],
    titulo: titulo.trim(),
    contenido: contenido?.trim() || "",
    categoria: categoria?.trim() || "General",
    color: color || data.postits[index].color || "yellow"
  };

  writeData(data);
  res.json(data.postits[index]);
});

// DELETE: Eliminar
app.delete('/postits/:id', (req, res) => {
  const data = readData();
  const id = parseInt(req.params.id);
  const initialLength = data.postits.length;

  data.postits = data.postits.filter(p => p.id !== id);

  if (data.postits.length === initialLength) {
    return res.status(404).json({ error: "No se encontró el ID " + id });
  }

  writeData(data);
  res.json({ mensaje: "Nota eliminada", id });
});

app.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}`));