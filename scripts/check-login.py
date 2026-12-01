#!/usr/bin/env python3
"""Pregunta a PAM si este usuario de Linux y esta contraseña coinciden.

La contraseña llega por la entrada estándar, no por la línea de comandos.
En Debian hace falta: sudo apt install python3-pam
"""

import sys


def main():
    if len(sys.argv) != 2:
        return 1
    username = sys.argv[1]
    password = sys.stdin.read()
    if password.endswith("\n"):
        password = password[:-1]
    try:
        import pam
    except ImportError:
        sys.stderr.write("falta python3-pam\n")
        return 2
    ok = pam.pam().authenticate(username, password)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
