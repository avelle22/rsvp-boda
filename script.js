
const URL_SERVIDOR = "https://script.google.com/macros/s/AKfycbxGvhW_mA84hg7qyINu19CxyBWe-x4VASosKOpdzeKqA7I9JLLVvQgnvNj34YJP81-1/exec";

// Elementos del formulario
const nombreInvitado = document.getElementById("nombre-invitado");
const asistencia = document.getElementById("asistencia");
const nombresContainer = document.getElementById("nombres-container");
const btnConfirmar = document.getElementById("btn-confirmar");
const formulario = document.getElementById("formulario");
const mensajeFinal = document.getElementById("mensaje-final");

// Obtener código de la invitación
const parametros = new URLSearchParams(window.location.search);
const codigo = parametros.get("id");

// Consultar invitado mediante JSONP
function buscarInvitado(codigo) {
    return new Promise((resolve, reject) => {

        const callback = "rsvpCallback";
        const script = document.createElement("script");

        const tiempoLimite = setTimeout(() => {
            delete window[callback];
            script.remove();
            reject(new Error("No se pudo conectar con el servidor."));
        }, 10000);

        window[callback] = (datos) => {
            clearTimeout(tiempoLimite);
            delete window[callback];
            script.remove();
            resolve(datos);
        };

        script.onerror = () => {
            clearTimeout(tiempoLimite);
            delete window[callback];
            script.remove();
            reject(new Error("Error al consultar la invitación."));
        };

        script.src =
            `${URL_SERVIDOR}?action=buscar&id=${encodeURIComponent(codigo)}&callback=${callback}`;

        document.body.appendChild(script);
    });
}

// Mostrar invitación no válida
function mostrarError() {
    formulario.innerHTML = `
        <h1>R.S.V.P.</h1>
        <p class="descripcion">
            No encontramos tu invitación.
            Por favor, verifica tu enlace.
        </p>
    `;
}

// Inicializar formulario
async function iniciarFormulario() {

    if (!codigo) {
        mostrarError();
        return;
    }

    try {

        const invitado = await buscarInvitado(codigo);

        if (!invitado || !invitado.ok) {
            mostrarError();
            return;
        }

        // Mostrar nombre del invitado
        nombreInvitado.textContent = invitado.nombre;

        // Crear opciones de asistencia
        for (let i = 1; i <= invitado.lugares; i++) {
            const opcion = document.createElement("option");
            opcion.value = i;
            opcion.textContent = i === 1 ? "1 persona" : `${i} personas`;
            asistencia.appendChild(opcion);
        }

        // Opción para no asistir
        const noAsiste = document.createElement("option");
        noAsiste.value = "0";
        noAsiste.textContent = "No asistiremos";
        asistencia.appendChild(noAsiste);

        // Generar campos de nombres
        asistencia.addEventListener("change", () => {

            const cantidad = Number(asistencia.value);
            nombresContainer.innerHTML = "";

            if (asistencia.value === "") {
                btnConfirmar.disabled = true;
                return;
            }

            if (cantidad === 0) {
                btnConfirmar.disabled = false;
                return;
            }

            for (let i = 1; i <= cantidad; i++) {

                const grupo = document.createElement("div");
                grupo.className = "nombre-campo";

                const etiqueta = document.createElement("label");
                etiqueta.textContent = `Nombre completo asistente ${i}`;

                const campo = document.createElement("input");
                campo.type = "text";
                campo.placeholder = "Nombre y apellidos";
                campo.required = true;
                campo.className = "nombre-asistente";

                grupo.appendChild(etiqueta);
                grupo.appendChild(campo);

                nombresContainer.appendChild(grupo);
            }

            btnConfirmar.disabled = false;
        });

        // Enviar confirmación
        btnConfirmar.addEventListener("click", async () => {

            const cantidad = Number(asistencia.value);

            if (asistencia.value === "") {
                alert("Por favor, selecciona una opción.");
                return;
            }

            const campos = document.querySelectorAll(".nombre-asistente");
            const nombres = Array.from(campos).map(campo => campo.value.trim());

            if (cantidad > 0 && nombres.some(nombre => !nombre)) {
                alert("Por favor, escribe todos los nombres.");
                return;
            }

            const datos = {
                id: invitado.id,
                cantidad: cantidad,
                nombres: nombres
            };

            btnConfirmar.disabled = true;
            btnConfirmar.textContent = "ENVIANDO...";

            try {

                await fetch(URL_SERVIDOR, {
                    method: "POST",
                    mode: "no-cors",
                    headers: {
                        "Content-Type": "text/plain;charset=utf-8"
                    },
                    body: JSON.stringify(datos)
                });

                formulario.hidden = true;
                mensajeFinal.hidden = false;

            } catch (error) {

                alert("No se pudo enviar la solicitud. Intenta nuevamente.");

                btnConfirmar.disabled = false;
                btnConfirmar.textContent = "CONFIRMAR";

                console.error(error);
            }
        });

    } catch (error) {

        console.error(error);
        mostrarError();
    }
}

iniciarFormulario();
