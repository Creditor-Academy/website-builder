import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

const renderer = path.resolve(__dirname, "../../deploy/render_nginx_site.py");
const template = path.resolve(__dirname, "../../deploy/nginx/webstudio.conf");

function run(nginxRoot: string): { status: number; stdout: string; stderr: string } {
  try {
    const stdout = execFileSync("python3", [renderer, "--template", template, "--nginx-root", nginxRoot], {
      encoding: "utf8",
    });
    return { status: 0, stdout, stderr: "" };
  } catch (error) {
    const failed = error as { status?: number; stdout?: string; stderr?: string };
    return { status: failed.status ?? 1, stdout: failed.stdout ?? "", stderr: failed.stderr ?? "" };
  }
}

function write(root: string, rel: string, text: string) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

describe("nginx site renderer dry run", () => {
  it("does not borrow a certificate from another vhost", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "nginx-site-"));
    write(
      root,
      "sites-available/other.conf",
      "server { server_name other.example; ssl_certificate /etc/other.crt; ssl_certificate_key /etc/other.key; }\n",
    );
    write(
      root,
      "sites-available/webstudio.conf",
      "server {\n    server_name webstudio.lmsathena.com;\n    listen 80;\n    location /api/ {\n        proxy_pass http://10.0.0.5:5000;\n        if ($request_method = OPTIONS) {\n            return 204;\n        }\n    }\n    location /sites/ {\n        proxy_pass http://10.0.0.5:5000;\n    }\n}\n",
    );
    const result = run(root);
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe("NO_CERT");
    expect(result.stdout).not.toContain("/etc/other.crt");
  });

  it("copies nested /api and /sites blocks and keeps the braces balanced", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "nginx-site-"));
    write(
      root,
      "sites-available/webstudio.conf",
      `server {
    server_name webstudio.lmsathena.com;
    ssl_certificate /etc/webstudio.crt;
    ssl_certificate_key /etc/webstudio.key;
    location /api {
        proxy_pass http://10.0.0.8:5000;
        if ($request_method = OPTIONS) {
            add_header X-Test 1;
            return 204;
        }
    }
    location /sites/ {
        proxy_pass http://10.0.0.8:5000;
    }
}
`,
    );
    const result = run(root);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("ssl_certificate     /etc/webstudio.crt;");
    expect(result.stdout).toContain("location /api {");
    expect(result.stdout).toContain("location /sites/");
    expect(result.stdout).not.toContain("/etc/other");
    const open = (result.stdout.match(/\{/g) ?? []).length;
    const close = (result.stdout.match(/\}/g) ?? []).length;
    expect(open).toBe(close);
    expect(result.stdout).not.toMatch(/^\s*http2 on;/m);
  });

  it("ignores a location /api that is only in a different server file", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "nginx-site-"));
    write(
      root,
      "sites-available/other.conf",
      "server { server_name other.example; location /api/ { proxy_pass http://10.1.1.1:9; } }\n",
    );
    write(
      root,
      "sites-available/webstudio.conf",
      "server {\n    server_name webstudio.lmsathena.com;\n    ssl_certificate /etc/webstudio.crt;\n    ssl_certificate_key /etc/webstudio.key;\n}\n",
    );
    const result = run(root);
    expect(result.stdout).not.toContain("10.1.1.1");
    expect(result.stdout).toContain("/etc/webstudio.crt");
  });
});
