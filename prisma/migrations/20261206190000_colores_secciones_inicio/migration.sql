ALTER TABLE `contenido_inicio`
    ADD COLUMN `color_fondo` CHAR(7) NOT NULL DEFAULT '#f2dfc5';

UPDATE `contenido_inicio`
SET `color_fondo` = CASE `clave`
    WHEN 'hero' THEN '#51241e'
    WHEN 'ticker' THEN '#b92e20'
    WHEN 'favoritos' THEN '#f2dfc5'
    WHEN 'carta' THEN '#eaf0eb'
    WHEN 'pasos' THEN '#285849'
    WHEN 'paso-1' THEN '#f0dfc7'
    WHEN 'paso-2' THEN '#e3eee8'
    WHEN 'paso-3' THEN '#f5e9d1'
    WHEN 'local' THEN '#e1ece6'
    WHEN 'marca' THEN '#f2dfc5'
    WHEN 'pie' THEN '#5c3229'
    ELSE `color_fondo`
END;