// authController.js
// Maneja el inicio de sesión.

const login = async (req, res) => {
  const { usuario, clave } = req.body;

  // Usuario único del sistema.
  if (usuario === "admin" && clave === "hogwarts123") {
    return res.status(200).json({
      token: "token-demo",
      usuario: {
        nombre: "Administrador",
      },
    });
  }

  return res.status(401).json({
    mensaje: "Usuario o contraseña incorrectos.",
  });
};

module.exports = {
  login,
};