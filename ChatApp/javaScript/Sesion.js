// sesion.js
// Gestiona la sesión del usuario y el modelo de Perfil.
// Orden de carga: config.js -> api.js -> utils.js -> sesion.js -> (login.js | perfil.js | index.js | conversacion.js)
//
// Reutiliza lo que ya existe en api.js para no duplicar lógica:
// - solicitarAPI(): hace las solicitudes al backend.
// - CLAVE_TOKEN: nombre con el que api.js guarda el token en localStorage.

// Se envuelve todo en una función que se ejecuta sola (IIFE).
// Así las constantes y funciones de abajo no chocan con las de otros archivos
// (todos los scripts comparten el mismo espacio global).
(function () {
    "use strict";

    // Si api.js no se cargó antes, se corta con un mensaje claro
    // (mismo criterio que usa api.js con config.js).
    if (typeof solicitarAPI !== "function" || typeof CLAVE_TOKEN !== "string") {
        throw new Error("Falta api.js: cargalo antes de sesion.js.");
    }

    // =============================================
    // CONSTANTES
    // =============================================

    // Clave de localStorage donde se guardan los datos del usuario que devolvió el login.
    // El token NO se guarda acá: lo maneja api.js con CLAVE_TOKEN ("chatapp_token").
    const CLAVE_USUARIO = "chatapp_usuario";

    // Clave de localStorage donde se guarda el perfil (nombre, descripción, estado, foto).
    const CLAVE_PERFIL = "chatapp_perfil";

    // Límites de caracteres. Son los mismos maxlength de perfil.html.
    const MAX_NOMBRE = 30;
    const MAX_DESCRIPCION = 200;

    // Largo máximo (en caracteres) aceptado para fotoUrl. Una foto de 256x256 en JPEG
    // ocupa unas decenas de miles de caracteres; esto solo frena valores absurdos.
    const MAX_LARGO_FOTO = 500000;

    // Estados válidos del perfil. Son los mismos valores que usa utils.js
    // en obtenerTextoEstado(). OJO: "no molestar" lleva espacio, no guion.
    const ESTADOS = ["disponible", "ocupado", "no molestar"];

    // Campos que forman el perfil, y subconjunto que el usuario puede editar.
    // _id lo define el backend: nunca se toma de lo que llega del formulario.
    const CAMPOS_PERFIL = ["_id", "nombre", "descripcion", "estado", "fotoUrl"];
    const CAMPOS_EDITABLES = ["nombre", "descripcion", "estado", "fotoUrl"];

    // Tiempo máximo (ms) que se espera al backend al cerrar sesión.
    // Evita que el botón "Cerrar sesión" quede colgado si el servidor no responde.
    const TIEMPO_MAX_LOGOUT = 5000;

    // Endpoints del backend para perfil y logout.
    // NO aparecen en ningún archivo recibido, por eso están en null.
    // Cuando la consigna los defina, se completan así:
    //   { metodo: "PUT", ruta: "/api/..." }
    // Mientras sean null, el perfil se guarda solo en el navegador
    // y el logout se hace solo de forma local.
    const ENDPOINTS = {
        obtenerPerfil: {
            metodo: "GET",
            ruta: "/api/perfil"
        },
        actualizarPerfil: {
            metodo: "PUT",
            ruta: "/api/perfil"
        },
        logout: null,
    };

    // Contador que sube cada vez que se guarda el perfil.
    // Sirve para que una carga lenta del servidor (cargarPerfil) no pise
    // un guardado que se hizo mientras esperaba la respuesta.
    let revisionPerfil = 0;

    // Evita ejecutar el cierre de sesión dos veces si se hace doble clic.
    let cerrandoSesion = false;

    // =============================================
    // UTILIDADES INTERNAS
    // =============================================

    // true si el valor es un objeto "común" (no null, no array, no texto).
    function esObjeto(valor) {
        return !!valor && typeof valor === "object" && !Array.isArray(valor);
    }

    // true si el endpoint tiene el formato { metodo, ruta } y la ruta es un
    // camino del backend (empieza con "/"). Así un valor mal cargado no rompe nada.
    function endpointValido(endpoint) {
        return esObjeto(endpoint) &&
            typeof endpoint.ruta === "string" &&
            endpoint.ruta.startsWith("/");
    }

    // Convierte un valor en texto limpio y recortado al máximo permitido.
    // Solo acepta texto o número; cualquier otra cosa (objeto, null) da "".
    function limpiarTexto(valor, max) {
        if (typeof valor !== "string" && typeof valor !== "number") return "";
        return String(valor)
            .trim()
            .slice(0, max)
            // Si el corte partió un emoji por la mitad, saca la mitad que quedó suelta.
            .replace(/[\uD800-\uDBFF]$/, "");
    }

    // Valida la URL de la foto. Se aceptan:
    // - data URL de imagen (png, jpeg, gif, webp) en base64, como las que genera perfil.js,
    // - URL http(s) y rutas relativas del proyecto o del backend.
    // Cualquier otro esquema (javascript:, data:text/html, etc.) se descarta,
    // porque la foto viene de localStorage o del backend y se inserta en la página.
    function limpiarFoto(valor) {
        if (typeof valor !== "string") return "";
        const foto = valor.trim();
        if (!foto || foto.length > MAX_LARGO_FOTO) return "";
        if (/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(foto)) return foto;
        // Tiene esquema (algo seguido de ":") y no es http/https: se rechaza.
        if (/^[a-z][a-z0-9+.-]*:/i.test(foto) && !/^https?:/i.test(foto)) return "";
        return foto;
    }

    // Copia solo los campos indicados de "extra" sobre "base" (ignora undefined y null).
    // Así un campo ausente en la respuesta no borra el valor que ya estaba.
    function mezclar(base, extra, campos) {
        const resultado = { ...base };
        if (esObjeto(extra)) {
            campos.forEach(function (campo) {
                if (extra[campo] !== undefined && extra[campo] !== null) {
                    resultado[campo] = extra[campo];
                }
            });
        }
        return resultado;
    }

    // Copia del usuario que devolvió el backend SIN campos sensibles.
    // Si el backend enviara por error una contraseña, un hash o un token dentro
    // del usuario, no se debe dejar guardado en localStorage (legible por cualquier script).
    function sanitizarUsuario(usuario) {
        if (!esObjeto(usuario)) return null;
        const limpio = {};
        Object.keys(usuario).forEach(function (clave) {
            const esPeligrosa = clave === "__proto__" || clave === "constructor" || clave === "prototype";
            const esSensible = /pass|clave|contrase|hash|token|secret/i.test(clave);
            if (!esPeligrosa && !esSensible) {
                limpio[clave] = usuario[clave];
            }
        });
        return limpio;
    }

    // =============================================
    // localStorage SEGURO
    // =============================================

    // Lee una clave de localStorage y la convierte de texto JSON a objeto.
    // Si no existe, o el JSON está roto, devuelve null en vez de lanzar un error.
    function leer(clave) {
        try {
            return JSON.parse(localStorage.getItem(clave));
        } catch (e) {
            return null;
        }
    }

    // Convierte un valor a JSON y lo guarda en localStorage.
    // Devuelve true si se pudo guardar y false si falló
    // (por ejemplo, si el almacenamiento está lleno por una foto muy pesada).
    function escribir(clave, valor) {
        try {
            localStorage.setItem(clave, JSON.stringify(valor));
            return true;
        } catch (e) {
            return false;
        }
    }

    // Borra una clave de localStorage sin lanzar errores.
    function borrar(clave) {
        try {
            localStorage.removeItem(clave);
        } catch (e) {
            // Si el navegador bloquea el almacenamiento, no hay nada que borrar.
        }
    }

    // Lee el token que guardó api.js (es texto plano, no JSON). Devuelve null si no hay.
    function leerToken() {
        try {
            return localStorage.getItem(CLAVE_TOKEN);
        } catch (e) {
            return null;
        }
    }

    // =============================================
    // RUTAS
    // =============================================

    // Lleva al usuario a index.html.
    // Usa la misma lógica que irALogin() de api.js: index.html está en la raíz
    // y el resto de las páginas en la carpeta /html/ (si es que existe).
    // replace() evita que el botón "atrás" vuelva a la página anterior (por ejemplo, el login).
    function irAInicio() {
        const dentroDeHtml = window.location.pathname.includes("/html/");
        window.location.replace(dentroDeHtml ? "../index.html" : "index.html");
    }

    // Lleva al usuario a login.html.
    // En el proyecto actual las 4 páginas (index, login, perfil, conversacion) están en la
    // misma carpeta, así que alcanza con la ruta relativa "login.html". Se usa esta función
    // en lugar de irALogin() de api.js porque esa agrega el prefijo "html/" cuando la
    // página está en la raíz, y esa carpeta no existe en el proyecto.
    function irALoginLocal() {
        window.location.replace("login.html");
    }

    // =============================================
    // MODELO DE PERFIL
    // =============================================

    // Recibe datos sueltos (del formulario, de la API o del login) y devuelve
    // un objeto de perfil limpio y con valores válidos.
    // Los nombres de las propiedades coinciden con los de los contactos del backend
    // (nombre, estado, fotoUrl) para poder usar resolverFoto() de utils.js.
    function crearPerfil(datos) {
        // Si no llega un objeto, trabaja con uno vacío para no fallar.
        datos = esObjeto(datos) ? datos : {};

        return {
            // Identificador del backend (null si todavía no existe).
            _id: datos._id || null,
            nombre: limpiarTexto(datos.nombre, MAX_NOMBRE),
            descripcion: limpiarTexto(datos.descripcion, MAX_DESCRIPCION),
            // Si el estado no es uno de los 3 válidos, usa "disponible".
            estado: ESTADOS.includes(datos.estado) ? datos.estado : "disponible",
            // URL de la foto, ruta del backend o data URL. "" significa sin foto.
            fotoUrl: limpiarFoto(datos.fotoUrl),
        };
    }

    // Los radios de perfil.html usan value="no-molestar" (con guion, igual que el CSS),
    // pero el modelo usa "no molestar" (con espacio, igual que utils.js).
    // Estas dos funciones convierten de un formato al otro.
    function estadoARadio(estado) {
        return String(estado || "").replace(/ /g, "-");
    }
    function radioAEstado(valor) {
        return String(valor || "").replace(/-/g, " ");
    }

    // =============================================
    // SESIÓN
    // =============================================

    // Indica si hay una sesión activa: existe el token de api.js. Devuelve true o false.
    // Solo se mira el token (no los datos del usuario): cuando api.js recibe un 401
    // borra el token pero NO el usuario; si se mirara el usuario, login e index
    // se redirigirían entre sí en un bucle infinito.
    function haySesion() {
        const token = leerToken();
        return typeof token === "string" && token.trim() !== "";
    }

    // Devuelve los datos del usuario logueado (o null si no hay).
    function obtenerUsuario() {
        const usuario = leer(CLAVE_USUARIO);
        return esObjeto(usuario) ? usuario : null;
    }

    // Guarda la sesión después de un login correcto.
    // datos = { token, usuario }, armado en login.js a partir de la respuesta de la API.
    // Lanza un Error (con mensaje para mostrar) si no hay token o no se puede guardar.
    function guardarSesion(datos) {
        // Sin token no hay sesión real: todas las solicitudes siguientes darían 401.
        if (!esObjeto(datos) || typeof datos.token !== "string" || datos.token.trim() === "") {
            throw new Error("No se pudo iniciar sesión: falta el token.");
        }

        // El token se guarda con la clave de api.js para que solicitarAPI()
        // lo envíe automáticamente en cada solicitud siguiente.
        try {
            localStorage.setItem(CLAVE_TOKEN, datos.token.trim());
        } catch (e) {
            throw new Error("No se pudo guardar la sesión en este navegador (¿almacenamiento bloqueado o lleno?).");
        }

        const usuario = sanitizarUsuario(datos.usuario);

        // Si el backend no devolvió datos de usuario, no se deja ninguno guardado
        // (podría quedar el de la sesión anterior) y no se toca el perfil.
        if (!usuario) {
            borrar(CLAVE_USUARIO);
            return;
        }

        // Si esto falla no es grave: la sesión funciona igual con el token.
        escribir(CLAVE_USUARIO, usuario);

        // El perfil inicial se arma SOLO con lo que devolvió el backend en el login.
        // - Si todavía no hay un perfil guardado, se crea uno.
        // - Si ya existe del mismo usuario, no se pisa (se conservan los cambios hechos).
        // - Si ambos tienen _id y son distintos, es otra cuenta: se reemplaza
        //   para no mostrar el perfil de la persona anterior.
        const perfilGuardado = leer(CLAVE_PERFIL);
        const hayPerfil = esObjeto(perfilGuardado);
        const idNuevo = usuario._id ? String(usuario._id) : null;
        const idGuardado = hayPerfil && perfilGuardado._id ? String(perfilGuardado._id) : null;
        const esOtroUsuario = idNuevo !== null && idGuardado !== null && idNuevo !== idGuardado;

        if (!hayPerfil || esOtroUsuario) {
            escribir(CLAVE_PERFIL, crearPerfil(usuario));
        } else if (idGuardado === null && idNuevo !== null) {
            // El perfil local no tenía _id y ahora el backend lo informa: se completa.
            escribir(CLAVE_PERFIL, crearPerfil({ ...perfilGuardado, _id: usuario._id }));
        }
    }

    // Borra el token y los datos del usuario.
    // El perfil editado NO se borra: hay un único usuario, y sin endpoint
    // de perfil se perderían los cambios al cerrar sesión.
    // (Si la app se usara en una computadora compartida, convendría borrarlo también.)
    function limpiarSesion() {
        borrar(CLAVE_TOKEN);
        borrar(CLAVE_USUARIO);
    }

    // Protege las páginas privadas (index, perfil, conversación).
    // Se llama al cargar la página: si no hay sesión, redirige al login.
    // Devuelve true si hay sesión y false si redirigió.
    function exigirSesion() {
        if (haySesion()) {
            return true;
        }
        irALoginLocal();
        return false;
    }

    // Se usa en login.html: si el usuario ya inició sesión,
    // no tiene sentido mostrarle el login, así que va directo al inicio.
    // Devuelve true si redirigió.
    function redirigirSiHaySesion() {
        if (!haySesion()) {
            return false;
        }
        irAInicio();
        return true;
    }

    // Cierra la sesión. Es async porque puede esperar la respuesta del servidor.
    // Siempre termina limpiando la sesión local y yendo al login,
    // aunque el servidor falle o tarde demasiado.
    async function cerrarSesion() {
        // Evita ejecutarlo dos veces si el usuario hace clic varias veces.
        if (cerrandoSesion) return;
        cerrandoSesion = true;

        try {
            // Si el equipo definió un endpoint de logout, se avisa al backend.
            // Se hace ANTES de borrar el token, porque la solicitud lo necesita.
            if (endpointValido(ENDPOINTS.logout)) {
                // AbortController corta la solicitud si pasa el tiempo máximo.
                const control = new AbortController();
                const temporizador = setTimeout(function () {
                    control.abort();
                }, TIEMPO_MAX_LOGOUT);
                try {
                    await solicitarAPI(ENDPOINTS.logout.ruta, {
                        method: ENDPOINTS.logout.metodo || "POST",
                        signal: control.signal,
                    });
                } finally {
                    clearTimeout(temporizador);
                }
            }
        } catch (e) {
            // Si el servidor falla, igual se cierra la sesión en este navegador.
            console.warn("No se pudo avisar al servidor del cierre de sesión:", e.message);
        } finally {
            limpiarSesion();
            irALoginLocal();
        }
    }

    // =============================================
    // PERFIL: CARGAR Y GUARDAR
    // =============================================

    // Devuelve el perfil guardado en este navegador (o null si no hay).
    // Pasa por crearPerfil() para asegurar que los datos sean válidos.
    function obtenerPerfilLocal() {
        const perfil = leer(CLAVE_PERFIL);
        return esObjeto(perfil) ? crearPerfil(perfil) : null;
    }

    // Perfil de partida: el guardado localmente o, si no hay,
    // uno armado con los datos del usuario que devolvió el login.
    function perfilBase() {
        return obtenerPerfilLocal() || crearPerfil(obtenerUsuario());
    }

    // Obtiene el perfil para mostrarlo en pantalla.
    // 1) Si hay endpoint, lo pide al servidor y actualiza la copia local.
    // 2) Si no hay endpoint o falla, usa el perfil local.
    // 3) Si tampoco hay perfil local, arma uno con los datos del usuario logueado.
    async function cargarPerfil() {
        const revisionAlEmpezar = revisionPerfil;

        if (endpointValido(ENDPOINTS.obtenerPerfil)) {
            try {
                const remoto = await solicitarAPI(ENDPOINTS.obtenerPerfil.ruta, {
                    method: ENDPOINTS.obtenerPerfil.metodo || "GET",
                });

                // Si mientras esperaba se guardó el perfil, esa versión es más nueva:
                // se descarta la respuesta del servidor para no pisarla.
                if (revisionPerfil !== revisionAlEmpezar) {
                    return perfilBase();
                }

                // Combina lo local con lo remoto (lo remoto tiene prioridad).
                // Si la respuesta no es un objeto (por ejemplo, vacía), se ignora.
                if (esObjeto(remoto)) {
                    const perfil = crearPerfil(mezclar(perfilBase(), remoto, CAMPOS_PERFIL));
                    escribir(CLAVE_PERFIL, perfil);
                    return perfil;
                }
            } catch (e) {
                console.warn("No se pudo cargar el perfil del servidor:", e.message);
            }
        }
        return perfilBase();
    }

    // Guarda los cambios del perfil.
    // cambios = los campos que editó el usuario (nombre, descripción, estado, fotoUrl).
    // Cualquier otro campo (por ejemplo _id) se ignora.
    async function guardarPerfil(cambios) {
        // Marca que hay un guardado en curso (ver cargarPerfil).
        revisionPerfil++;

        // Mezcla el perfil actual con los cambios y valida con crearPerfil().
        const perfil = crearPerfil(mezclar(perfilBase(), cambios, CAMPOS_EDITABLES));

        // El nombre es obligatorio (en perfil.html el input tiene "required").
        if (!perfil.nombre) {
            throw new Error("Escribí un nombre.");
        }

        // Si hay endpoint de actualización, envía el perfil al servidor.
        // Si el servidor responde con error, solicitarAPI lanza una excepción
        // y no se llega a guardar localmente.
        if (endpointValido(ENDPOINTS.actualizarPerfil)) {
            await solicitarAPI(ENDPOINTS.actualizarPerfil.ruta, {
                method: ENDPOINTS.actualizarPerfil.metodo || "PUT",
                body: perfil,
            });
        }

        // Guarda la copia local. Puede fallar si la foto es demasiado pesada.
        if (!escribir(CLAVE_PERFIL, perfil)) {
            throw new Error("No se pudo guardar el perfil en este navegador (foto demasiado pesada o almacenamiento lleno).");
        }
        return perfil;
    }

    // =============================================
    // BOTÓN "CERRAR SESIÓN" DE index.html
    // =============================================

    // Busca el enlace con id="cerrar-sesion" (está en el menú de usuario de index.html).
    // Si existe, al hacer clic evita la navegación normal del enlace y ejecuta cerrarSesion().
    function enlazarBotonCerrarSesion() {
        const enlace = document.getElementById("cerrar-sesion");
        if (enlace) {
            enlace.addEventListener("click", function (e) {
                e.preventDefault();
                cerrarSesion();
            });
        }
    }

    // Si la página todavía se está cargando, espera a que termine;
    // si ya terminó, lo ejecuta de inmediato.
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", enlazarBotonCerrarSesion);
    } else {
        enlazarBotonCerrarSesion();
    }

    // =============================================
    // LO QUE SE EXPONE A LOS OTROS ARCHIVOS
    // =============================================

    // Todo lo de arriba es privado. Solo se publica lo que otros archivos necesitan,
    // dentro del objeto global Sesion. Ejemplo de uso: Sesion.exigirSesion();
    // (Los nombres son los mismos de antes: no se rompe ningún uso existente.)
    window.Sesion = {
        MAX_NOMBRE, MAX_DESCRIPCION, ESTADOS, ENDPOINTS,
        crearPerfil, estadoARadio, radioAEstado,
        haySesion, obtenerUsuario, guardarSesion, exigirSesion,
        redirigirSiHaySesion, irAInicio, cerrarSesion,
        cargarPerfil, guardarPerfil,
    };
})();