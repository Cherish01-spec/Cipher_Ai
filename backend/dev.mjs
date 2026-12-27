import { spawnSync } from "node:child_process";

const python = process.platform === "win32"
  ? ".venv/Scripts/python.exe"
  : ".venv/bin/python";

const { error, status } = spawnSync(python, ["-m", "app.main"], {
  stdio: "inherit",
});

if (error?.code === "ENOENT") {
  console.error("Missing backend/.venv. Follow the backend setup in README.md.");
} else if (error) {
  console.error(error.message);
}
process.exitCode = status ?? 1;
