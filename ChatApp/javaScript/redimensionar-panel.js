// redimensionar-panel.js
// Permite al usuario arrastrar el divisor entre la lista de contactos y el chat
// y guarda el ancho preferido en localStorage.

(function () {
    "use strict";

    const CLAVE_ANCHO = "hogwartsChatAnchoSidebar";
    const ANCHO_POR_DEFECTO = 380;
    const ANCHO_MINIMO = 280;
    const ANCHO_MAXIMO_PORCENTAJE = 0.65;

    const sidebar = document.querySelector("aside");
    const divisor = document.getElementById("divisor-columnas");

    if (!sidebar || !divisor) return;

    function obtenerAnchoMaximo() {
        return Math.max(ANCHO_MINIMO, Math.floor(window.innerWidth * ANCHO_MAXIMO_PORCENTAJE));
    }

    function limitarAncho(valor) {
        return Math.min(Math.max(valor, ANCHO_MINIMO), obtenerAnchoMaximo());
    }

    function aplicarAncho(pixeles) {
        const anchoFinal = limitarAncho(pixeles);
        document.documentElement.style.setProperty("--ancho-sidebar", `${anchoFinal}px`);
        return anchoFinal;
    }

    function guardarAncho(pixeles) {
        try {
            localStorage.setItem(CLAVE_ANCHO, String(pixeles));
        } catch (error) {
            console.warn("No se pudo guardar el ancho del panel:", error);
        }
    }

    function cargarAnchoGuardado() {
        try {
            const guardado = Number(localStorage.getItem(CLAVE_ANCHO));
            if (Number.isFinite(guardado) && guardado > 0) {
                aplicarAncho(guardado);
                return;
            }
        } catch (error) {
            console.warn("No se pudo leer el ancho guardado:", error);
        }
        aplicarAncho(ANCHO_POR_DEFECTO);
    }

    let arrastrando = false;

    divisor.addEventListener("pointerdown", (evento) => {
        if (!window.matchMedia("(min-width: 992px)").matches) return;
        evento.preventDefault();
        arrastrando = true;
        divisor.setPointerCapture(evento.pointerId);
        divisor.classList.add("arrastrando");
        document.body.classList.add("redimensionando-panel");
    });

    divisor.addEventListener("pointermove", (evento) => {
        if (!arrastrando) return;
        const rectFila = sidebar.parentElement
            ? sidebar.parentElement.getBoundingClientRect()
            : { left: 0 };
        const nuevoAncho = evento.clientX - rectFila.left;
        aplicarAncho(nuevoAncho);
    });

    function finalizarArrastre(evento) {
        if (!arrastrando) return;
        arrastrando = false;
        if (divisor.hasPointerCapture(evento.pointerId)) {
            divisor.releasePointerCapture(evento.pointerId);
        }
        divisor.classList.remove("arrastrando");
        document.body.classList.remove("redimensionando-panel");

        const anchoActual = Math.round(sidebar.getBoundingClientRect().width);
        guardarAncho(aplicarAncho(anchoActual));
    }

    divisor.addEventListener("pointerup", finalizarArrastre);
    divisor.addEventListener("pointercancel", finalizarArrastre);

    // Doble clic en el divisor para volver al ancho original
    divisor.addEventListener("dblclick", () => {
        const anchoRestaurado = aplicarAncho(ANCHO_POR_DEFECTO);
        guardarAncho(anchoRestaurado);
    });

    // Reajusta si se achica la ventana del navegador
    window.addEventListener("resize", () => {
        const anchoActual = parseFloat(
            getComputedStyle(document.documentElement).getPropertyValue("--ancho-sidebar"),
        );
        if (Number.isFinite(anchoActual)) {
            aplicarAncho(anchoActual);
        }
    });

    cargarAnchoGuardado();
})();