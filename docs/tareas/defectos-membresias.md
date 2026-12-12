# Registro de Defectos Intencionales - Módulo Membresías

**Responsable:** Andres  
**Módulo:** `src/modules/membresia/`  
**Rama:** `feature/membresias`

Este documento registra los dos defectos intencionales introducidos en el módulo de Membresías siguiendo el ciclo:
1. Documentación del defecto y comportamiento incorrecto.
2. Escritura de la prueba automatizada que lo detecta (falla con el defecto).
3. Corrección del defecto y verificación de que la prueba pasa.

---

## Defecto 1: Aceptar precio igual a cero (0)

### 1. Descripción y causa
- **Ubicación:** `src/modules/membresia/membresia.validaciones.js`, en la función pura `validarMembresia(datos)`.
- **Causa:** En la condición de validación del precio, se utilizó el operador menor que (`< 0`) en lugar de menor o igual que (`<= 0`).
- **Comportamiento incorrecto:** El sistema permite registrar membresías gratuitas (precio `0`), lo cual viola la regla de negocio: *"El precio debe ser un número mayor que 0"*.

### 2. Prueba que lo detecta
- **Archivo:** `tests/membresia/membresia.validaciones.test.js`
- **Nombre de la prueba:** `rechaza precio igual a 0 lanzando ErrorValidacion`

---

## Defecto 2: No normalizar el nombre (permite duplicados por capitalización)

### 1. Descripción y causa
- **Ubicación:** `src/modules/membresia/membresia.validaciones.js`, en la función pura `validarMembresia(datos)`.
- **Causa:** La validación recorta los espacios (`trim`) pero no convierte el texto a minúsculas o mayúsculas. 
- **Comportamiento incorrecto:** Al dejar el texto con su capitalización original, la base de datos (que es sensible a mayúsculas) permite guardar "Anual" y "anual" como si fueran dos membresías distintas, violando la regla de negocio: *"nombre único (sin distinguir mayúsculas) → 409 si se repite"*.

### 2. Prueba que lo detecta
- **Archivo:** `tests/membresia/membresia.validaciones.test.js`
- **Nombre de la prueba:** `normaliza el nombre a minúsculas para evitar duplicados por capitalización`
## Corrección (parcial 1)

| Defecto | Antes | Ahora |
|---|---|---|
| 1. Precio 0 | `precio < 0` | `precio <= 0` |
| 2. Nombre sin normalizar | `nombre.trim()` | `nombre.trim().toLowerCase()` |

- Pruebas que ahora pasan: `rechaza precio igual a 0 lanzando ErrorValidacion` y `normaliza el nombre a minúsculas para evitar duplicados por capitalización`.
- **Excepción a la regla de no editar pruebas:** `acepta datos correctos y recorta espacios del nombre` esperaba `'Mensual'`, es decir, el comportamiento defectuoso, y contradecía la prueba del defecto 2. Se cambió solo esa aserción a `'mensual'`, con aprobación del equipo.
- Se recuperaron las 10 pruebas del commit `355d0b4` (revertido en el PR #15) como archivos nuevos: `tests/membresia/membresia.servicio.recuperados.test.js` (7) y `tests/membresia/membresia.router.recuperados.test.js` (3).
- Por el mismo motivo, en `docs/postman/membresias.postman_collection.json` la aserción de «1. Crear Semanal» pasó de `'Semanal'` a `'semanal'` (aprobado).
- Pendiente recomendado: `database/migraciones/001-integridad.sql` agrega un índice único sobre `LOWER(nombre)`.
