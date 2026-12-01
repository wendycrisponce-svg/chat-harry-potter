
// musica.js
// Música ambiente de fondo, sin botones.
// Se utiliza únicamente en index.html y conversacion.html.
//
// La idea es que el usuario pueda escuchar la misma música
// mientras navega entre la selección de personajes y las conversaciones.
//
// Estructura del proyecto:
//   ChatApp/
//     index.html
//     conversacion.html
//     javaScript/
//       musica.js
//     melodia/
//       ambiente.mp3
//
// Se agrega al final del <body> de ambos HTML, después de los otros scripts.
//
// Se envuelve todo en una función para que las variables y funciones
// de este archivo no se mezclen con las de otros archivos JavaScript.
// Esta estructura se llama IIFE: función que se ejecuta inmediatamente.

(function () {
    "use strict";

    // =============================================
    // CONFIGURACIÓN (lo único que hay que modificar normalmente)
    // =============================================

    // Volumen de 0 a 1.
    // 0.15 equivale al 15 %, un volumen bajo para acompañar la conversación.
    const VOLUMEN = 0.15;

    // Nombre del archivo de audio que está dentro de la carpeta "melodia".
    const ARCHIVO_AUDIO = "ambiente.mp3";

    // Clave que identifica los datos de reproducción guardados en el navegador.
    // Se utiliza el mismo nombre en index.html y conversacion.html
    // para que ambas páginas puedan recuperar la misma información.
    const CLAVE = "chatapp_musica";

    // =============================================
    // CREAR EL REPRODUCTOR
    // =============================================

    // document.currentScript permite obtener la etiqueta <script>
    // que está ejecutando este archivo.
    //
    // A partir de su ubicación se calcula la ruta del archivo MP3.
    // Como musica.js está dentro de "javaScript", se utiliza ../ para
    // subir a la carpeta ChatApp y luego entrar en "melodia".
    //
    // De esta manera, la ruta funciona tanto desde index.html
    // como desde conversacion.html.
    const rutaAudio = new URL(
        `../melodia/${ARCHIVO_AUDIO}`,
        document.currentScript.src
    ).href;

    // Audio crea un reproductor desde JavaScript.
    // No hace falta escribir una etiqueta <audio> en el HTML.
    const audio = new Audio(rutaAudio);

    // loop hace que la canción vuelva a comenzar cuando termina.
    audio.loop = true;

    // Establece el volumen inicial.
    audio.volume = VOLUMEN;

    // Le indica al navegador que puede comenzar a descargar el audio
    // antes de que se solicite su reproducción.
    audio.preload = "auto";

    // Estas variables permiten controlar los intentos de reproducción.
    // intentoEnCurso evita ejecutar varios play() al mismo tiempo.
    let intentoEnCurso = false;

    // Indica si el audio consiguió comenzar a reproducirse.
    let audioIniciado = false;

    // Indica si el usuario interactuó con la página.
    // Esto es importante porque los navegadores pueden bloquear el autoplay.
    let huboInteraccion = false;

    // Eventos que se consideran una interacción del usuario.
    // pointerdown contempla clics y toques en dispositivos compatibles.
    // keydown contempla la interacción mediante el teclado.
    const EVENTOS_INTERACCION = ["pointerdown", "keydown"];

    // =============================================
    // RECUPERAR LA POSICIÓN ANTERIOR
    // =============================================

    // Cuando el usuario pasa de index.html a conversacion.html,
    // el reproductor anterior se destruye porque cambia el documento.
    //
    // Para intentar continuar la canción, guardamos su posición
    // en sessionStorage y la recuperamos al cargar la siguiente página.

    // Esta función lee la información que se guardó anteriormente.
    function leerEstado() {
        try {
            // sessionStorage guarda información durante la sesión de la pestaña.
            // JSON.parse convierte el texto guardado nuevamente en un objeto.
            const dato = JSON.parse(sessionStorage.getItem(CLAVE));

            // Comprobamos que existan los datos y que sean números válidos.
            if (
                dato &&
                Number.isFinite(dato.tiempo) &&
                Number.isFinite(dato.guardadoEn)
            ) {
                return dato;
            }
        } catch (error) {
            // Si el navegador no permite acceder a sessionStorage
            // o los datos no se pueden interpretar, no se recupera la posición.
        }

        // Si no hay información válida, se devuelve null.
        // Esto significa que la canción comenzará desde el principio.
        return null;
    }

    // loadedmetadata se ejecuta cuando el navegador ya conoce
    // los metadatos del audio, incluida su duración.
    //
    // Es necesario esperar este evento porque no podemos calcular
    // correctamente la posición si todavía no conocemos la duración.
    audio.addEventListener("loadedmetadata", () => {

        // Recuperamos los datos guardados en la página anterior.
        const estado = leerEstado();

        // Si existe un estado válido y conocemos la duración,
        // calculamos desde qué segundo debería continuar la canción.
        if (estado && audio.duration) {

            // Calculamos cuánto tiempo pasó desde que se guardó la posición.
            // Se divide por 1000 porque Date.now() trabaja en milisegundos.
            const transcurrido = Math.max(
                0,
                (Date.now() - estado.guardadoEn) / 1000
            );

            // Sumamos el tiempo transcurrido al segundo en que estaba la canción.
            // Así intentamos compensar el tiempo que tardó en cargar la página nueva.
            const posicion = estado.tiempo + transcurrido;

            // El operador % evita que la posición supere la duración del audio.
            // Si la canción ya terminó durante la carga, vuelve al punto correspondiente.
            audio.currentTime = posicion % audio.duration;
        }
    });

    // =============================================
    // GUARDAR LA POSICIÓN AL SALIR
    // =============================================

    // pagehide se ejecuta cuando el navegador está abandonando la página.
    // Se utiliza para guardar la posición antes de que el reproductor desaparezca.
    window.addEventListener("pagehide", () => {

        try {
            // Guardamos un objeto convertido a texto JSON.
            // Se almacenan tres datos:
            //
            // tiempo: segundo exacto en el que estaba la canción.
            // guardadoEn: fecha y hora en que se guardó la posición.
            // habilitada: indica si el usuario ya interactuó o si el audio comenzó.
            //
            // sessionStorage permite que la siguiente página de la misma pestaña
            // pueda recuperar estos datos.
            sessionStorage.setItem(
                CLAVE,
                JSON.stringify({
                    tiempo: audio.currentTime,
                    guardadoEn: Date.now(),
                    habilitada: audioIniciado || huboInteraccion
                })
            );

        } catch (error) {
            // Si no se puede guardar la información,
            // la siguiente página intentará comenzar desde cero.
        }
    });

    // =============================================
    // CONTROL DE LA REPRODUCCIÓN
    // =============================================

    // Esta función elimina los eventos que esperan una interacción.
    // Una vez que el audio comienza, ya no necesitamos seguir escuchándolos.
    function quitarEscuchas() {

        EVENTOS_INTERACCION.forEach((evento) => {

            // removeEventListener elimina el evento que se había registrado.
            // El true indica que se utiliza la fase de captura.
            document.removeEventListener(
                evento,
                manejarInteraccion,
                true
            );
        });
    }

    // Esta función intenta iniciar la reproducción del audio.
    function intentarReproducir() {

        // Si el audio ya está reproduciéndose, no hace falta volver a iniciarlo.
        // Tampoco hacemos otro intento si ya existe uno pendiente.
        if (!audio.paused || intentoEnCurso) {
            return;
        }

        // Indicamos que hay un intento en curso.
        intentoEnCurso = true;

        // play() solicita al navegador que reproduzca el audio.
        // Devuelve una promesa porque el navegador puede aceptar o rechazar
        // la solicitud según sus permisos y políticas de reproducción.
        audio.play()

            // Si la promesa se cumple, significa que el audio pudo comenzar.
            .then(() => {

                // Registramos que la música ya se inició.
                audioIniciado = true;

                // Quitamos los eventos de interacción porque ya no hacen falta.
                quitarEscuchas();
            })

            // Si la promesa se rechaza, el navegador puede haber bloqueado
            // la reproducción automática.
            .catch((error) => {

                // NotAllowedError suele indicar que el navegador bloqueó
                // el autoplay porque todavía no hubo una interacción válida.
                //
                // AbortError puede aparecer si la reproducción fue interrumpida.
                // En esos casos esperamos una nueva interacción.
                //
                // Otros errores se muestran en la consola para poder identificarlos.
                if (
                    error.name !== "NotAllowedError" &&
                    error.name !== "AbortError"
                ) {
                    console.warn(
                        "No se pudo iniciar la música:",
                        error
                    );
                }
            })

            // finally se ejecuta tanto si la promesa se cumple como si falla.
            // Permite liberar el control para que se pueda intentar nuevamente.
            .finally(() => {
                intentoEnCurso = false;
            });
    }

    // Esta función se ejecuta cuando el usuario interactúa con la página.
    function manejarInteraccion() {

        // Registramos que hubo una interacción.
        huboInteraccion = true;

        // Volvemos a intentar reproducir la música.
        intentarReproducir();
    }

    // =============================================
    // ESPERAR UNA INTERACCIÓN SI EL AUTOPLAY ES BLOQUEADO
    // =============================================

    // Registramos los eventos de interacción.
    // Si el primer intento automático falla, estos eventos permiten
    // volver a solicitar la reproducción cuando el usuario interactúe.
    EVENTOS_INTERACCION.forEach((evento) => {

        document.addEventListener(
            evento,
            manejarInteraccion,
            {
                // passive evita que el navegador espere a que el evento
                // termine para realizar acciones relacionadas con el desplazamiento.
                passive: true,

                // capture permite detectar la interacción durante la fase de captura.
                capture: true
            }
        );
    });

    // Realizamos el primer intento apenas se ejecuta el archivo.
    // Si el navegador permite el autoplay, la música comienza.
    // Si lo bloquea, queda esperando una interacción.
    intentarReproducir();

    // =============================================
    // RECUPERAR LA PÁGINA DESDE LA CACHÉ DEL NAVEGADOR
    // =============================================

    // pageshow se ejecuta cuando se muestra una página.
    // Si persisted es true, significa que el navegador restauró
    // la página desde su caché de navegación (bfcache).
    window.addEventListener("pageshow", (evento) => {

        if (evento.persisted) {

            // Volvemos a intentar reproducir el audio.
            intentarReproducir();
        }
    });

    // =============================================
    // CONTROL DE ERRORES DEL ARCHIVO
    // =============================================

    // Si el archivo MP3 no se encuentra o no puede cargarse,
    // se muestra un mensaje en la consola.
    //
    // Esto ayuda a distinguir un problema de ruta o carga
    // de un bloqueo de reproducción automática.
    audio.addEventListener("error", () => {

        console.warn(
            "No se pudo cargar la música de fondo:",
            rutaAudio
        );

        // Quitamos los eventos porque no tiene sentido seguir
        // intentando reproducir un archivo que no pudo cargarse.
        quitarEscuchas();
    });

})();
