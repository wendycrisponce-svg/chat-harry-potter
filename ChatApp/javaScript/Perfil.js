// perfil.js
// Carga, edición y guardado del perfil en perfil.html.
// Orden de carga: config.js -> api.js -> utils.js -> sesion.js -> perfil.js

// IIFE: evita que las constantes de este archivo choquen con las de otros scripts.
(function () {
    "use strict";

    // Si sesion.js no se cargó antes, se corta con un mensaje claro.
    if (typeof Sesion === "undefined") {
        throw new Error("Falta sesion.js: cargalo antes de perfil.js.");
    }

    // Página privada: si no hay sesión, redirige al login y detiene el archivo.
    if (!Sesion.exigirSesion()) return;

    // =============================================
    // CONSTANTES
    // =============================================

    // Peso máximo del archivo elegido (se controla ANTES de leerlo y procesarlo).
    // Una foto de celular puede pesar varios MB y tardaría en procesarse sin necesidad.
    const MAX_BYTES_IMAGEN = 5 * 1024 * 1024; // 5 MB

    // Medida (en píxeles) del cuadrado final de la foto de perfil.
    const LADO_FOTO = 256;

    // Calidad JPEG de la foto final (0.8 = equilibrio entre peso y nitidez).
    const CALIDAD_JPEG = 0.8;

    // =============================================
    // ELEMENTOS DE LA PÁGINA (ids de perfil.html)
    // =============================================

    const form = document.getElementById("form-perfil");
    const avatar = document.getElementById("perfil-avatar");      // círculo de la foto
    const guardado = document.getElementById("perfil-guardado");  // mensaje debajo del botón
    const inputFoto = document.getElementById("perfil-foto");     // input de archivo oculto

    // Si falta alguno de los elementos esenciales, no hay nada que hacer.
    if (!form || !avatar || !inputFoto) {
        console.error("perfil.js: faltan elementos en perfil.html (form-perfil, perfil-avatar o perfil-foto).");
        return;
    }

    // Botón de guardar: se deshabilita mientras se espera la respuesta (evita doble envío).
    const botonGuardar = form.querySelector("button[type=submit]");

    // Guarda el SVG de la silueta que viene en el HTML, para volver a ponerlo si no hay foto.
    const siluetaPorDefecto = avatar.innerHTML;

    // =============================================
    // ESTADO DE LA PÁGINA
    // =============================================

    // Foto actual del perfil (URL, ruta del backend o data URL). "" = sin foto.
    let fotoActual = "";

    // Campos que el usuario ya tocó ("nombre", "descripcion", "estado", "foto").
    // Si el perfil llega tarde, esos campos no se pisan (ver CARGA INICIAL).
    const camposEditados = new Set();

    let perfilCargado = false;   // terminó la carga inicial (con éxito o con error)
    let guardando = false;       // hay un guardado en curso
    let procesandoFoto = false;  // se está recortando una foto
    let numeroFoto = 0;          // identifica la última foto elegida (descarta las anteriores)
    let huboGuardado = false;    // el usuario ya guardó cambios en esta visita

    // =============================================
    // FUNCIONES DE PANTALLA
    // =============================================

    // Habilita o deshabilita "Guardar cambios".
    // Queda deshabilitado mientras: no cargó el perfil, se procesa una foto o se está guardando.
    // - Sin esperar la carga, se podrían guardar campos vacíos encima del perfil real.
    // - Sin esperar la foto, se guardaría la foto anterior.
    function actualizarBoton() {
        if (botonGuardar) {
            botonGuardar.disabled = !perfilCargado || procesandoFoto || guardando;
        }
    }

    // Muestra la foto en el círculo, o la silueta si no hay.
    function pintarAvatar(fotoUrl) {
        fotoActual = typeof fotoUrl === "string" ? fotoUrl : "";
        if (fotoActual) {
            // resolverFoto() (utils.js) acepta URL absoluta, ruta del backend o data:.
            // Se codifican comillas, barras invertidas y saltos de línea para que
            // una URL rara no pueda "salirse" del url("...") del CSS.
            const ruta = resolverFoto(fotoActual).replace(/["\\\n\r]/g, encodeURIComponent);
            // La clase .avatar-perfil del CSS ya tiene background-size: cover.
            avatar.style.backgroundImage = `url("${ruta}")`;
            // Se fija desde JS para no depender de que el CSS lo tenga definido.
            avatar.style.backgroundSize = "cover";
            avatar.style.backgroundPosition = "center";
            avatar.innerHTML = ""; // quita la silueta
        } else {
            avatar.style.backgroundImage = "";
            avatar.style.backgroundSize = "";
            avatar.style.backgroundPosition = "";
            avatar.innerHTML = siluetaPorDefecto;
        }
    }

    // Completa el formulario con los datos de un perfil.
    // Si respetarEdiciones es true, NO toca los campos que el usuario ya empezó a editar.
    function pintarFormulario(p, respetarEdiciones) {
        const libre = function (campo) {
            return !respetarEdiciones || !camposEditados.has(campo);
        };

        if (libre("nombre")) form.nombre.value = p.nombre;
        if (libre("descripcion")) form.descripcion.value = p.descripcion;

        if (libre("estado")) {
            // Busca el radio de estado correspondiente. Convierte "no molestar" a "no-molestar",
            // que es el value que usa el HTML.
            const radio = form.querySelector(
                `input[name="estado"][value="${Sesion.estadoARadio(p.estado)}"]`,
            );
            if (radio) radio.checked = true;
        }

        if (libre("foto")) pintarAvatar(p.fotoUrl);
    }

    // Muestra un mensaje debajo del botón: verde si salió bien, rojo si hubo error.
    function mensaje(texto, esError) {
        if (!guardado) {
            console.warn("perfil.js: no existe #perfil-guardado.", texto);
            return;
        }
        guardado.textContent = texto;
        guardado.classList.toggle("text-danger", esError);
        guardado.classList.toggle("text-success", !esError);
        guardado.classList.remove("d-none");
    }

    // Oculta el mensaje de abajo (por ejemplo, el "Cambios guardados" anterior).
    function ocultarMensaje() {
        if (guardado) guardado.classList.add("d-none");
    }

    // Obtiene un texto legible de un error cualquiera.
    function textoDeError(err, porDefecto) {
        return err && err.message ? err.message : porDefecto;
    }

    // =============================================
    // FOTO
    // =============================================

    // Revisa el archivo elegido ANTES de leerlo.
    // Devuelve un texto con el problema, o null si está todo bien.
    function validarArchivoImagen(archivo) {
        // Solo se aceptan imágenes (el atributo accept del HTML es solo una sugerencia).
        if (!archivo.type || !archivo.type.startsWith("image/")) {
            return "El archivo tiene que ser una imagen.";
        }
        if (archivo.size === 0) {
            return "El archivo está vacío.";
        }
        if (archivo.size > MAX_BYTES_IMAGEN) {
            const pesoMB = (archivo.size / (1024 * 1024)).toFixed(1);
            const maxMB = MAX_BYTES_IMAGEN / (1024 * 1024);
            return `La imagen pesa ${pesoMB} MB y el máximo permitido es ${maxMB} MB.`;
        }
        return null;
    }

    // Convierte el archivo elegido en una imagen cuadrada de 256 px (JPEG, data URL).
    // Se hace porque en lo recibido no hay endpoint para subir archivos,
    // y una foto original pesada no entraría en localStorage.
    // Devuelve una promesa porque leer y cargar la imagen es asíncrono.
    // Si algo falla, la promesa se rechaza con un Error con mensaje claro.
    function reducirImagen(archivo) {
        return new Promise(function (ok, fail) {
            const lector = new FileReader();
            lector.onerror = function () {
                fail(new Error("No se pudo leer el archivo de la imagen."));
            };
            lector.onabort = lector.onerror;
            lector.onload = function () {
                const img = new Image();
                img.onerror = function () {
                    fail(new Error("El archivo no es una imagen válida."));
                };
                img.onload = function () {
                    try {
                        // naturalWidth/naturalHeight son las medidas reales de la imagen.
                        const ancho = img.naturalWidth;
                        const alto = img.naturalHeight;
                        // Algunas imágenes (por ejemplo, SVG sin medidas) llegan con tamaño 0.
                        if (!ancho || !alto) {
                            throw new Error("La imagen no tiene un tamaño válido.");
                        }

                        const canvas = document.createElement("canvas");
                        canvas.width = canvas.height = LADO_FOTO;
                        const ctx = canvas.getContext("2d");
                        if (!ctx) {
                            throw new Error("Tu navegador no permite procesar la imagen.");
                        }

                        // Fondo blanco: JPEG no tiene transparencia y un PNG transparente saldría negro.
                        ctx.fillStyle = "#fff";
                        ctx.fillRect(0, 0, LADO_FOTO, LADO_FOTO);

                        // Recorta un cuadrado centrado y lo dibuja a 256x256.
                        const min = Math.min(ancho, alto);
                        ctx.drawImage(
                            img,
                            (ancho - min) / 2, (alto - min) / 2, min, min,
                            0, 0, LADO_FOTO, LADO_FOTO,
                        );

                        ok(canvas.toDataURL("image/jpeg", CALIDAD_JPEG));
                    } catch (e) {
                        fail(e instanceof Error ? e : new Error("No se pudo procesar la imagen."));
                    }
                };
                img.src = lector.result;
            };
            lector.readAsDataURL(archivo);
        });
    }

    // Cuando el usuario elige una foto (botón de la cámara), la valida, la reduce y la muestra.
    // Todavía no se guarda: se guarda al enviar el formulario.
    inputFoto.addEventListener("change", async function () {
        const archivo = inputFoto.files && inputFoto.files[0];
        if (!archivo) return;

        ocultarMensaje();

        // Cada foto elegida recibe un número. Si el usuario elige otra mientras
        // la anterior se procesa, solo vale la más nueva.
        const miNumero = ++numeroFoto;

        try {
            // Se valida tipo y tamaño ANTES de leer el archivo.
            const problema = validarArchivoImagen(archivo);
            if (problema) {
                mensaje(problema, true);
                return;
            }

            procesandoFoto = true;
            actualizarBoton();

            const foto = await reducirImagen(archivo);
            if (miNumero !== numeroFoto) return; // llegó una foto más nueva: esta se descarta
            pintarAvatar(foto);
            camposEditados.add("foto");
        } catch (e) {
            if (miNumero === numeroFoto) {
                mensaje(textoDeError(e, "No se pudo leer la imagen."), true);
            }
        } finally {
            if (miNumero === numeroFoto) {
                procesandoFoto = false;
                actualizarBoton();
            }
            // Permite volver a elegir el mismo archivo (si no, "change" no se dispara).
            inputFoto.value = "";
        }
    });

    // =============================================
    // SEGUIMIENTO DE LO QUE EL USUARIO EDITA
    // =============================================

    // Anota qué campos tocó el usuario. Los radios disparan "change"/"input" al elegirse.
    // La foto se anota aparte (en el evento change de inputFoto).
    function registrarEdicion(e) {
        const campo = e.target && e.target.name;
        if (campo === "nombre" || campo === "descripcion" || campo === "estado") {
            camposEditados.add(campo);
            // Si había un "Cambios guardados" (o un error), ya no corresponde.
            ocultarMensaje();
        }
    }
    form.addEventListener("input", registrarEdicion);
    form.addEventListener("change", registrarEdicion);

    // =============================================
    // GUARDAR CAMBIOS
    // =============================================

    form.addEventListener("submit", async function (e) {
        // Evita que el navegador recargue la página.
        e.preventDefault();

        // Evita enviar dos veces, o enviar antes de tener el perfil / la foto lista
        // (el botón ya está deshabilitado, pero Enter en un campo también envía).
        if (guardando || procesandoFoto || !perfilCargado) return;

        ocultarMensaje();

        // Muestra los mensajes de validación de Bootstrap (por ejemplo "Escribí un nombre.").
        form.classList.add("was-validated");
        if (!form.checkValidity()) return;

        guardando = true;
        actualizarBoton();
        try {
            // Sesion.guardarPerfil valida, envía a la API si hay endpoint y guarda localmente.
            const perfil = await Sesion.guardarPerfil({
                nombre: form.nombre.value,
                descripcion: form.descripcion.value,
                // form.estado.value es el radio elegido (con guion); se convierte al formato del modelo.
                estado: Sesion.radioAEstado(form.estado.value),
                fotoUrl: fotoActual,
            });

            // Lo que se guardó ya es lo que está en pantalla: no quedan ediciones pendientes.
            huboGuardado = true;
            camposEditados.clear();

            // Vuelve a mostrar los datos ya limpios y validados (por ejemplo, textos recortados).
            pintarFormulario(perfil, false);
            mensaje("Cambios guardados", false);
        } catch (err) {
            mensaje(textoDeError(err, "No se pudo guardar el perfil."), true);
        } finally {
            guardando = false;
            actualizarBoton();
        }
    });

    // =============================================
    // CARGA INICIAL
    // =============================================

    // El botón de guardar queda deshabilitado hasta que termine la carga.
    actualizarBoton();

    // Al abrir la página, obtiene el perfil (del servidor si hay endpoint, o el local)
    // y completa el formulario.
    // Si la respuesta tarda y el usuario ya empezó a escribir o a elegir foto,
    // esos campos NO se pisan (respetarEdiciones = true). Si ya guardó cambios,
    // la respuesta tardía se ignora por completo.
    Sesion.cargarPerfil()
        .then(function (perfil) {
            if (huboGuardado) return;
            pintarFormulario(perfil, true);
        })
        .catch(function () {
            mensaje("No se pudo cargar el perfil.", true);
        })
        .finally(function () {
            perfilCargado = true;
            actualizarBoton();
        });
})();