# Hostiq Solutions · Entornos

La única versión completa es `main`. Antes de trabajar, actualiza desde `origin/main`. La rama `portada-publica` contiene solo la página temporal y sus recursos.

Hostiq genera una web estática a partir de `_src/`. Para los tres entornos del Mac hacen falta Python 3 y un checkout del repositorio. Staging también usa Git.

| Entorno | Dirección | Cómo arrancar y qué sirve |
| --- | --- | --- |
| Local | http://127.0.0.1:8480 | `python3 _src/serve.py local` sirve el HTML ya generado en el checkout. |
| Desarrollo | http://127.0.0.1:8580 | `python3 _src/serve.py dev` recompila con el generador del sitio al pedir una página HTML. Edita `_src/` y recarga el navegador. Los HTML se generan en ese checkout. |
| Staging | http://127.0.0.1:8680 | `python3 _src/serve.py staging --ref main` compila el commit indicado en un directorio temporal. También acepta un hash. Sin `--ref`, usa `HEAD`. Reinicia el servidor para ensayar otro commit. |
| Producción | https://hostiqsolutions.com | GitHub Pages publica la raíz de la rama `portada-publica` de `angelgc95/hostiqsolutions-web`. |

Los tres servidores se escuchan solo en `127.0.0.1` y se detienen con Ctrl+C. Usa un checkout separado si quieres que local y desarrollo sirvan versiones distintas. Staging siempre parte de los archivos de un commit y se elimina al detener el servidor. Los enlaces de contacto conservan el destino real. Puedes probar la navegación y el contenido del mensaje de contacto sin enviarlo.

Comprueba la compilación con `python3 _src/build.py --check`. Solo con autorización de Angel para lanzar la web, cambiar la fuente de GitHub Pages a la raíz de `main`.
