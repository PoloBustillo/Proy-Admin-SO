import { spawn } from "node:child_process";
import path from "node:path";

export type LinuxLogin = "ok" | "denied" | "unavailable";

const USERNAME = /^[a-z_][a-z0-9_-]{0,31}$/i;

/** Corre scripts/check-login.py en esta máquina. No guarda la contraseña. */
export function checkLinuxUser(username: string, password: string): Promise<LinuxLogin> {
  if (!USERNAME.test(username) || !password) return Promise.resolve("denied");

  const script = path.join(process.cwd(), "scripts", "check-login.py");
  return new Promise((resolve) => {
    const child = spawn("/usr/bin/python3", [script, username], {
      stdio: ["pipe", "pipe", "pipe"],
      env: {
        PATH: "/usr/bin:/bin",
        HOME: process.env.HOME || "/tmp",
        NODE_ENV: "production",
      },
    });
    let stderr = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    child.stdin?.on("error", () => {
      /* El script cerró la entrada. */
    });
    child.on("error", () => resolve("unavailable"));
    child.on("close", (code) => {
      if (code === 0) resolve("ok");
      else if (stderr.includes("falta python3-pam")) resolve("unavailable");
      else resolve("denied");
    });
    child.stdin?.write(password);
    child.stdin?.end();
  });
}
