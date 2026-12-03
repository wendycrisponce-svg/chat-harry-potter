// utils.js
// Funciones compartidas por index.js y conversacion.js.
// Orden de carga en el HTML: config.js -> api.js -> utils.js -> (index.js | conversacion.js)

function rutaImagenPorDefecto() {
    const prefijo = window.location.pathname.includes("/html/") ? "../" : "";
    return `${prefijo}img/harry.jpg`;
}

function resolverFoto(fotoUrl) {
    if (!fotoUrl) {
        return rutaImagenPorDefecto();
    }

    if (/^(https?:)?\/\//i.test(fotoUrl) || fotoUrl.startsWith("data:")) {
        return fotoUrl;
    }

    if (fotoUrl.startsWith("img/") || fotoUrl.startsWith("./img/") || fotoUrl.startsWith("../img/")) {
        return fotoUrl;
    }

    if (typeof API_URL === "string" && API_URL.trim() !== "") {
        return `${API_URL.replace(/\/+$/, "")}/${fotoUrl.replace(/^\/+/, "")}`;
    }

    return `img/${fotoUrl.replace(/^\/+/, "")}`;
}

function obtenerTextoEstado(estado) {
    const estados = {
        disponible: "Disponible",
        ocupado: "Ocupado",
        "no-molestar": "No molestar",
        "no molestar": "No molestar",
    };
    return estados[estado] || "Estado desconocido";
}

const TEMAS_PERSONAJE = [
    "harry",
    "hermione",
    "hagrid",
    "draco",
    "snape",
    "voldemort",
    "luna",
    "tonks",
];

function obtenerTema(contacto) {
    const normalizar = (texto) =>
        String(texto || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();

    const tema = normalizar(contacto?.tema);

    if (TEMAS_PERSONAJE.includes(tema)) {
        return tema;
    }

    const nombre = normalizar(contacto?.nombre);

    return TEMAS_PERSONAJE.find((clave) => nombre.includes(clave)) || "";
}

// =============================================
// FORMATEAR FECHAS DE LOS MENSAJES
// =============================================

function formatearFecha(fecha) {
    // Comprueba que exista una fecha.
    if (!fecha) {
        return "";
    }

    // Convierte el dato recibido en un objeto Date.
    const fechaMensaje = new Date(fecha);

    // Comprueba que la fecha sea válida.
    if (Number.isNaN(fechaMensaje.getTime())) {
        return "";
    }

    // Obtiene la fecha y hora actuales.
    const ahora = new Date();

    // Compara las fechas sin tener en cuenta la hora.
    const hoy = new Date(
        ahora.getFullYear(),
        ahora.getMonth(),
        ahora.getDate()
    );

    const ayer = new Date(hoy);
    ayer.setDate(ayer.getDate() - 1);

    const diaMensaje = new Date(
        fechaMensaje.getFullYear(),
        fechaMensaje.getMonth(),
        fechaMensaje.getDate()
    );

    // Formato de hora: HH:MM.
    const hora = fechaMensaje.toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
    });

    // Si el mensaje es de hoy, muestra solamente la hora.
    if (diaMensaje.getTime() === hoy.getTime()) {
        return hora;
    }

    // Si el mensaje es de ayer, agrega la palabra "Ayer".
    if (diaMensaje.getTime() === ayer.getTime()) {
        return `Ayer ${hora}`;
    }

    // Para fechas anteriores, muestra día/mes/año.
    return fechaMensaje.toLocaleDateString("es-AR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}
