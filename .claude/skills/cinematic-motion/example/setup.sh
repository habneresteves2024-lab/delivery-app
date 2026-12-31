#!/bin/sh
set -e
mkdir -p public
cp node_modules/@fontsource/abril-fatface/files/abril-fatface-latin-400-normal.woff2 public/abril.woff2
cp node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2 public/mono.woff2
python3 audio.py
