# Plazos

Exámenes, proyectos y entregas en un calendario, con un plan de estudio para cada día. Lee Moodle solo, avisa en el móvil y funciona sin conexión.

## Publicarla en GitHub

1. Crea un repositorio **público** (por ejemplo, `plazos`). Con uno privado, GitHub Pages es de pago.
2. Sube todo lo que hay en esta carpeta, incluida `.github`. En el Finder y en algunos exploradores esa carpeta está oculta, y sin ella no hay lectura automática.
3. En **Settings › Pages**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`.
4. En un par de minutos la tienes en `https://TU-USUARIO.github.io/plazos/`.

El repositorio es público, pero dentro no hay nada tuyo: los plazos se guardan en cada dispositivo y el calendario de Moodle viaja cifrado.

## Instalarla

- **iPhone:** ábrela en Safari, **Compartir › Añadir a pantalla de inicio**. Hazlo antes de meter tus plazos, porque Safari y la app instalada guardan los datos por separado.
- **Android y ordenador:** Chrome o Edge ofrecen **Instalar** en la barra de direcciones o en el menú.

## Conectar Moodle

Dentro de la app: **Conectar con Moodle › Automático**. Son cuatro pasos y te guía en cada uno.

1. **Enlace del calendario.** En Moodle, *Calendario › Importar o exportar calendarios › Exportar calendario*, marca *Todos los eventos* y cualquier periodo, y pulsa *Obtener URL del calendario*.
2. **Avisos** (opcional).
3. **Secreto.** Copia el código y guárdalo en GitHub, en *Settings › Secrets and variables › Actions*, con el nombre `PLAZOS`.
4. **En marcha.** En *Actions › Plazos*, pulsa **Run workflow**. Después se repite cada hora, entre las 6 y las 23 h más o menos.

No compartas el enlace ni el código: con ellos se puede leer tu calendario. Si se te escapan, cambia tu contraseña de Moodle: el enlace deja de valer y repites los pasos. Si entras con Google o con la cuenta del centro, el enlace no cambia; pide a quien lleva el Moodle que lo anule.

**Otro dispositivo:** en el primero, *Moodle › Copiar el código para otro dispositivo*. En el segundo, *Automático › Ya lo tengo en otro dispositivo*. Si también quieres avisos ahí, actívalos y guarda su código como `PLAZOS_2` (o `PLAZOS_3`).

### Otras dos formas

- **Archivo:** eliges el `.ics` que exporta Moodle. No hay que configurar nada y puedes repetirlo cuando quieras sin duplicar plazos.
- **Clave:** la app habla con Moodle cada vez que la abres y marca como hecho lo que ya has entregado. Solo funciona si tu centro permite el acceso desde la app móvil de Moodle.

## Si algo falla

| Qué ves | Qué pasa |
| --- | --- |
| Actions dice `respuesta 403` o `no se puede conectar` | Tu centro bloquea las conexiones de GitHub. Usa *Archivo* o *Clave*. |
| Actions dice `respuesta 200 sin calendario` | El enlace ha caducado, casi siempre por cambiar la contraseña. Copia uno nuevo. |
| «Ya no aceptan avisos» | El móvil ha retirado el permiso. Actívalos otra vez y actualiza el secreto. |
| Faltan plazos | Moodle solo exporta un periodo: normalmente, desde hace unos días hasta un año vista. |

Los plazos no pasan solos de un dispositivo a otro, salvo los de Moodle. Para llevarlos, *Ajustes › Guardar una copia* y *Recuperar una copia* en el otro.

## Qué hay dentro

- `index.html`: la app entera, en un solo archivo y sin librerías.
- `sw.js`, `manifest.webmanifest`, `icons/`: instalación, uso sin conexión y avisos.
- `herramientas/moodle.mjs` y `.github/workflows/plazos.yml`: la tarea que lee Moodle cada hora, cifra el calendario (AES-256) y lo deja en la rama `datos`.
