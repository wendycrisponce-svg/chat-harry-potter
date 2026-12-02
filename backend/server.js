// server.js

// Servidor principal de la aplicación.
//
// Se encarga de:
//
// - Cargar variables de entorno.
// - Conectarse a MongoDB.
// - Registrar las rutas.
// - Iniciar Express.
//const authRoutes = require("./routes/authRoutes");
const path = require("node:path");
const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

// =============================================
// VARIABLES DE ENTORNO
// =============================================

// Busca backend/.env

dotenv.config({
  path: path.resolve(__dirname, ".env"),
});

// Si no encuentra variables, prueba en la raíz.

if (!process.env.MONGO_URI) {
  dotenv.config({
    path: path.resolve(__dirname, "../.env"),
  });
}

// =============================================
// RUTAS
// =============================================

const contactoRoutes = require("./routes/contactoRoutes");
const mensajesRoutes = require("./routes/mensajesRoutes");
const perfilRoutes = require("./routes/perfilRoutes");

// =============================================
// EXPRESS
// =============================================

const app = express();

app.use(express.json());

// =============================================
// ENDPOINTS
// =============================================

app.use("/api/contactos", contactoRoutes);

app.use("/api/mensajes", mensajesRoutes);

app.use("/api/perfil", perfilRoutes);

// app.use("/api/auth", authRoutes);

// =============================================
// CONEXIÓN A MONGODB
// =============================================

async function iniciarServidor() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error(
        "No se encontró la variable de entorno MONGO_URI."
      );
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("Conectado a MongoDB correctamente.");

    const PUERTO = process.env.PORT || 3000;

    app.listen(PUERTO, () => {
      console.log(
        `Servidor ejecutándose en http://localhost:${PUERTO}`
      );
    });
  } catch (error) {
    console.error("Error al iniciar el servidor:", error);
    process.exit(1);
  }
}

iniciarServidor().catch((error) => {
  console.error(
    "Error inesperado al iniciar el servidor:",
    error
  );
  process.exit(1);
});
