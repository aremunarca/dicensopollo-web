UPDATE `contenido_inicio`
SET `subtitulo` = REPLACE(
    REPLACE(
        REPLACE(
            REPLACE(`subtitulo`, 'EL MÁS RICO', 'MÁS RICO'),
            'El más rico', 'Más rico'
        ),
        'EL MÁS SABROSO', 'MÁS SABROSO'
    ),
    'El más sabroso', 'Más sabroso'
)
WHERE `clave` = 'hero'
  AND (`subtitulo` LIKE '%EL MÁS RICO%' OR `subtitulo` LIKE '%El más rico%'
    OR `subtitulo` LIKE '%EL MÁS SABROSO%' OR `subtitulo` LIKE '%El más sabroso%');