-- Migración 001: restricciones de integridad recomendadas (corrección del parcial 1).
-- NO APLICADA. Refuerza en la base de datos las reglas que hoy solo valida la aplicación, para que
-- se cumplan aunque haya dos peticiones simultáneas o alguien escriba directo en la base.
--
-- Antes de aplicarla, ejecutar las consultas de diagnóstico: cada una debe devolver 0 filas.
-- Si alguna devuelve filas, hay que limpiar esos datos primero o la migración fallará.
--
--   -- Cédulas o teléfonos con caracteres que no son dígitos
--   SELECT id_cliente, cedula, telefono FROM cliente
--    WHERE cedula !~ '^[0-9]{10}$' OR (telefono IS NOT NULL AND telefono !~ '^[0-9]{7,15}$');
--   -- Correos repetidos con distinta capitalización
--   SELECT LOWER(email), COUNT(*) FROM cliente GROUP BY LOWER(email) HAVING COUNT(*) > 1;
--   -- Nombres de membresía repetidos con distinta capitalización
--   SELECT LOWER(nombre), COUNT(*) FROM membresia GROUP BY LOWER(nombre) HAVING COUNT(*) > 1;
--   -- Clientes con más de una entrada abierta
--   SELECT id_cliente, COUNT(*) FROM acceso WHERE fecha_hora_salida IS NULL
--    GROUP BY id_cliente HAVING COUNT(*) > 1;
--
-- Las violaciones de CHECK (23514) y de longitud (22001) ya se traducen a HTTP 400 en
-- src/shared/manejadorErrores.js; las de UNIQUE (23505) se traducen a 409 en cada servicio.

BEGIN;

-- cliente ---------------------------------------------------------------------------------------
-- Cédula: exactamente 10 dígitos (hoy solo se controla la longitud, no que sean dígitos).
ALTER TABLE cliente
    ADD CONSTRAINT ck_cliente_cedula_digitos CHECK (cedula ~ '^[0-9]{10}$');

-- Teléfono opcional: si viene, solo dígitos, de 7 a 15.
ALTER TABLE cliente
    ADD CONSTRAINT ck_cliente_telefono_digitos CHECK (telefono IS NULL OR telefono ~ '^[0-9]{7,15}$');

-- Nombre no vacío.
ALTER TABLE cliente
    ADD CONSTRAINT ck_cliente_nombre_no_vacio CHECK (char_length(btrim(nombre)) >= 1);

-- Email único sin distinguir mayúsculas (complementa la corrección de buscarPorEmail).
CREATE UNIQUE INDEX ux_cliente_email_minusculas ON cliente (LOWER(email));

-- membresia -------------------------------------------------------------------------------------
-- Nombre no vacío y único sin distinguir mayúsculas (complementa la normalización a minúsculas).
ALTER TABLE membresia
    ADD CONSTRAINT ck_membresia_nombre_no_vacio CHECK (char_length(btrim(nombre)) >= 1);
CREATE UNIQUE INDEX ux_membresia_nombre_minusculas ON membresia (LOWER(nombre));

-- acceso ----------------------------------------------------------------------------------------
-- Una sola entrada abierta por cliente: cierra la carrera entre dos POST /entrada simultáneos
-- que la verificación de acceso.servicio.js (buscarAbiertoPorCliente) no puede evitar sola.
CREATE UNIQUE INDEX ux_acceso_un_abierto_por_cliente
    ON acceso (id_cliente)
    WHERE fecha_hora_salida IS NULL;

COMMIT;

-- Reversión (si hiciera falta):
-- BEGIN;
-- DROP INDEX IF EXISTS ux_acceso_un_abierto_por_cliente;
-- DROP INDEX IF EXISTS ux_membresia_nombre_minusculas;
-- ALTER TABLE membresia DROP CONSTRAINT IF EXISTS ck_membresia_nombre_no_vacio;
-- DROP INDEX IF EXISTS ux_cliente_email_minusculas;
-- ALTER TABLE cliente DROP CONSTRAINT IF EXISTS ck_cliente_nombre_no_vacio;
-- ALTER TABLE cliente DROP CONSTRAINT IF EXISTS ck_cliente_telefono_digitos;
-- ALTER TABLE cliente DROP CONSTRAINT IF EXISTS ck_cliente_cedula_digitos;
-- COMMIT;
