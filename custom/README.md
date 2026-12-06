# Custom files

PrivateBin never ships files into this directory except this one, so files you
put here survive updates. Each file is optional and gets used if it exists:

| File                   | Replaces                                          |
|------------------------|---------------------------------------------------|
| `logo.svg`, `logo.png` | logo in the top bar (SVG is used if both exist)   |
| `favicon.svg`          | favicon (replaces all default favicons)           |
| `favicon.ico`          | favicon (replaces all default favicons)           |
| `favicon-32x32.png`    | favicon (replaces all default favicons)           |
| `apple-touch-icon.png` | home screen icon and preview image, 180×180 px    |
| `custom.css`           | nothing, loaded after the stylesheets of the template |

Other file names are ignored. See the section "Custom logo, icons and styles"
in doc/Installation.md for details.
