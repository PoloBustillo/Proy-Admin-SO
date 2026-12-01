#!/bin/bash
# Recorre /home/*/codigos.
# Si el fuente es nuevo, lo compila, escribe nombre.res.log y avisa por correo local.

timeout_sec=8
shopt -s nullglob

for home in /home/*; do
  [ -d "$home" ] || continue
  user=$(basename "$home")
  id "$user" >/dev/null 2>&1 || continue
  dir="$home/codigos"
  [ -d "$dir" ] || continue

  for src in "$dir"/*.c "$dir"/*.cpp "$dir"/*.py "$dir"/*.java; do
    [ -f "$src" ] || continue
    log="$src.res.log"
    if [ -f "$log" ] && [ ! "$src" -nt "$log" ]; then
      continue
    fi

    name=$(basename "$src")
    tmp=$(mktemp -d)
    cp "$src" "$tmp/$name"
    out="$tmp/salida.txt"
    : >"$out"
    code=0
    ran=0

    case "$name" in
      *.c)
        if timeout "$timeout_sec" cc -o "$tmp/program" "$tmp/$name" >"$out" 2>&1; then
          ran=1
        else
          code=$?
        fi
        ;;
      *.cpp)
        if timeout "$timeout_sec" c++ -o "$tmp/program" "$tmp/$name" >"$out" 2>&1; then
          ran=1
        else
          code=$?
        fi
        ;;
      *.py)
        timeout "$timeout_sec" python3 "$tmp/$name" >"$out" 2>&1
        code=$?
        ;;
      *.java)
        class="${name%.java}"
        if timeout "$timeout_sec" javac -encoding UTF-8 -d "$tmp" "$tmp/$name" >"$out" 2>&1; then
          ran=1
        else
          code=$?
        fi
        ;;
    esac

    if [ "$ran" = 1 ]; then
      if [[ "$name" == *.java ]]; then
        timeout "$timeout_sec" java -cp "$tmp" "$class" >>"$out" 2>&1
      else
        timeout "$timeout_sec" "$tmp/program" >>"$out" 2>&1
      fi
      code=$?
    fi

    {
      echo "archivo: $name"
      echo "codigo de salida: $code"
      echo
      cat "$out"
    } >"$log"
    chown "$user:$user" "$log"
    rm -rf "$tmp"

    echo "El resultado de $name está en codigos/$name.res.log" \
      | mail -s "Codigos listos: $name" "$user" || true
  done
done
