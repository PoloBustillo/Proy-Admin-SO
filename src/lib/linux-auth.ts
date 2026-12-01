import { spawn } from "node:child_process";
import path from "node:path";

export type LinuxLogin = "ok" | "denied" | "unavailable" | "sudo";

const USERNAME = /^[a-z_][a-z0-9_-]{0,31}$/i;

/** En la Mac usa la cuenta local. En Linux le pregunta a PAM. No guarda la contraseña. */
export function checkLinuxUser(username: string, password: string): Promise<LinuxLogin> {
  if (!USERNAME.test(username) || !password) return Promise.resolve("denied");
  if (process.platform === "darwin") return checkMacUser(username, password);
  return checkPamUser(username, password);
}

function checkMacUser(username: string, password: string): Promise<LinuxLogin> {
  return new Promise((resolve) => {
    const child = spawn("/usr/bin/dscl", [".", "-authonly", username, password], {
      stdio: "ignore",
    });
    child.on("error", () => resolve("unavailable"));
    child.on("close", (code) => resolve(code === 0 ? "ok" : "denied"));
  });
}

function checkPamUser(username: string, password: string): Promise<LinuxLogin> {
  const script = path.join(process.cwd(), "scripts", "check-login.py");
  return new Promise((resolve) => {
    // sudo porque solo root puede comprobar la clave de otra cuenta.
    const child = spawn("sudo", ["-n", "/usr/bin/python3", script, username], {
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
      else if (stderr.includes("sudo:")) resolve("sudo");
      else resolve("denied");
    });
    child.stdin?.write(password);
    child.stdin?.end();
  });
}
