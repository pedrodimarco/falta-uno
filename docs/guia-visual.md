# Guía visual de Falta uno

Referencia: proyecto de Falta uno en OpenDesign, `web-login.html`,
`assets/theme.css` y la dirección «Club contemporáneo». Extraída el 26/11/2026.
La guía define una identidad común para web y mobile; los componentes y la
navegación se implementan por separado en cada plataforma.

## Identidad

Un club contemporáneo: fondos claros, tinta verde oscura y un acento lima para
la acción principal. La interfaz prioriza la información del partido y la
decisión que puede tomar la persona. Usar superficies planas, bordes finos,
espacio generoso e ilustraciones geométricas de cancha. Evitar sombras en
tarjetas, degradados y decoración que compita con el contenido.

La marca se presenta como `falta uno.` en Manrope 600 junto al símbolo de cancha
lima. El símbolo y las canchas decorativas son vectores o geometría CSS; no
necesitan imágenes rasterizadas. No deben anunciarse al lector de pantalla
cuando acompañan al nombre visible.

## Tokens y colores

La implementación web vive en
[`product-tokens.css`](../apps/web/src/styles/product-tokens.css), bajo la clase
`.product-theme`. Hay tres capas: valores primitivos → roles semánticos →
especificaciones de componentes. Las pantallas consumen roles como
`--color-text` y `--button-background`; los colores no se redefinen por pantalla.

| Rol semántico                     | OKLCH de OpenDesign    | sRGB aproximado para referencia nativa |
| --------------------------------- | ---------------------- | -------------------------------------- |
| Fondo                             | `oklch(97% 0.006 160)` | `#f2f6f4`                              |
| Superficie                        | `oklch(99% 0.002 160)` | `#fbfcfb`                              |
| Texto / panel oscuro              | `oklch(24% 0.026 164)` | `#13231c`                              |
| Texto secundario / borde de campo | `oklch(46% 0.015 163)` | `#515b56`                              |
| Separador / borde de tarjeta      | `oklch(82% 0.012 163)` | `#bec7c2`                              |
| Acción principal                  | `oklch(88% 0.18 125)`  | `#bdeb58`                              |
| Información                       | `oklch(38% 0.045 245)` | `#2e4559`                              |
| Éxito                             | `oklch(40% 0.09 155)`  | `#115531`                              |
| Advertencia                       | `oklch(42% 0.09 75)`   | `#694500`                              |
| Error / acción destructiva        | `oklch(44% 0.15 25)`   | `#942124`                              |

El acento lleva texto oscuro. El panel oscuro lleva texto claro. Los colores de
estado siempre acompañan una explicación o un icono con significado; el color
solo no alcanza. El borde claro separa superficies, pero no identifica por sí
solo un campo: los campos usan el borde de texto secundario.

Contrastes calculados convirtiendo los valores OKLCH a sRGB: texto/fondo ≈15:1,
texto secundario/superficie ≈6,9:1 y texto/acción lima ≈11,8:1. Estas combinaciones
superan 4,5:1; cualquier variante nueva debe comprobarse sobre su fondo real.

## Tipografía y ritmo

- **Títulos y marca:** Manrope, peso 600, interlineado 1,1–1,3 y tracking entre
  −0,025 y −0,03 em en títulos grandes.
- **Cuerpo y controles:** DM Sans, pesos 400, 500 y 600, interlineado 1,5–1,55.
- **Escala:** 12, 14, 16, 20, 24, 32, 40 y 56. El texto principal usa 16; los
  metadatos breves pueden usar 12. No trasladar los textos de 9–11 del prototipo
  a instrucciones o formularios de la aplicación.
- **Antetítulos:** mayúsculas, 12, peso 600 y tracking 0,08 em.
- **Fechas, cupos y plazos:** cifras tabulares cuando se comparen o actualicen.
- **Espaciado:** base de 4, priorizando múltiplos de 8. Valores habituales:
  8, 12, 16, 20, 24, 28, 32, 40, 48 y 64. Los espacios menores pertenecen a un
  grupo; los mayores separan secciones.

Web ya carga ambas fuentes con `display=swap` y tiene fuentes de respaldo.
Mobile deberá cargar sus archivos y pesos correspondientes antes de adoptar
esta tipografía; no simular Manrope 600 con una fuente del sistema en negrita.

## Componentes y estados

| Elemento         | Especificación                                                                         |
| ---------------- | -------------------------------------------------------------------------------------- |
| Botón principal  | Fondo lima, texto tinta, alto mínimo 48, radio 12, texto 14/600                        |
| Botón secundario | Fondo transparente, borde de texto secundario, texto tinta                             |
| Campo            | Etiqueta visible 14/500, texto 16, alto mínimo 48, radio 10, borde de texto secundario |
| Tarjeta          | Superficie clara, borde de 1, radio 16, sin sombra                                     |
| Panel de marca   | Fondo tinta, radio 20, texto claro, cancha geométrica sutil                            |
| Aviso            | Texto explícito, superficie tonal y radio 12; error anunciado con `role="alert"`       |
| Foco web         | Contorno tinta de 2 y separación de 4; visible con teclado                             |

En hover, aclarar el botón principal con superficie al 18 %. Durante el envío,
bloquear la acción duplicada y la edición de los campos; mostrar «Preparando
enlace…». El error conserva los datos y permite volver a intentar. El resultado
se anuncia mediante una región de estado. El botón deshabilitado reduce su
opacidad a 0,55 y conserva su etiqueta explicativa.

Usar transiciones de entrada de 200 ms y salida de 140 ms, con
`cubic-bezier(0.23, 1, 0.32, 1)`. Respetar movimiento reducido. Los controles no
deben depender de hover para entenderse o funcionar.

## Composición y adaptación

**Web:** contenedor de producto hasta 1280 y encabezado hasta 1360. Márgenes
laterales de 40 en escritorio, 24 en tablet y 20 en celular. Los umbrales de esta
referencia son 1100, 900 y 600, elegidos por el espacio que necesita el contenido.

**Login:** grilla centrada de hasta 1080, panel de marca flexible y formulario
de 440, separados por 64. Bajo 1100, formulario de 380 y separación de 28. Bajo
900, una columna de hasta 560: mensaje de marca seguido por el formulario. El
mensaje pasa de 56 a 40/36; no ocultar etiquetas ni controles. El contenido puede
crecer con los avisos de envío y error sin quedar recortado.

**Mobile nativo, siguiente etapa:** usar `View`, `Text`, `TextInput` y controles
nativos; llevar los colores sRGB al tema nativo, sin importar CSS ni HTML. Adoptar
márgenes de 20, áreas seguras, teclado y escalado de texto del sistema. Mantener
objetivos táctiles de al menos 48 y probar en dispositivo. Los marcos de teléfono,
notch y barras de sistema de OpenDesign pertenecen al prototipo: no dibujarlos en
la aplicación. El login web adaptable no reemplaza esa implementación.

## Comunicación y autenticación

Usar español rioplatense: «Entrá», «Organizá», «Confirmá», «Revisá tu correo».
Explicar qué pasó y qué puede hacer la persona a continuación. La guía visual no define los métodos de autenticación: estos dependen de la
funcionalidad habilitada por la API. El alcance visual de esta entrega conserva
el enlace de correo de un solo uso. Un método adicional, como el acceso local
con contraseña para pruebas, requiere su propia implementación y documentación;
no debe incorporarse solo por aparecer en el prototipo. No agregar botones
sociales ni autenticación simulada.

Mantener el aviso «Acceso de prueba» mientras la aplicación no esté abierta al
público. El encabezado previo al acceso ofrece volver a la landing. La pantalla
de confirmación mantiene la acción explícita para consumir el enlace, sus
errores y la posibilidad de pedir otro. El aviso visual no constituye una
restricción de cuentas; el pendiente del servidor está documentado en el
[README web](../apps/web/README.md#restricción-real-de-pruebas-pendiente-en-backend).

## Alcance de esta entrega

Implementados: tokens web, marco de acceso, Login y presentación de la
confirmación del enlace. La landing conserva sus estilos actuales. La agenda,
el detalle, los formularios de partidos y la aplicación nativa migrarán por
recorridos posteriores. No hay un tema oscuro general ni un paquete de tokens
compartidos todavía: extraer un paquete cuando mobile consuma estos valores,
manteniendo una sola fuente para los valores comunes.
