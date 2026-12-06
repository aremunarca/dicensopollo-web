UPDATE `contenido_inicio`
SET
    `etiqueta` = REPLACE(REPLACE(`etiqueta`, 'DI CENSO', 'DICENSO'), 'Di Censo', 'Dicenso'),
    `titulo` = REPLACE(REPLACE(`titulo`, 'DI CENSO', 'DICENSO'), 'Di Censo', 'Dicenso'),
    `subtitulo` = REPLACE(REPLACE(`subtitulo`, 'DI CENSO', 'DICENSO'), 'Di Censo', 'Dicenso'),
    `texto` = REPLACE(REPLACE(`texto`, 'DI CENSO', 'DICENSO'), 'Di Censo', 'Dicenso'),
    `alt` = REPLACE(REPLACE(`alt`, 'DI CENSO', 'DICENSO'), 'Di Censo', 'Dicenso')
WHERE `etiqueta` LIKE '%DI CENSO%' OR `etiqueta` LIKE '%Di Censo%'
   OR `titulo` LIKE '%DI CENSO%' OR `titulo` LIKE '%Di Censo%'
   OR `subtitulo` LIKE '%DI CENSO%' OR `subtitulo` LIKE '%Di Censo%'
   OR `texto` LIKE '%DI CENSO%' OR `texto` LIKE '%Di Censo%'
   OR `alt` LIKE '%DI CENSO%' OR `alt` LIKE '%Di Censo%';

UPDATE `productos`
SET
    `nombre` = REPLACE(REPLACE(`nombre`, 'DI CENSO', 'DICENSO'), 'Di Censo', 'Dicenso'),
    `descripcion` = REPLACE(REPLACE(`descripcion`, 'DI CENSO', 'DICENSO'), 'Di Censo', 'Dicenso')
WHERE `nombre` LIKE '%DI CENSO%' OR `nombre` LIKE '%Di Censo%'
   OR `descripcion` LIKE '%DI CENSO%' OR `descripcion` LIKE '%Di Censo%';

UPDATE `contenido_inicio`
SET `imagen` = '/marca/logo-dicenso.webp'
WHERE `clave` = 'marca' AND `imagen` = '/marca/logo.webp';