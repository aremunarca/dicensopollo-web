UPDATE `contenido_inicio`
SET `subtitulo` = REPLACE(
    REPLACE(
        REPLACE(
            REPLACE(`subtitulo`, 'El MÁS RICO', 'MÁS RICO'),
            'El MÁS SABROSO', 'MÁS SABROSO'
        ),
        'El Más Rico', 'Más Rico'
    ),
    'El Más Sabroso', 'Más Sabroso'
)
WHERE `clave` = 'hero'
  AND (`subtitulo` LIKE '%El MÁS RICO%' OR `subtitulo` LIKE '%El MÁS SABROSO%'
    OR `subtitulo` LIKE '%El Más Rico%' OR `subtitulo` LIKE '%El Más Sabroso%');