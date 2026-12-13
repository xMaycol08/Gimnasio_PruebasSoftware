# Estrategia TDD del front-end (Angular 22 + Vitest)

Cómo se escriben las pruebas unitarias del front en el segundo parcial. Sigue el formato de los laboratorios 3 (Angular + Vitest) y 4 (Playwright) y apunta a **≥ 90 % de cobertura** en statements, branches, functions y lines. Los casos concretos están en [`plan-pruebas-parcial-2.md`](plan-pruebas-parcial-2.md) (los de nivel **UF**) y su ubicación en [`matriz-trazabilidad.md`](matriz-trazabilidad.md).

## 1. Herramientas

| Uso | Herramienta |
|---|---|
| Framework | Angular 22.x (componentes standalone, signals, formularios reactivos) |
| Pruebas unitarias | Vitest con el builder de pruebas de Angular (`ng test`), entorno jsdom |
| Dobles de prueba | `vi.fn`, `vi.spyOn`, `HttpTestingController` (`provideHttpClient()` + `provideHttpClientTesting()`), `provideRouter([])` |
| Cobertura | proveedor v8: `ng test --coverage --watch=false`, umbral 90 % en las cuatro métricas |
| E2E | Playwright en `e2e/` (fuera del alcance de este documento, ver el plan, sección 4) |

## 2. Ciclo Red-Green-Refactor

Cada comportamiento nuevo del front entra por una prueba:

1. **Red**: escribir **una** prueba pequeña que describa el comportamiento esperado (sacado de un caso CP-*). Ejecutar `ng test` y **verla fallar por la razón correcta** (no por un error de compilación o de importación). Si falla por otra cosa, se arregla la prueba antes de seguir.
2. **Green**: escribir el **mínimo** código de producción que la haga pasar. Nada de "ya que estoy": si hace falta otro comportamiento, va en otra vuelta del ciclo.
3. **Refactor**: con todo en verde, mejorar nombres, quitar duplicación y extraer helpers, tanto en el código como en las pruebas. Ejecutar de nuevo: debe seguir todo en verde.

Reglas prácticas:
- Una vuelta del ciclo dura minutos, no horas. Si una prueba exige mucho código, se parte en pruebas más pequeñas.
- `ng test` queda en modo *watch* mientras se trabaja; antes de cada commit se corre `ng test --coverage --watch=false`.
- Se hace commit en verde (por ejemplo al final de cada Refactor). El mensaje puede indicar el caso: `CP-CLI-22: validador de cédula`.
- Para errores del back (400, 401, 404, 409, 422) se escribe primero la prueba de cómo se ve el error en la interfaz y después el manejo.
- La regla de negocio que ya existe en el back (por ejemplo, la cédula ecuatoriana de `src/modules/cliente/cliente.validaciones.js`) se replica en el front **usando los mismos datos de prueba** del back, para que ambos lados acepten y rechacen exactamente lo mismo.

### Ejemplo de una vuelta (CP-CLI-22, validador de cédula)

```ts
// Red: cedula.validator.spec.ts
it('debe marcar error cuando el dígito verificador no coincide', () => {
  // Arrange
  const control = new FormControl('1710034064');

  // Act
  const resultado = cedulaEcuatoriana(control);

  // Assert
  expect(resultado).toEqual({ cedula: 'La cédula no es válida' });
});
```

Falla porque `cedulaEcuatoriana` no existe (Red). Se implementa lo mínimo (Green). Luego se agregan, una por una, las pruebas de longitud, provincia, tercer dígito, prefijo 30 y una cédula válida, y al final se ordena el código (Refactor).

## 3. Patrón Arrange-Act-Assert (AAA)

Toda prueba tiene tres bloques, marcados con comentarios como en el laboratorio 3:

```ts
it('debe mostrar el mensaje del servidor cuando la cédula ya está registrada', () => {
  // Arrange: estado inicial, dobles y datos
  const http = TestBed.inject(HttpTestingController);
  llenarFormulario(html, { cedula: '1710034065', ... });

  // Act: una sola acción del usuario o una sola llamada
  boton(html, 'Guardar').click();
  http.expectOne('/api/clientes').flush(
    { error: 'La cédula ya está registrada' },
    { status: 409, statusText: 'Conflict' }
  );
  fixture.detectChanges();

  // Assert: lo observable (DOM, valor devuelto, navegación, llamada)
  expect(html.querySelector('[role="alert"]')?.textContent).toContain('La cédula ya está registrada');
  expect(component.formulario.value.cedula).toBe('1710034065');
});
```

Reglas:
- **Un solo Act** por prueba. Si hacen falta dos acciones, son dos pruebas o la primera pasa al Arrange.
- El Arrange común (TestBed, fixture, `detectChanges` inicial) va en `beforeEach`, con el comentario `// Arrange común`.
- El Assert revisa **comportamiento observable**: texto en el DOM, estado del formulario, URL de la petición, navegación, valor devuelto. No se revisan métodos privados ni detalles internos.
- Al final de cada prueba con HTTP: `http.verify()` en un `afterEach`, para que ninguna petición quede sin atender.
- Nada de `setTimeout` reales: se usa `vi.useFakeTimers()` cuando haga falta.

## 4. Convención de nombres

| Elemento | Convención | Ejemplo |
|---|---|---|
| Archivo de prueba | junto al código, mismo nombre con `.spec.ts` | `cliente-form.ts` → `cliente-form.spec.ts` |
| `describe` raíz | nombre de la unidad (clase, componente, función) | `describe('ClienteForm', ...)` |
| `describe` anidado | escenario o método | `describe('al guardar', ...)` |
| `it` | en español, `debe <resultado> cuando <condición>` | `it('debe deshabilitar Guardar cuando el correo no es válido')` |
| Caso de prueba | el ID del plan al inicio del `describe` o en un comentario | `// CP-CLI-23` |
| Datos de prueba | constantes en mayúsculas al inicio del archivo o en `testing/datos.ts` | `const CEDULA_VALIDA = '1710034065'` |
| Helpers de prueba | verbo en infinitivo, en `testing/` | `llenarFormulario()`, `boton(html, 'Guardar')` |
| Selectores | primero rol y etiqueta accesible (`role`, `aria-label`, `<label for>`); si no, `data-testid` en kebab-case | `data-testid="tabla-clientes"` |

Usar las mismas etiquetas accesibles en Vitest y en Playwright (`getByLabel('Cédula')`, `getByRole('button', { name: 'Guardar' })`) evita romper las E2E cuando cambia el estilo.

## 5. Estructura de carpetas

```
frontend/
├── angular.json                  ← umbrales de cobertura del builder de pruebas
├── package.json
└── src/
    ├── environments/
    │   └── environment.ts        ← apiUrl: http://localhost:3000/api
    └── app/
        ├── app.config.ts
        ├── app.routes.ts
        ├── core/                 ← singletons de toda la app
        │   ├── auth/
        │   │   ├── auth.service.ts / .spec.ts          (CP-AUTH-12)
        │   │   ├── auth.interceptor.ts / .spec.ts      (CP-AUTH-14, 15)
        │   │   └── auth.guard.ts / .spec.ts            (CP-AUTH-16)
        │   └── http/
        │       └── mensaje-error.ts / .spec.ts         (traduce 400/404/409/422 a texto)
        ├── shared/               ← piezas reutilizables sin estado
        │   ├── validadores/
        │   │   ├── cedula.validator.ts / .spec.ts      (CP-CLI-22)
        │   │   └── fecha.validator.ts / .spec.ts      (fechaValida, rangoFechas)
        │   └── modelos/          ← interfaces Cliente, Membresia, Pago, Acceso
        ├── features/             ← una carpeta por módulo del back
        │   ├── auth/login/login.ts / .html / .spec.ts  (CP-AUTH-11, 13)
        │   ├── clientes/
        │   │   ├── cliente.service.ts / .spec.ts
        │   │   ├── clientes-lista/clientes-lista.ts / .spec.ts
        │   │   └── cliente-form/cliente-form.ts / .spec.ts   (CP-CLI-23)
        │   ├── membresias/  (membresia.service, membresias-lista, membresia-form)
        │   ├── pagos/       (pago.service, estado-pago, pagos-lista, pago-form)        (CP-PAG-15)
        │   ├── accesos/     (acceso.service, control-acceso)                           (CP-ACC-14)
        │   └── reportes/    (reporte.service, reportes, reporte-vencimientos,
        │                     reporte-asistencia)                                       (CP-REP-08)
        └── testing/          ← solo para pruebas (excluida de la cobertura)
            ├── datos.ts      ← CEDULA_VALIDA, MEMBRESIA_MENSUAL, TOKEN_FALSO…
            └── dom.ts        ← boton(), llenarFormulario(), textoDe()

e2e/                          ← Playwright (fuera de frontend/)
├── playwright.config.ts      ← chromium + firefox, webServer back y front
└── tests/
    ├── 01-login.spec.ts
    ├── 02-flujo-completo.spec.ts
    ├── 03-flujo-pagos.spec.ts
    ├── 04-flujo-catalogo.spec.ts
    └── 05-flujo-errores.spec.ts
```

Notas:
- Se excluyen de la cobertura `main.ts`, `environments/`, `testing/` y los archivos de configuración (`app.config.ts`, `app.routes.ts`).
- Cada servicio HTTP se prueba con `HttpTestingController`: método, URL, cuerpo enviado, respuesta correcta y **cada** código de error que el back puede devolver para ese endpoint (inventario, sección 2 del plan).
- Cada componente se prueba renderizado (TestBed + `fixture.nativeElement`), con el servicio reemplazado por un doble (`{ provide: ClienteService, useValue: { listar: vi.fn() } }`).

## 6. Qué se prueba en cada tipo de pieza

| Pieza | Casos mínimos |
|---|---|
| Servicio HTTP | URL y método correctos; mapea la respuesta; propaga el error con el mensaje del back |
| Validador | Valores límite y particiones de equivalencia, con los mismos datos que el back |
| Componente de formulario | Estado inicial; cada error de campo; botón deshabilitado si es inválido; envío correcto; error del servidor visible sin perder los datos |
| Componente de lista | Estado de carga; lista vacía; filas renderizadas; acción de eliminar con confirmación; error del servidor |
| Interceptor | Agrega el Bearer solo hacia la API; 401 cierra sesión y redirige |
| Guard | Sin sesión redirige a `/login`; con sesión deja pasar |

## 7. Comandos

```powershell
cd frontend
ng test                              # modo watch durante el ciclo TDD
ng test --coverage --watch=false     # una corrida con cobertura (falla si baja de 90 %)
ng lint                              # angular-eslint (F4): 0 errores
```

La cobertura queda en `frontend/coverage/` (`lcov.info` para SonarQube e `index.html` para el informe).
