CREATE TABLE `contenido_inicio` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `clave` VARCHAR(40) NOT NULL,
    `nombre` VARCHAR(100) NOT NULL,
    `etiqueta` VARCHAR(120) NOT NULL DEFAULT '',
    `titulo` VARCHAR(240) NOT NULL DEFAULT '',
    `subtitulo` VARCHAR(240) NOT NULL DEFAULT '',
    `texto` TEXT NOT NULL,
    `imagen` VARCHAR(500) NOT NULL DEFAULT '',
    `alt` VARCHAR(255) NOT NULL DEFAULT '',
    `orden` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `contenido_inicio_clave_key`(`clave`),
    INDEX `contenido_inicio_orden_idx`(`orden`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;