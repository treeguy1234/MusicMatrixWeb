# Keycap Embosser

A browser-based tool for creating an embossed STL keycap from an SVG icon or a custom SVG upload.

## Features

- Browse and search available SVG keycap icons
- Upload custom SVG artwork
- Preview artwork on a keycap face
- Configure emboss depth
- Resize artwork from 1.0 to 15.0 mm
- Add 0.0 to 1.5 mm of artwork thickness
- Optionally ignore white artwork backgrounds
- Download a generated STL file

## Use

- Serve the project with any static file server to add custom shortcuts and change the code
- Go to https://treeguy1234.github.io/MusicMatrixWeb/ for a prehosted and simple experience

## Project Files

- `index.html` - page layout
- `style.css` - interface styling
- `main.js` - icon selection and embossing workflow
- `engraveKeycap.standalone.js` - in-browser STL geometry engine (see file for credits)
- `musescore_shortcuts.js` - icon library names and artwork paths
- `Icons/MuseScore/` - SVG icon library
- `Models/Blank Key.stl` - base keycap model
- `Fonts/NotoSerif.ttf` - interface font

## License

This project is under a [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) license.
