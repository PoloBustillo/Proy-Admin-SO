# Núcleo

Ejecuta Python, Java, C y C++ desde la página. No revisa el código. Si el compilador o el programa fallan, esa salida se muestra tal cual.

El comando corre en el mismo servidor que la web. PostgreSQL, en `127.0.0.1`, guarda cada ejecución y su resultado.

El recorrido está en [docs/flujo.md](docs/flujo.md).

## Arranque

PostgreSQL tiene que estar instalado y escuchando solo en localhost.

```bash
npm install
node scripts/init-db.js
npm run dev
```

`node scripts/init-db.js` crea la base `nucleo` si no existe y las tablas `users` y `submissions`. Se puede volver a correr sin borrar datos. También sirve `npm run db:init`.

Abre http://localhost:3000. Se puede entrar con Google o con un usuario de Linux de esta máquina.

## Google

Cliente OAuth de tipo aplicación web. Redirect autorizado:

```text
http://localhost:3000/api/auth/google/callback
```

En la VPS, cambia el host por el nombre con el que se abre la app. La base no usa esa URL.

## Usuario del servidor

La otra entrada compara el formulario con una cuenta de Linux, no con una clave guardada en PostgreSQL. La cuenta se crea en la VPS:

```bash
sudo adduser ana
sudo apt install -y python3-pam
sudo tee /etc/sudoers.d/nucleo <<'EOF'
polo ALL=(root) NOPASSWD: /usr/bin/python3 /opt/proyectoSO/Proy-Admin-SO/scripts/check-login.py *
EOF
sudo chmod 440 /etc/sudoers.d/nucleo
```

La página corre como `polo`. Solo root puede revisar la clave de otra cuenta, así que sudo permite únicamente ese script. Al entrar, Núcleo ejecuta `sudo -n /usr/bin/python3 scripts/check-login.py`. Si la clave no coincide, no entra. En la Mac se usa la cuenta local del equipo.

## VPS

La app y PostgreSQL corren en la misma máquina. El servicio `nucleo` es el que lanza `python3`, `cc`, `c++` y `java`.

```text
DATABASE_URL=postgres://nucleo:clave@127.0.0.1:5432/nucleo
```

No abras el puerto 5432 al exterior. Postgres solo debe aceptar conexiones locales.

Hacen falta los compiladores en ese servidor:

```bash
sudo apt install -y python3 build-essential g++ default-jdk-headless
```

## Conexión remota

Esto no pasa por la página. La persona entra por SSH y deja los fuentes en `codigos`.

Una sola vez, para que cada usuario nuevo nazca con esa carpeta:

```bash
sudo mkdir -p /etc/skel/codigos
```

Después, `sudo adduser ana` crea `/home/ana/codigos`. Si la cuenta ya existía:

```bash
sudo mkdir -p /home/ana/codigos
sudo chown ana:ana /home/ana/codigos
```

`vsftpd` ya está en la VPS y escucha solo en `127.0.0.1:21`. Usa los mismos usuarios de Linux. Desde fuera, el puerto 21 no está abierto. Se puede subir el archivo por SSH:

```bash
scp holamundo.c ana@servidor:codigos/
```

El cron de root, cada minuto, corre [servidor/compilar-codigos.sh](servidor/compilar-codigos.sh). Si `holamundo.c` es más nuevo que su log, escribe `holamundo.c.res.log` al lado y manda un correo al buzón local de ese usuario. Si el archivo no cambió, no vuelve a compilar ni a escribir.

```bash
sudo apt install -y mailutils
sudo tee /etc/cron.d/codigos <<'EOF'
* * * * * root /opt/proyectoSO/Proy-Admin-SO/servidor/compilar-codigos.sh
EOF
sudo chmod 644 /etc/cron.d/codigos
sudo chmod +x /opt/proyectoSO/Proy-Admin-SO/servidor/compilar-codigos.sh
```

La persona lee el aviso por SSH con `mail`. El mensaje queda en `/var/mail/ana`.

## Límites

- 200 KB de código.
- 8 segundos por compilación o ejecución, salvo `RUN_TIMEOUT_SEC` (máximo 120).
