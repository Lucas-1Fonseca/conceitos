const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const filePath = path.join(__dirname, "..", "data.json");

const readData = (callback) => {
  fs.readFile(filePath, "utf8", (err, content) => {
    if (err)
      return callback(
        { status: 500, erro: "Não foi possível ler o arquivo data.json" },
        null,
      );

    try {
      callback(null, JSON.parse(content));
    } catch {
      callback(
        { status: 500, erro: "O arquivo data.json não é um JSON válido" },
        null,
      );
    }
  });
};

const writeData = (data, callback) => {
  fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8", (err) => {
    if (err)
      return callback({
        status: 500,
        erro: "Não foi possível salvar o arquivo data.json",
      });
    callback(null);
  });
};

// GET /data — retorna todos os itens
app.get("/data", (req, res) => {
  readData((err, data) => {
    if (err) return res.status(err.status).json({ erro: err.erro });
    res.status(200).json(data);
  });
});

// GET /data/:id — retorna um item pelo id
app.get("/data/:id", (req, res) => {
  readData((err, data) => {
    if (err) return res.status(err.status).json({ erro: err.erro });

    const item = data.find((d) => d.id === parseInt(req.params.id));
    if (!item) return res.status(404).json({ erro: "Item não encontrado" });

    res.status(200).json(item);
  });
});

// POST /data — adiciona um novo item
app.post("/data", (req, res) => {
  readData((err, data) => {
    if (err) return res.status(err.status).json({ erro: err.erro });

    const novoItem = { id: data.length + 1, ...req.body };
    data.push(novoItem);

    writeData(data, (writeErr) => {
      if (writeErr)
        return res.status(writeErr.status).json({ erro: writeErr.erro });
      res.status(201).json(novoItem);
    });
  });
});

// PUT /data/:id — substitui um item pelo id
app.put("/data/:id", (req, res) => {
  readData((err, data) => {
    if (err) return res.status(err.status).json({ erro: err.erro });

    const index = data.findIndex((d) => d.id === parseInt(req.params.id));
    if (index === -1)
      return res.status(404).json({ erro: "Item não encontrado" });

    data[index] = { id: parseInt(req.params.id), ...req.body };

    writeData(data, (writeErr) => {
      if (writeErr)
        return res.status(writeErr.status).json({ erro: writeErr.erro });
      res.status(200).json(data[index]);
    });
  });
});

// PATCH /data/:id — atualiza parcialmente um item pelo id
app.patch("/data/:id", (req, res) => {
  readData((err, data) => {
    if (err) return res.status(err.status).json({ erro: err.erro });

    const index = data.findIndex((d) => d.id === parseInt(req.params.id));
    if (index === -1)
      return res.status(404).json({ erro: "Item não encontrado" });

    data[index] = { ...data[index], ...req.body };

    writeData(data, (writeErr) => {
      if (writeErr)
        return res.status(writeErr.status).json({ erro: writeErr.erro });
      res.status(200).json(data[index]);
    });
  });
});

// DELETE /data/:id — remove um item pelo id
app.delete("/data/:id", (req, res) => {
  readData((err, data) => {
    if (err) return res.status(err.status).json({ erro: err.erro });

    const index = data.findIndex((d) => d.id === parseInt(req.params.id));
    if (index === -1)
      return res.status(404).json({ erro: "Item não encontrado" });

    const removido = data.splice(index, 1)[0];

    writeData(data, (writeErr) => {
      if (writeErr)
        return res.status(writeErr.status).json({ erro: writeErr.erro });
      res.status(200).json(removido);
    });
  });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
