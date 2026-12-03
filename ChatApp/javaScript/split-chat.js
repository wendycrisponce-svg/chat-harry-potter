// split-chat.js
// Coordina la lista de contactos (izquierda) y el panel de conversación (derecha)
// en una misma pantalla sin modificar el backend ni reescribir index.js o conversacion.js.

(function () {
    "use strict";

    if (!listaContactos || !listaMensajes) return;

    let contactoActivoId = typeof contactoId === "string" && contactoId ? contactoId : null;

    function esPantallaDividida() {
        return window.matchMedia("(min-width: 992px)").matches;
    }

    function marcarTarjetaActiva(id) {
        listaContactos.querySelectorAll(".contacto").forEach((tarjeta) => {
            const url = new URL(tarjeta.href, window.location.origin);
            const idTarjeta = url.searchParams.get("id");
            const activa = Boolean(id && idTarjeta === id);
            tarjeta.classList.toggle("active", activa);
            tarjeta.setAttribute("aria-current", activa ? "true" : "false");
        });
    }

    function mostrarEstadoInicialDerecha() {
        if (contactoActivoId) return;
        if (nombreContacto) nombreContacto.textContent = "Seleccioná un chat";
        if (estadoContacto) estadoContacto.textContent = "";
        if (estadoPunto) estadoPunto.removeAttribute("data-estado");
        if (fotoContacto && typeof rutaImagenPorDefecto === "function") {
            fotoContacto.src = rutaImagenPorDefecto();
            fotoContacto.alt = "";
        }
        bloquearFormulario(true);
        listaMensajes.replaceChildren();
        const aviso = document.createElement("p");
        aviso.classList.add("text-body-secondary", "text-center", "my-auto", "p-4");
        aviso.textContent = "Elegí un personaje de la lista para ver la conversación.";
        listaMensajes.append(aviso);
    }

    // Reemplaza la carga inicial de conversacion.js cuando no hay contacto seleccionado
    if (!contactoActivoId) {
        mostrarEstadoInicialDerecha();
    }

    // Expone una función para abrir un contacto desde la lista izquierda
    window.abrirContactoEnPanel = async function (nuevoId) {
        if (!nuevoId) return;
        contactoActivoId = String(nuevoId);

        // Actualiza la variable global usada por las funciones de conversacion.js
        // (en conversacion.js, declarala con `let contactoId = parametrosURL.get("id");`)
        if (typeof window.setContactoActivo === "function") {
            window.setContactoActivo(contactoActivoId);
        }

        const urlActual = new URL(window.location.href);
        urlActual.searchParams.set("id", contactoActivoId);
        window.history.replaceState({}, "", urlActual);

        marcarTarjetaActiva(contactoActivoId);
        bloquearFormulario(false);

        try {
            await cargarDatosContacto();
            await marcarMensajesLeidos();
            await cargarMensajes("auto");
            if (typeof cargarContactos === "function") {
                await cargarContactos();
                marcarTarjetaActiva(contactoActivoId);
            }
        } catch (error) {
            mostrarError(error.message);
        }
    };

    // Intercepta clics en los contactos de la lista en vista dividida (escritorio)
    listaContactos.addEventListener("click", (evento) => {
        if (!esPantallaDividida()) return;

        const enlace = evento.target.closest("a.contacto");
        if (!enlace || !listaContactos.contains(enlace)) return;

        const url = new URL(enlace.href, window.location.origin);
        const idSeleccionado = url.searchParams.get("id");
        if (!idSeleccionado) return;

        evento.preventDefault();
        window.abrirContactoEnPanel(idSeleccionado);
    });

    // Reaplica el resaltado activo cada vez que index.js vuelve a renderizar la lista
    const observadorLista = new MutationObserver(() => {
        marcarTarjetaActiva(contactoActivoId);
    });
    observadorLista.observe(listaContactos, { childList: true });
})();