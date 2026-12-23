# Árbol de Navidad en caracteres

Un árbol de Navidad en 3D dibujado con caracteres de texto (`0 1 # $ % & * + = @`), que crece, se adorna y gira bajo la nieve. Hecho con HTML, CSS y JavaScript, sin dependencias ni paso de compilación.

Es una adaptación a la web de [itsdragonfruitmc/Christmas-tree](https://github.com/itsdragonfruitmc/Christmas-tree), escrito originalmente en Python con Tkinter y numpy. Respecto al original, esta versión rellena las superficies sin huecos, añade sombreado con luz, da volumen a la estrella y separa las ramas del suelo.

## Qué se ve

1. Un disco de nieve se extiende desde el centro.
2. El árbol crece de abajo arriba, con cinco pisos de ramas.
3. Una guirnalda roja sube en espiral.
4. Aparecen la estrella y las bolas de colores.
5. Seis regalos se rellenan uno tras otro, con sus cintas y lazos.
6. Se descuelgan de las ramas los muñecos: un duende, un capibara y cuatro gatitos.
7. Aparece el saludo «Feliz Navidad» sobre la estrella.
8. La escena sigue girando mientras nieva.

## Controles

| Acción             | Cómo                                        |
| ------------------ | ------------------------------------------- |
| Girar el árbol     | Arrastrar con ratón o dedo, o teclas `←` `→` |
| Pausar o reanudar  | Tecla `Espacio`                             |
| Repetir el montaje | Tecla `R`                                   |

## Verlo en local

Los módulos de JavaScript no cargan desde `file://`, así que hace falta un servidor estático cualquiera:

```powershell
py -m http.server 5173
```

Luego abre <http://localhost:5173/>.

## Publicarlo en GitHub Pages

1. Sube el repositorio a GitHub.
2. En **Settings → Pages**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
3. En un par de minutos estará en `https://<usuario>.github.io/<repositorio>/`.

Todas las rutas son relativas, así que funciona tal cual en una subcarpeta.

## Estructura

```
├── index.html
├── assets
│   ├── css
│   │   └── styles.css            Escenario y saludo
│   ├── img
│   │   ├── apple-touch-icon.png  Icono para pantalla de inicio
│   │   └── favicon-32.png        Icono de la pestaña
│   └── js
│       ├── main.js               Arranque, bucle, controles y encaje en pantalla
│       ├── config.js             Medidas, colores, regalos y cámara
│       ├── scene
│       │   ├── build-scene.js    Crea todos los puntos de la escena
│       │   ├── shapes.js         Silueta del árbol, esfera, caja y estrella
│       │   ├── point-cloud.js    Almacén compacto de puntos
│       │   ├── ornaments/        Muñecos colgantes (duende, capibara, gatitos)
│       │   ├── snow.js           Puntitos y copos que caen
│       │   └── sparkles.js       Destellos ocasionales
│       ├── render
│       │   ├── cell-grid.js      Proyección 3D y reparto en celdas
│       │   ├── glyphs.js         Caracteres de 5 x 7 píxeles
│       │   ├── webgl-renderer.js Dibujo con la tarjeta gráfica
│       │   └── canvas-renderer.js Respaldo con lienzo 2D
│       └── utils
│           └── random.js         Azar con semilla
├── .nojekyll
└── README.md
```

## Cómo funciona

- **Nube de puntos.** La escena son unos 80 000 puntos 3D, cada uno con su color, el instante en que aparece y hacia dónde mira su superficie. Se generan una sola vez con semilla fija, así que siempre sale el mismo árbol.
- **Sin huecos.** Los puntos de cada superficie se reparten de forma uniforme (en espiral sobre el árbol, el suelo y las bolas, y en rejilla sobre los regalos) en vez de al azar, para que no queden celdas vacías por las que se vea el fondo.
- **Luz.** Una luz fija, arriba a la izquierda, aclara las superficies que la miran y oscurece las demás; como la escena gira, las caras de los regalos y el árbol cambian de tono.
- **Cámara.** En cada fotograma los puntos se giran alrededor del eje vertical, se inclinan un poco y se proyectan en perspectiva.
- **Celdas.** La pantalla es una rejilla de celdas de 5 × 7 píxeles virtuales. En cada celda gana el punto más cercano a la cámara, y lo lejano se oscurece.
- **Caracteres.** Cada celda se pinta con un carácter a pleno color sobre un fondo más oscuro del mismo color. Lo hace un sombreador WebGL, por lo que se ve nítido a cualquier resolución; si el equipo no tiene WebGL 2 se usa un lienzo 2D.
- **Adaptación a la pantalla.** El lado corto de la ventana equivale siempre a 805 píxeles virtuales, de modo que el árbol ocupa lo mismo en un móvil, una tableta o un monitor ancho. El lado largo solo añade más cielo con nieve.
- **Nieve.** Puntitos menudos y unos pocos copos grandes de seis brazos, semitransparentes y lentos.
- **Destellos.** De vez en cuando una bola, la estrella o una cinta lanza un brillo en forma de cruz que dura un instante.
- **Giro manual.** Al arrastrar, el frente del árbol sigue al dedo; al soltar conserva el impulso y vuelve poco a poco a su giro normal.
- **Accesibilidad.** Con «reducir movimiento» activado, la escena empieza ya montada y gira más despacio.

## Personalizar

Casi todo se ajusta en [`assets/js/config.js`](assets/js/config.js): tamaño y pisos del árbol, colores de las bolas, posición y color de cada regalo, cantidad de nieve y velocidad de giro.

Para revisar un instante concreto, añade `?t=segundos` a la dirección (por ejemplo `?t=4.5`): la escena queda congelada en ese momento.
