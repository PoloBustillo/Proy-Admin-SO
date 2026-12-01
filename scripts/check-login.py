#!/usr/bin/env python3
"""Pregunta al sistema si este usuario y esta contraseña coinciden.

En Debian el paquete python3-pam se importa como PAM, con mayúscula.
La contraseña llega por la entrada estándar, no por la línea de comandos.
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
        import PAM
    except ImportError:
        sys.stderr.write("falta python3-pam\n")
        return 2

    def converse(auth, questions, data):
        answers = []
        for _question, kind in questions:
            if kind == PAM.PAM_PROMPT_ECHO_OFF or kind == PAM.PAM_PROMPT_ECHO_ON:
                answers.append((password, 0))
            else:
                answers.append(("", 0))
        return answers

    auth = PAM.pam()
    auth.start("login")
    auth.set_item(PAM.PAM_USER, username)
    auth.set_item(PAM.PAM_CONV, converse)
    try:
        auth.authenticate()
        auth.acct_mgmt()
    except PAM.error:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
