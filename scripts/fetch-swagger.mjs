import { promises as fs } from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";

const projectRoot = process.cwd();
const defaultUrl = "http://localhost:8080/openapi.json";
const outputFile = path.join(projectRoot, "openapi/swagger.json");
const tempOutputFile = `${outputFile}.tmp`;
const outputDirectory = path.dirname(outputFile);

const sourceUrl = new URL(process.env.OPENAPI_SPEC_URL ?? defaultUrl);
const candidateUrls = buildCandidateUrls(sourceUrl);

await fs.mkdir(outputDirectory, { recursive: true });

try {
  const { swaggerContents, downloadedFromUrl } =
    await downloadSpecFromCandidates(candidateUrls);

  await fs.writeFile(tempOutputFile, swaggerContents, "utf8");
  await fs.rename(tempOutputFile, outputFile);

  console.log(
    `Downloaded OpenAPI spec from ${downloadedFromUrl.href} to ${path.basename(outputFile)}`,
  );
} catch (error) {
  if (!(await hasCachedSpec(outputFile))) {
    throw new Error(
      `Failed to download OpenAPI spec from ${sourceUrl.href} and no cached spec was found at ${outputFile}. Start the API server or set OPENAPI_SPEC_URL.`,
      { cause: error },
    );
  }

  console.warn(
    `Failed to download OpenAPI spec from ${sourceUrl.href}. Using cached spec at ${path.basename(outputFile)} instead. ${toErrorMessage(error)}`,
  );
}

async function downloadSpecFromCandidates(urls) {
  let lastError = null;

  for (const url of urls) {
    try {
      return {
        swaggerContents: await downloadSpec(url),
        downloadedFromUrl: url,
      };
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
}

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

function buildCandidateUrls(sourceUrl) {
  const urls = [sourceUrl];

  if (sourceUrl.hostname === "localhost") {
    const ipv4Url = new URL(sourceUrl);
    ipv4Url.hostname = "127.0.0.1";
    urls.push(ipv4Url);
  }

  return urls;
}

async function hasCachedSpec(filePath) {
  try {
    const stats = await fs.stat(filePath);
    return stats.isFile() && stats.size > 0;
  } catch {
    return false;
  }
}

function toErrorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}
