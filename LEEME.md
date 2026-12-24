# Plazos

Exámenes, proyectos y entregas en un calendario, con un plan de estudio para cada día. Lee tu Moodle por su cuenta, avisa en el móvil y funciona sin conexión.

## Publicarla en GitHub

1. Crea un repositorio **público** (por ejemplo, `plazos`). Con uno privado, GitHub Pages es de pago.
2. Sube todo lo que hay en esta carpeta, incluida `.github`. En algunos exploradores esa carpeta está oculta; solo hace falta para los avisos con la app cerrada.
3. En **Settings › Pages**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`.
4. En un par de minutos la tienes en `https://TU-USUARIO.github.io/plazos/`.

El repositorio es público, pero dentro no hay nada tuyo: los plazos se guardan en cada dispositivo y el calendario de Moodle viaja cifrado.

## Instalarla

- **iPhone:** ábrela en Safari, **Compartir › Añadir a pantalla de inicio**. Hazlo antes de meter tus plazos, porque Safari y la app instalada guardan los datos por separado.
- **Android y ordenador:** Chrome o Edge ofrecen **Instalar** en la barra de direcciones o en el menú.

## Conectar Moodle

**Conectar con Moodle › Cuenta.** Escribe la dirección (vale con el dominio de tu centro), tu usuario y tu contraseña de Moodle, y pulsa **Entrar**. Plazos lee el calendario en ese momento y cada vez que la abres, y marca como hecho lo que ya has entregado.

La contraseña va directa a tu Moodle y no se guarda. En el dispositivo queda un permiso de acceso como el de la app oficial. Moodle lo retira cada cierto tiempo (12 semanas, si tu centro no lo ha cambiado) y entonces la app te pide entrar otra vez.

- ¿Entras con Google? Usa **Entro con Google u otro servicio**.
- ¿Tu centro no deja entrar desde otras apps? Usa **Archivo**: eliges el `.ics` que exporta Moodle y puedes repetirlo sin duplicar plazos.

### Avisos con la app cerrada (opcional)

GitHub mira tu calendario cada hora y te avisa si aparece una entrega o cambia una fecha. Conecta antes tu cuenta y abre **Moodle › Recibir avisos con Plazos cerrada**. La app te guía:

1. Activa los avisos.
2. Copia el código y guárdalo en GitHub, en *Settings › Secrets and variables › Actions*, con el nombre `PLAZOS`.
3. En *Actions › Plazos*, pulsa **Run workflow**. Después se repite cada hora, entre las 6 y las 23 h más o menos.

No compartas ese código: con él se puede leer tu calendario. Si se te escapa, cambia tu contraseña de Moodle y repite los pasos. Si entras con Google o con la cuenta del centro, eso no lo anula; pide a quien lleva el Moodle que lo haga.

**Otro dispositivo:** entra también allí con tu cuenta. Para recibir avisos en los dos, actívalos en el segundo y guarda su código como `PLAZOS_2` (o `PLAZOS_3`).

## Si algo falla

| Qué ves | Qué pasa |
| --- | --- |
| «No encuentro un Moodle en esa dirección» | Entra en tu Moodle con el navegador y copia la dirección de la barra. |
| «Tu centro no deja entrar desde otras apps» | Tiene apagado el acceso para móviles. Usa *Archivo* o *GitHub*. |
| «Vuelve a entrar en Moodle» | El permiso ha caducado. Entra otra vez; tus plazos siguen ahí. |
| En *Actions* no aparece Plazos | Falta la carpeta `.github`. En la app, los pasos de los avisos te dejan crearla con un botón. |
| *Actions* dice `respuesta 403` o `no se puede conectar` | Tu centro bloquea las conexiones de GitHub. La cuenta sigue funcionando; los avisos, no. |
| *Actions* dice `respuesta 200 sin calendario` | El enlace ha caducado, casi siempre por cambiar la contraseña. Vuelve a entrar con tu cuenta y copia el código nuevo. |
| «Ya no aceptan avisos» | El móvil ha retirado el permiso. Actívalos otra vez y actualiza el secreto. |

Los plazos no pasan solos de un dispositivo a otro, salvo los de Moodle. Para llevarlos, *Ajustes › Guardar una copia* y *Recuperar una copia* en el otro.

## Qué hay dentro

- `index.html`: la app entera, en un solo archivo y sin librerías.
- `sw.js`, `manifest.webmanifest`, `icons/`: instalación, uso sin conexión y avisos.
- `herramientas/moodle.mjs` y `.github/workflows/plazos.yml`: la tarea que lee Moodle cada hora, cifra el calendario (AES-256) y lo deja en la rama `datos`.
