#!/bin/bash
# Cada minuto el cron corre este archivo.
# Entra a /home/cada-usuario/codigos.
# Si hay un programa nuevo, lo corre y deja al lado un .res.log.
# Después le manda un correo a ese usuario.

for home in /home/*; do
  usuario=$(basename "$home")
  carpeta="$home/codigos"

  # Las cuentas de verdad tienen carpeta codigos. El resto se salta.
  if [ ! -d "$carpeta" ]; then
    continue
  fi

  for archivo in "$carpeta"/*.c "$carpeta"/*.cpp "$carpeta"/*.py "$carpeta"/*.java; do
    # Si no hay archivos de ese tipo, el nombre queda literal y no existe.
    if [ ! -f "$archivo" ]; then
      continue
    fi

    nombre=$(basename "$archivo")
    log="$archivo.res.log"

    # Si el log ya existe y el programa no cambió, no se vuelve a correr.
    if [ -f "$log" ] && [ ! "$archivo" -nt "$log" ]; then
      continue
    fi

    # Se copia a una carpeta temporal para no dejar el binario en codigos.
    tmp=$(mktemp -d)
    cp "$archivo" "$tmp/$nombre"
    salida="$tmp/salida.txt"

    if [[ "$nombre" == *.c ]]; then
      timeout 8 cc -o "$tmp/program" "$tmp/$nombre" >"$salida" 2>&1
      if [ $? -eq 0 ]; then
        timeout 8 "$tmp/program" >>"$salida" 2>&1
      fi
    elif [[ "$nombre" == *.cpp ]]; then
      timeout 8 c++ -o "$tmp/program" "$tmp/$nombre" >"$salida" 2>&1
      if [ $? -eq 0 ]; then
        timeout 8 "$tmp/program" >>"$salida" 2>&1
      fi
    elif [[ "$nombre" == *.py ]]; then
      timeout 8 python3 "$tmp/$nombre" >"$salida" 2>&1
    else
      clase="${nombre%.java}"
      timeout 8 javac -encoding UTF-8 -d "$tmp" "$tmp/$nombre" >"$salida" 2>&1
      if [ $? -eq 0 ]; then
        timeout 8 java -cp "$tmp" "$clase" >>"$salida" 2>&1
      fi
    fi
    codigo=$?

    echo "archivo: $nombre" >"$log"
    echo "codigo de salida: $codigo" >>"$log"
    echo >>"$log"
    cat "$salida" >>"$log"
    chown "$usuario:$usuario" "$log"
    rm -rf "$tmp"

    echo "El resultado de $nombre está en codigos/$nombre.res.log" \
      | mail -s "Codigos listos: $nombre" "$usuario"
  done
done
