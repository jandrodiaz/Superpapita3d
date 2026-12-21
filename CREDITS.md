# Créditos de modelos 3D externos

Modelos usados en la cinemática de introducción (`public/super-papita-mansion-4-piso7.html`,
escenas del avión y del crucero). Ambos son CC0 1.0 (dominio público): se pueden usar,
modificar y redistribuir sin atribución obligatoria. Se documentan aquí por transparencia.

## Avión — `public/models/airplane.glb`

- **Modelo:** «Cartoon Passenger Airplane»
- **Autor / fuente:** Mint (generado con Mint Modeler), biblioteca de modelos gratuitos de Mint
- **Página del modelo:** https://mint.gg/free-3d-models/cartoon-passenger-airplane
- **Licencia:** CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)
- **Modificaciones:** se eliminaron los mapas de normales y metallic-roughness y la textura
  de color se redujo de 2048×2048 a 512×512 para aligerar la descarga
  (de 1.525.260 a ~686 KB). La geometría no se ha modificado.

## Crucero — `public/models/cruise-ship.glb`

- **Modelo:** «Ship Ocean Liner» del *Watercraft Kit*
- **Autor / fuente:** Kenney (kenney.nl)
- **Página del pack:** https://kenney.nl/assets/watercraft-kit
- **Licencia:** CC0 1.0 Universal (https://creativecommons.org/publicdomain/zero/1.0/)
- **Modificaciones:** la textura compartida del pack (`Textures/colormap.png`) se incrustó
  dentro del archivo `.glb` para que sea un único archivo autocontenido (~232 KB).
  La geometría no se ha modificado.

## Librería de carga

- **GLTFLoader** de Three.js r128 (misma versión que el motor del juego),
  cargado desde CDN: https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js
  (licencia MIT, proyecto Three.js).
