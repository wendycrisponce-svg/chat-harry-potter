// bot/bot.js
// Integrante 6 - Función de respuestas automáticas por palabras clave
//
// Uso:
//   const { generarRespuesta } = require("./bot/bot");
//   const texto = generarRespuesta(contacto, "hola, ¿qué es un bezoar?");
//
// "contacto" es el documento del personaje (modelo Contacto). Del contacto
// solo se usa el nombre (o un campo "clave"/"personaje" si existe) para
// saber qué personaje tiene que responder.
//
// La función es pura: no toca la base de datos, solo recibe texto y
// devuelve texto. Así se puede probar sola y reutilizar en cualquier ruta.

const PERSONAJES = require("./respuestasPersonajes");

// Palabras que cuentan como saludo.
const SALUDOS = ["hola", "holi", "buenas", "buen dia", "buenos dias", "buenas tardes", "buenas noches", "hey", "ey", "que tal", "wotcher"];

// Respuesta para un contacto que no está en respuestasPersonajes.js.
const RESPUESTA_GENERICA = "Ahora no puedo responder, te escribo más tarde.";

// Pasa el texto a minúsculas, le quita tildes y signos, y deja un solo
// espacio entre palabras. "¿Qué es la POCIÓN?" -> "que es la pocion"
function normalizar(texto) {
    return String(texto || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "") // quita tildes (á -> a, ñ -> n)
        .replace(/[^a-z0-9\s]/g, " ") // quita signos y emojis
        .replace(/\s+/g, " ")
        .trim();
}

// Devuelve true si "frase" aparece como palabra(s) completa(s) dentro de "texto".
// Así "ron" coincide en "y ron?" pero no en "pronto".
function contieneFrase(texto, frase) {
    return ` ${texto} `.includes(` ${frase} `);
}

// Busca qué personaje corresponde al contacto.
// Prueba con los campos clave, personaje y nombre (el que exista).
// Devuelve la clave del personaje ("harry", "snape", ...) o null.
function identificarPersonaje(contacto) {
    if (!contacto) {
        return null;
    }

    const candidatos = [contacto.clave, contacto.personaje, contacto.nombre]
        .filter(Boolean)
        .map(normalizar);

    for (const [clave, personaje] of Object.entries(PERSONAJES)) {
        const coincide = candidatos.some(
            (candidato) =>
                candidato === clave ||
                personaje.nombres.some((nombre) => contieneFrase(candidato, normalizar(nombre))),
        );

        if (coincide) {
            return clave;
        }
    }

    return null;
}

// Arma la lista de opciones para mostrar al final de "no entiendo".
function listarOpciones(personaje) {
    return personaje.opciones.map((opcion) => `• ${opcion.pregunta}`).join("\n");
}

// Busca la opción cuya palabra clave aparece en el texto.
// Si varias coinciden, gana la clave más larga (la más específica):
// "muertos en vida" le gana a "pocion".
function buscarOpcion(personaje, textoNormalizado) {
    let mejorOpcion = null;
    let mejorLargo = 0;

    for (const opcion of personaje.opciones) {
        // La pregunta del botón también funciona como clave,
        // por si el frontend la manda tal cual.
        const claves = [...opcion.claves, opcion.pregunta].map(normalizar);

        for (const clave of claves) {
            if (clave && clave.length > mejorLargo && contieneFrase(textoNormalizado, clave)) {
                mejorOpcion = opcion;
                mejorLargo = clave.length;
            }
        }
    }

    return mejorOpcion;
}

// FUNCIÓN PRINCIPAL
// Recibe el contacto y el texto del usuario y devuelve la respuesta del personaje.
function generarRespuesta(contacto, textoUsuario) {
    const clave = identificarPersonaje(contacto);

    if (!clave) {
        return RESPUESTA_GENERICA;
    }

    const personaje = PERSONAJES[clave];
    const texto = normalizar(textoUsuario);

    // 1) Si hay una palabra clave, responde eso (aunque también haya saludado).
    const opcion = buscarOpcion(personaje, texto);
    if (opcion) {
        return opcion.respuesta;
    }

    // 2) Si solo saludó, responde el saludo.
    if (SALUDOS.some((saludo) => contieneFrase(texto, saludo))) {
        return personaje.saludo;
    }

    // 3) Si no entendió, lo dice y muestra las opciones disponibles.
    return `${personaje.noEntiendo}\n${listarOpciones(personaje)}`;
}

// Devuelve las preguntas del personaje para mostrarlas como botones.
function obtenerOpciones(contacto) {
    const clave = identificarPersonaje(contacto);

    if (!clave) {
        return [];
    }

    return PERSONAJES[clave].opciones.map((opcion) => opcion.pregunta);
}

module.exports = {
    generarRespuesta,
    obtenerOpciones,
    identificarPersonaje,
    normalizar,
};
