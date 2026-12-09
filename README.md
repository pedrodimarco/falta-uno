# Falta uno

Primera entrega local para organizar partidos entre amigos. React + TypeScript en la web, Node.js + Express en la API y SQLite para persistencia. La aplicación React Native con Expo ya utiliza esta misma API.

## Ejecutar

Requiere Node.js 24.15 o superior y npm (las pruebas web usan jsdom).

La versión de referencia para desarrollo y CI está fijada en `.nvmrc` (24.22.2). Si usás nvm, ejecutá `nvm install` y `nvm use` desde la raíz para utilizarla.

```bash
npm install
npm run dev
```

Abrí la dirección que imprime Vite, normalmente `http://127.0.0.1:5173`. La API escucha en `http://127.0.0.1:3001`; Vite reenvía `/api` para mantener las cookies en el mismo origen. No mezcles `localhost` con `127.0.0.1` durante una sesión.

Para probar la compilación servida por Express:

```bash
npm run build
APP_URL=http://127.0.0.1:3001 npm start
```

Abrí `http://127.0.0.1:3001`. Por defecto ambos servidores escuchan solo en la interfaz local. Para usar un teléfono, seguí la configuración de red de la aplicación móvil indicada abajo. Esta entrega no está publicada. El enlace y WhatsApp están preparados, pero un enlace local solo funciona en esta computadora; para compartir realmente hace falta desplegar el servidor con una dirección pública.

## Aplicación móvil

La primera versión con React Native y Expo está en `apps/mobile`, con acceso por correo, partidos, creación, participación, lista de espera y ofertas. Usá `npm run dev:mobile` para iniciar Metro. Para probar en Expo Go necesitás configurar la IP local de la API y ejecutarla con `HOST=0.0.0.0 npm run dev:api`.

La preparación paso a paso, estructura y limitaciones están en [apps/mobile/README.md](apps/mobile/README.md).

## Qué funciona

- Crear partidos de fútbol 5, pádel, básquet u otro deporte.
- Indicar lugar, fecha, zona horaria, cupos, notas y costo por persona en UYU.
- Consultar partidos por enlace sin identificarse.
- Ingresar por correo con un enlace de un solo uso y confirmar o cancelar la participación propia.
- Incluir al organizador como jugador, de forma opcional.
- Editar los datos del partido y agregar o quitar jugadores desde la cuenta organizadora, en web y móvil.
- Listar los partidos organizados o en los que participa la sesión actual.
- Copiar el enlace o abrir WhatsApp con un mensaje preparado; el envío lo hace el usuario.
- Persistir datos y sesiones tras reiniciar el servidor.
- Actualizar el detalle cada 15 segundos y al recuperar el foco.
- Anotarse y salir de una lista de espera ordenada.
- Reservar cupos mediante ofertas con aceptación, rechazo y vencimiento automático.
- Preparar avisos de cupos en el buzón local, con reintentos si falla la entrega.

## Gestión del organizador

Desde el detalle, la cuenta organizadora puede editar deporte, título, fecha/hora, zona horaria, lugar, cupos, costo por persona y notas hasta el inicio del encuentro. La identidad del organizador no se transfiere. El borrador se conserva durante las actualizaciones automáticas; si otra pantalla guardó cambios, se exige cargar la última versión antes de volver a guardar.

Se pueden agregar cuentas por su correo exacto (incluidas las de prueba con contraseña) o invitados por nombre, sin crearles una cuenta. Los invitados quedan identificados como tales y solo el organizador gestiona su participación. Personas con el mismo nombre pueden ser distintas; reintentar la misma solicitud de invitado no duplica el cupo. No hay buscador público de cuentas ni correos visibles en el detalle.

Los agregados confirman un cupo disponible: no saltan la lista de espera ni ocupan reservas ajenas. Si la persona ya tiene una oferta vigente, el organizador puede confirmar ese lugar. Se pueden quitar confirmados y personas en espera; las posiciones restantes mantienen su orden y una baja ofrece el cupo al siguiente. No se puede reducir la capacidad por debajo de confirmados más reservas vigentes.

La baja propia se permite hasta una hora antes, incluyendo el instante del límite; el organizador puede quitar jugadores hasta el inicio. Adelantar el horario acorta las ofertas cuando sea necesario; posponerlo no extiende ofertas ya emitidas. El límite de baja propia se recalcula según el horario guardado. Los cambios se ven al actualizar el detalle, sin avisos automáticos de edición o bajas en esta entrega.

La cancelación del encuentro hasta dos horas antes está acordada, pero todavía no está implementada. La raíz `/` muestra la landing promocional; “Mis partidos” está en `/partidos` y se abre después de ingresar. La web comunica «En desarrollo» y conserva el acceso de prueba por URL directa en `/ingresar`; la restricción a correos habilitados sigue pendiente en el backend (ver [entrada y navegación web](apps/web/README.md#entrada-y-navegación)). El listado público de próximos encuentros es una siguiente entrega.

## Acceso local con email y contraseña

Para probar con varias personas, ejecutá `npm run dev` y abrí `http://127.0.0.1:5173/ingresar`. Elegí **Crear una cuenta de prueba**, ingresá nombre, un email con formato válido (por ejemplo `jugador1@example.test`) y una contraseña de 8 a 128 caracteres. La cuenta queda activa inmediatamente: **no se envía ni se verifica ningún correo**.

Usá otro email para cada jugador. Después de registrarte, el formulario vuelve al destino solicitado o a `/partidos`. Para volver a entrar, usá el mismo email y contraseña. Podés mantener al organizador en un navegador y a otro jugador en una ventana privada o un segundo navegador; las pestañas del mismo perfil comparten sesión. Las mismas credenciales funcionan en React Native y la cuenta conserva sus partidos al reiniciar la API.

El acceso está habilitado cuando `NODE_ENV` está ausente o es `development`. `LOCAL_PASSWORD_AUTH=false` lo deshabilita; reiniciá la API después de cambiar la configuración. Fuera de desarrollo las rutas no se habilitan, y pedir `LOCAL_PASSWORD_AUTH=true` hace fallar el arranque. `createApplication` exige habilitarlo explícitamente y también rechaza esta opción en producción. Deshabilitar el método no cierra sesiones ya emitidas: se revocan con “Cerrar sesión” o vencen a los treinta días. Las cuentas sin verificación y sus datos son para pruebas locales, no para trasladarlas a producción.

Cada contraseña se guarda con scrypt y salt aleatorio; nunca en texto plano. El cliente conserva únicamente la credencial de sesión existente (cookie HttpOnly en web, SecureStore en Android/iOS). Registro e ingreso comparten un límite de diez intentos por correo y cien por IP cada quince minutos, persistido entre reinicios. Los intentos por contraseña se cuentan separados de los del enlace. Se admiten dos cálculos de contraseña simultáneos por proceso; si se supera ese límite se pide reintentar.

Registrar un correo existente no asigna ni cambia su contraseña. Una cuenta creada anteriormente solo por enlace sigue entrando por enlace; para probar contraseñas creá una cuenta con otro email. No se implementan recuperación ni cambio de contraseña en este acceso de desarrollo. El botón **Usar enlace por correo** conserva el flujo anterior como alternativa.

## Acceso por correo (alternativa)

Este método alternativo no utiliza contraseña. Ingresá tu nombre y correo para pedir un enlace. En el modo local elegido, la aplicación **no envía mensajes a tu casilla**: guarda un correo de prueba en `.data/mail/`.

1. Ejecutá `npm run dev` y abrí `http://127.0.0.1:5173`.
2. Abrí `/ingresar` manualmente y pedí un enlace con tu nombre y correo. La landing pública no enlaza al acceso de prueba.
3. En otra terminal, desde la raíz del proyecto, ejecutá `npm run mail:latest`.
4. Copiá el enlace del correo y abrilo **en el mismo navegador y con el mismo host donde lo pediste**.
5. Presioná “Confirmar acceso”. Volverás al partido o a la pantalla de origen. Confirmar asistencia sigue siendo una acción explícita.

El enlace vence a los diez minutos y se consume una sola vez. Una cookie temporal lo vincula al navegador que lo pidió. Para acceder desde otro navegador, pedí otro enlace con el mismo correo: se recupera la misma identidad, los mismos partidos y las mismas participaciones. Se pide el nombre en cada solicitud; una cuenta existente conserva su nombre original.

Las sesiones duran treinta días. “Cerrar sesión” revoca la credencial de ese navegador. El correo se muestra únicamente en la sesión privada; los detalles públicos de un partido muestran los nombres de los participantes.

Los tokens de acceso y sesión se guardan como hashes en SQLite. Las cookies son HttpOnly y SameSite=Lax. La verificación se realiza mediante POST después de una confirmación; abrir el enlace no lo consume automáticamente. El token va en el fragmento de la URL y la interfaz lo retira de la barra de direcciones.

Se admite una solicitud por correo cada minuto, hasta cinco por hora, y veinte por IP por hora. Pedir un enlace no crea una cuenta ni inicia sesión. La respuesta no informa si el correo ya estaba registrado ni devuelve el enlace.

### Partidos de la versión anterior

Si todavía conservás la cookie de una sesión anónima, ingresá desde ese navegador y verificá tu correo. Los partidos y participaciones se vinculan a la cuenta. Si el correo ya tiene una cuenta, se combinan las participaciones sin ocupar dos cupos en un mismo partido. Las credenciales anónimas anteriores se revocan al vincularlas.

Una sesión anterior sin cookie no puede recuperarse automáticamente. Ya no está disponible el acceso mediante nombre solamente.

### Configuración y envío real

Los valores opcionales están en `.env.example`. Podés copiarlos a `.env` en la raíz; el servidor carga ese archivo al arrancar. `APP_URL` fija el origen de los enlaces y debe coincidir con la dirección que usás en el navegador. Para desarrollo con Vite, `http://127.0.0.1:5173`; para `npm start`, `http://127.0.0.1:3001`.

`MAIL_DIRECTORY` permite cambiar el buzón local. Los archivos contienen enlaces de acceso y tienen permisos restringidos; `.data/` está excluido del control de versiones. `npm run mail:latest` muestra el último correo de prueba, incluyendo su enlace.

El servicio recibe una interfaz `MagicLinkMailer`; `mail/FileMagicLinkMailer.ts` implementa la entrega local. **Todavía no hay envío SMTP configurado ni implementado.** Para usar correos reales se deben agregar adaptadores para `MagicLinkMailer` y `OfferMailer`, y conectarlos en `bootstrap.ts`. El arranque con `NODE_ENV=production` rechaza el buzón local; con un adaptador real exige HTTPS y activa cookies Secure.

No hay cobros ni datos de pago en esta versión. Las operaciones sobre cupos siguen ejecutándose dentro de una transacción SQLite con una restricción única por partido y persona.

## Lista de espera y ofertas de cupos

En un partido sin cupos libres, una persona identificada puede anotarse en la lista de espera y consultar su posición. El orden se guarda con una secuencia creciente, incluso si dos inscripciones tienen la misma fecha. Repetir la inscripción conserva la posición. Salir y volver a anotarse coloca a la persona al final.

Cuando alguien cancela, el primer jugador en espera recibe una oferta. **El lugar queda reservado y todavía no cuenta como confirmado.** La oferta vence a los treinta minutos o al comienzo del partido, lo que ocurra primero. La persona puede aceptar o rechazar desde el detalle del partido; también puede salir de la espera mientras tiene una oferta. Rechazar, salir o dejar vencer la oferta libera la reserva para el siguiente.

Los cupos confirmados y reservados se muestran por separado. Los jugadores nuevos no pueden tomar un lugar reservado para otra persona. Si se liberan varios cupos, se generan varias ofertas respetando el orden. Al comenzar el partido se cierran las ofertas y la espera.

### Probar el recorrido local

1. Creá un partido con dos cupos y completalos con dos cuentas distintas.
2. Desde una tercera cuenta, abrí el enlace y elegí “Anotarme en lista de espera”.
3. Cancelá la participación de uno de los confirmados.
4. En unos segundos, consultá el aviso con `npm run mail:offers`.
5. Volvé a la cuenta en espera y abrí el partido: tendrá “Aceptar lugar” y la hora de vencimiento. La pantalla se actualiza cada quince segundos; también podés recargarla.
6. Aceptá para confirmar tu lugar, o rechazá para ofrecerlo al siguiente.

`npm run mail:offers` muestra el último aviso de cupo. `npm run mail:latest` sigue mostrando el último correo de cualquier tipo, incluidos los de acceso. Abrir un aviso de cupo no acepta la oferta; es necesario ingresar con el correo destinatario y elegir “Aceptar lugar”. No hay envíos reales a las casillas en esta entrega.

### Vencimiento y reintentos

Al arrancar, el servidor inicia un proceso que revisa la espera y los avisos cada cinco segundos. **Funciona sin pestañas abiertas mientras el servidor esté ejecutándose.** Las fechas de vencimiento y el orden están persistidos; si el servidor se reinicia, retoma el procesamiento pendiente. Si estuvo apagado, las ofertas vencidas se resuelven al volver a arrancar y no se generan ofertas para partidos que ya comenzaron.

La reserva y el registro del aviso se guardan en una misma transacción. El correo se prepara después de confirmar esa transacción. Los fallos se reintentan con una demora creciente de cinco segundos hasta un máximo de cinco minutos. Se descartan avisos pendientes de ofertas que ya no estén disponibles.

El buzón local usa un archivo estable por aviso y una escritura atómica para evitar correos locales duplicados. Un futuro adaptador de envío real deberá considerar que los reintentos después de una caída pueden implicar entrega al menos una vez.

## Persistencia

La base se crea automáticamente en `.data/busco-player.sqlite`, excluida del control de versiones. Puede elegirse otra ruta con `DATABASE_PATH`; `PORT` cambia el puerto de Express (al cambiarlo, también ajustá el proxy de Vite).

El arranque aplica migraciones versionadas y transaccionales en `apps/api/src/database/migrations.ts`. La primera agrega versión de edición e invitados y conserva las bases anteriores. Las pruebas verifican datos, reinicio y rollback de la migración.

SQLite evita requerir un servicio externo en esta primera entrega. PostgreSQL sigue como propuesta para una siguiente etapa: es una migración real de esquema y consultas, no un simple cambio de URL. Node puede mostrar un aviso de que su módulo SQLite es experimental.

Las fechas se almacenan en UTC y se presentan en la zona horaria del partido. Los importes se guardan como enteros en centésimos; un valor ausente significa “a confirmar” y cero significa gratis.

## Verificar

```bash
npm run check
npm test
npm run build
```

Las pruebas de integración utilizan bases aisladas y HTTP real. Cubren consulta pública, sesiones, permisos de cancelación, último cupo concurrente, idempotencia, persistencia entre reinicios, entradas inválidas y cierre al comenzar el partido.

Prueba manual sugerida:

1. Crear un partido con dos cupos y marcar “Yo también juego”.
2. Copiar el enlace y abrirlo en otro navegador o en una ventana privada.
3. Ingresar con otro correo mediante su enlace local y confirmar: el partido debe quedar completo.
4. Abrir una tercera sesión con otro correo e intentar confirmar: no debe superar los dos cupos.
5. Cancelar desde la segunda sesión y confirmar desde la tercera.
6. Reiniciar la API y recargar: los datos deben continuar.

## Integración continua (CI)

El flujo de GitHub Actions está en [`.github/workflows/ci.yml`](.github/workflows/ci.yml). Se ejecuta al abrir o actualizar un pull request dirigido a `main`, al hacer push a `main` y manualmente desde la pestaña **Actions → CI → Run workflow** cuando el archivo ya está en la rama predeterminada.

En un único trabajo llamado **Calidad**, sobre Ubuntu 24.04 y la versión de Node.js de `.nvmrc`, ejecuta estos pasos en orden:

| Paso     | Comando                           | Qué comprueba                                                                                   |
| -------- | --------------------------------- | ----------------------------------------------------------------------------------------------- |
| Instalar | `npm ci`                          | Instala las versiones del lockfile; falla si no coincide con los manifiestos.                   |
| Tipos    | `npm run check`                   | Ejecuta TypeScript en API, web y móvil; los contratos compartidos se comprueban al importarlos. |
| Pruebas  | `npm test`                        | Ejecuta las suites de API, móvil y hooks web, incluidas las regresiones de sesión.              |
| Compilar | `npm run build -w @falta-uno/web` | Genera la compilación de producción de la web.                                                  |

La comprobación de tipos ya se hace en su propio paso, por eso el último paso compila directamente el workspace web. Se comprueba todo el monorepo en cada ejecución, también si el cambio está en los contratos; no hay filtros por carpeta.

La caché conserva las descargas de npm y usa `package-lock.json` para su clave. No sustituye `npm ci` ni conserva `node_modules`. Las acciones oficiales están fijadas a revisiones concretas; al actualizarlas se deben revisar sus cambios y reemplazar los SHA. El flujo tiene permisos de lectura del código y cancela ejecuciones anteriores de la misma rama o PR cuando llega una nueva. Tiene un límite de quince minutos.

Las pruebas usan bases y correos aislados: no requieren `.env`, secretos ni un proveedor de correo. El CI no despliega, envía correos reales ni genera APK/IPA. Tampoco incluye todavía pruebas completas de navegación en navegador ni ejecución en dispositivos móviles.

Los avisos de seguridad que informa `npm ci` quedan visibles en el log de instalación. Este flujo todavía no incorpora una auditoría de dependencias como comprobación independiente.

Para reproducir los controles localmente con la versión de `.nvmrc`:

```bash
npm ci
npm run check
npm test
npm run build -w @falta-uno/web
```

`npm ci` reemplaza las dependencias instaladas, por lo que conviene detener los servidores de desarrollo antes de ejecutarlo en tu checkout. Si cambia una dependencia, actualizá el manifiesto y el lockfile juntos.

Para activar este flujo, subí el archivo y los cambios de código, pruebas y lockfile que valida. Los resultados aparecerán en **Actions** y en los checks del pull request. Un fallo marca el check como fallido; exigir **Calidad** para permitir merges se configura aparte en las reglas de protección de `main`.

Referencia: [guía oficial de CI para Node.js en GitHub Actions](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs).

## API inicial

El GET de sesión incorpora `passwordLoginEnabled` para que cada cliente muestre los métodos disponibles. Los endpoints equivalentes `/api/mobile/session/password/register` y `/api/mobile/session/password/login` devuelven además el token Bearer. Las respuestas web nunca incluyen ese token. Las rutas de contraseña deshabilitadas devuelven 404; credenciales incorrectas, `401 INVALID_CREDENTIALS`; registro de correo existente, `409 EMAIL_IN_USE`; límite de intentos, `429 AUTH_RATE_LIMIT`.

Todas las respuestas son JSON. Los errores tienen `error` y `code`; la validación agrega `fields`.

| Método | Ruta                                       | Uso                                                                                    |
| ------ | ------------------------------------------ | -------------------------------------------------------------------------------------- |
| GET    | `/api/health`                              | Estado del proceso                                                                     |
| GET    | `/api/session`                             | Identidad actual o null                                                                |
| POST   | `/api/session/password/register`           | Registro local con `{name,email,password,returnTo?}`; devuelve la sesión web           |
| POST   | `/api/session/password/login`              | Ingreso local con `{email,password,returnTo?}`; devuelve la sesión web                 |
| POST   | `/api/session/request-link`                | Pedir correo con `{ "name": "Pedro", "email": "pedro@example.test", "returnTo": "/" }` |
| POST   | `/api/session/verify`                      | Consumir `{ "token": "..." }` junto con la cookie temporal                             |
| DELETE | `/api/session`                             | Revocar y cerrar la sesión actual                                                      |
| GET    | `/api/matches`                             | Partidos de la sesión; requiere identidad                                              |
| POST   | `/api/matches`                             | Crear partido; requiere identidad                                                      |
| GET    | `/api/matches/:id`                         | Consultar detalle público                                                              |
| PATCH  | `/api/matches/:id`                         | Editar datos; requiere organizador y `expectedVersion`                                 |
| POST   | `/api/matches/:id/players`                 | Agregar cuenta por correo o invitado; requiere organizador                             |
| DELETE | `/api/matches/:id/players/:personId`       | Quitar confirmado o persona en espera; requiere organizador                            |
| PUT    | `/api/matches/:id/participation`           | Confirmar la participación propia                                                      |
| DELETE | `/api/matches/:id/participation`           | Cancelar la participación propia                                                       |
| PUT    | `/api/matches/:id/waitlist`                | Anotarse en la espera; requiere sesión con correo                                      |
| DELETE | `/api/matches/:id/waitlist`                | Salir de la espera o liberar la oferta propia                                          |
| POST   | `/api/matches/:id/offers/:offerId/accept`  | Aceptar una oferta propia vigente                                                      |
| POST   | `/api/matches/:id/offers/:offerId/decline` | Rechazar una oferta propia                                                             |

El esquema de creación está en `packages/contracts/src/index.ts`. `startsAt` es una fecha ISO con zona u offset; `timeZone` es una zona IANA válida; `price` es un entero en centésimos o null.

La edición recibe todos los campos mutables de creación (sin `organizerPlays`) y `expectedVersion`, tomado de `version` del detalle. Una versión desactualizada devuelve `409 STALE_MATCH`; capacidad insuficiente, `409 CAPACITY_TOO_SMALL`; otra cuenta, `403 FORBIDDEN`. Las tres operaciones de gestión devuelven el detalle actualizado.

Ejemplos de cuerpos para agregar jugadores:

```json
{ "kind": "registered", "email": "jugador@example.test" }
```

```json
{
  "kind": "guest",
  "name": "Lucía",
  "guestId": "b1977083-bb7e-45e7-bb19-38336e3a2cf4"
}
```

El cliente genera y conserva `guestId` (UUID) al reintentar la misma alta. Los invitados no se vinculan automáticamente a una cuenta futura. El detalle incorpora `canCancelParticipation`, `cancellationClosesAt` e `isGuest` en invitados. Los nuevos campos del contrato son opcionales para conservar compatibilidad con clientes anteriores; el servidor siempre aplica los permisos y plazos.

## Estructura

```text
apps/api/src/          Controllers, services, repositories, modelos y reglas
apps/api/tests/        Pruebas de servicios, base de datos e integración
apps/web/src/          React organizado por funcionalidades (ver apps/web/README.md)
apps/mobile/src/       React Native + Expo: rutas, pantallas, funcionalidades y shared
packages/contracts/   Contratos TypeScript y validación compartida
docs/                Plan de producto
```

La estructura del frontend y el recorrido de sus datos están explicados en [apps/web/README.md](apps/web/README.md). La organización en controllers, services y repositories del backend se explica en [apps/api/README.md](apps/api/README.md).

## Próximas entregas

Listado público de próximos partidos; envío real de correo; cancelación del partido; repetición; pagos manuales y recordatorios. La base React Native ya está implementada; siguen la validación en dispositivos, enlaces de acceso que abran directamente la app y notificaciones push.

Plan y decisiones iniciales en [docs/plan-inicial.md](docs/plan-inicial.md).
