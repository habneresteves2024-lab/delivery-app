# Linux: motion graphics (30 s, 1920x1080, 60 fps)

Vídeo feito em código (Three.js), renderizado quadro a quadro no Chromium e montado com FFmpeg.

## Como refazer o vídeo

Precisa de Node, FFmpeg e Playwright com Chromium.

1. `npm install`
2. Coloque a música em `public/song.mp3` (ela não está no repositório).
3. `bash st.sh 960 4 2.3 9.4 14.4 20.6 28` gera uma prévia desses segundos em `stills.jpg`.
4. `bash final.sh` renderiza tudo e cria `final.mp4`. Ele continua de onde parou: depois de mudar uma cena, apague os quadros dela em `frames/` (número = segundo x 60).

## Onde mexer (`main.js`)

- `caps`: legendas; `status`: comandos no canto; `facts`: dados em volta do kernel; `tags`: nomes das distros.
- `shots`: ordem e início das cenas. `A(n)` e `B(n)` são batidas da música.
- `buildDistros()`: cores e logos. `buildEnd()`: o Tux final.

## Outros arquivos

- `analyze.py`: gera `song.json` a partir da música. Se trocar a música, rode de novo e ajuste `BEAT`, `A` e `B`.
- `logos.py <pasta>`: gera `logos.json` e `tux.json` a partir de `kali.jpg`, `debian.jpg`, `arch.jpg`, `fedora.jpg` e `tux.jpg`.
- `font.py`: gera `anton.json` a partir de `anton.ttf`.

## Licenças

- `src.json` contém arquivos do kernel Linux 6.8, sob GPL-2.0.
- Anton e JetBrains Mono: SIL Open Font License (arquivos `LICENSE-*`).
- Logos e nomes são marcas dos respectivos projetos. Tux: Larry Ewing.
