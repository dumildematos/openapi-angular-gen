import { promises as fs } from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";

const projectRoot = process.cwd();
const defaultUrl = "https://localhost:7295/swagger/v1/swagger.json";
const outputFile = path.join(projectRoot, "openapi/swagger.json");
const tempOutputFile = `${outputFile}.tmp`;
const outputDirectory = path.dirname(outputFile);

const sourceUrl = new URL(process.env.OPENAPI_SPEC_URL ?? defaultUrl);
const swaggerContents = await downloadSpec(sourceUrl);

await fs.mkdir(outputDirectory, { recursive: true });
await fs.writeFile(tempOutputFile, swaggerContents, "utf8");
await fs.rename(tempOutputFile, outputFile);

console.log(
  `Downloaded OpenAPI spec from ${sourceUrl.href} to ${path.basename(outputFile)}`,
);

async function downloadSpec(url, redirectsRemaining = 5) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const request = client.request(
      url,
      {
        headers: {
          Accept: "application/json",
        },
        agent: createAgent(url),
      },
      (response) => {
        const { statusCode = 0, headers } = response;

        if (isRedirect(statusCode) && headers.location) {
          if (redirectsRemaining === 0) {
            reject(
              new Error(`Too many redirects while downloading ${url.href}`),
            );
            response.resume();
            return;
          }

          const redirectUrl = new URL(headers.location, url);
          response.resume();
          resolve(downloadSpec(redirectUrl, redirectsRemaining - 1));
          return;
        }

        if (statusCode < 200 || statusCode >= 300) {
          reject(
            new Error(
              `Failed to download ${url.href}: received HTTP ${statusCode}`,
            ),
          );
          response.resume();
          return;
        }

        const chunks = [];

        response.setEncoding("utf8");
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => resolve(chunks.join("")));
      },
    );

    request.on("error", reject);
    request.end();
  });
}

function createAgent(url) {
  if (url.protocol !== "https:" || !isLoopbackHost(url.hostname)) {
    return undefined;
  }

  return new https.Agent({ rejectUnauthorized: false });
}

function isRedirect(statusCode) {
  return (
    statusCode === 301 ||
    statusCode === 302 ||
    statusCode === 307 ||
    statusCode === 308
  );
}

function isLoopbackHost(hostname) {
  return (
    hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1"
  );
}
