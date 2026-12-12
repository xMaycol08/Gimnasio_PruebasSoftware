-- Migración 002 (parcial 2): usuario administrador para el login con JWT.
-- Solo guarda el hash bcrypt de la contraseña, nunca el texto plano.
-- El administrador se crea con `npm run seed:admin` (scripts/seed-admin.js), que lee
-- ADMIN_EMAIL y ADMIN_PASSWORD del entorno. Docker la carga sola al crear el volumen.

CREATE TABLE IF NOT EXISTS usuario (
    id_usuario    SERIAL PRIMARY KEY,
    email         VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    rol           VARCHAR(20)  NOT NULL DEFAULT 'admin' CHECK (rol IN ('admin'))
);

-- Reversión: DROP TABLE IF EXISTS usuario;
