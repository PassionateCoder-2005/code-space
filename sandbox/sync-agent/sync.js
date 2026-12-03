import chokidar from "chokidar";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
    DeleteObjectCommand,
    GetObjectCommand,
    ListObjectsV2Command,
    PutObjectCommand,
    S3Client,
} from "@aws-sdk/client-s3";

const projectId = process.env.PROJECT_ID;
const bucketName = "ai-editor-code-space-bucket";
const localDirectory = "/workspace";

if (!projectId) {
    throw new Error("PROJECT_ID must be set");
}

if (!process.env.AWS_REGION) {
    throw new Error("AWS_REGION must be set");
}

const s3Client = new S3Client({ region: process.env.AWS_REGION });
const projectPrefix = `${projectId}/`;

function isIgnoredRelativePath(relativePath) {
    const pathSegments = relativePath.split(/[\\/]/);
    return pathSegments.includes("node_modules") || pathSegments.includes(".env");
}

function getObjectKey(filePath) {
    const relativePath = path.relative(localDirectory, filePath);
    return `${projectPrefix}${relativePath.split(path.sep).join("/")}`;
}

async function uploadFile(filePath) {
    await s3Client.send(new PutObjectCommand({
        Bucket: bucketName,
        Key: getObjectKey(filePath),
        Body: await readFile(filePath),
    }));
    console.info(`Synced ${filePath} to S3`);
}

async function deleteFile(filePath) {
    try {
        await s3Client.send(new DeleteObjectCommand({
            Bucket: bucketName,
            Key: getObjectKey(filePath),
        }));
        console.info(`Deleted ${filePath} from S3`);
    } catch (error) {
        console.error(`Failed to delete ${filePath} from S3:`, error);
    }
}

async function listProjectFiles() {
    const objects = [];
    let continuationToken;

    do {
        const response = await s3Client.send(new ListObjectsV2Command({
            Bucket: bucketName,
            Prefix: projectPrefix,
            ContinuationToken: continuationToken,
        }));

        for (const object of response.Contents ?? []) {
            if (!object.Key || !object.Key.startsWith(projectPrefix)) {
                continue;
            }

            const relativePath = object.Key.slice(projectPrefix.length);
            if (!relativePath || relativePath.endsWith("/") || isIgnoredRelativePath(relativePath)) {
                continue;
            }

            objects.push({ key: object.Key, relativePath });
        }

        continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
        if (response.IsTruncated && !continuationToken) {
            throw new Error("S3 returned a truncated project listing without a continuation token");
        }
    } while (continuationToken);

    return objects;
}

async function downloadFile(object) {
    const pathSegments = object.relativePath.split("/");
    if (pathSegments.some((segment) => !segment || segment === "." || segment === "..")) {
        throw new Error(`Invalid S3 object path: ${object.key}`);
    }

    const destination = path.resolve(localDirectory, ...pathSegments);
    const relativeDestination = path.relative(path.resolve(localDirectory), destination);
    if (
        !relativeDestination ||
        relativeDestination === ".." ||
        relativeDestination.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relativeDestination)
    ) {
        throw new Error(`S3 object is outside the local directory: ${object.key}`);
    }

    const response = await s3Client.send(new GetObjectCommand({
        Bucket: bucketName,
        Key: object.key,
    }));
    if (!response.Body) {
        throw new Error(`S3 returned an empty body for ${object.key}`);
    }

    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, await response.Body.transformToByteArray());
    console.info(`Restored ${object.key} to ${destination}`);
}

async function uploadLocalFiles(directory = localDirectory) {
    const entries = await readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
        const filePath = path.join(directory, entry.name);
        const relativePath = path.relative(localDirectory, filePath);
        if (isIgnoredRelativePath(relativePath)) {
            continue;
        }

        if (entry.isDirectory()) {
            await uploadLocalFiles(filePath);
        } else if (entry.isFile()) {
            await uploadFile(filePath);
        }
    }
}

async function initialSync() {
    const objects = await listProjectFiles();

    if (objects.length > 0) {
        console.info(`Found ${objects.length} S3 files for project ${projectId}; restoring them locally`);
        for (const object of objects) {
            await downloadFile(object);
        }
        return;
    }

    console.info(`No S3 files found for project ${projectId}; uploading local files`);
    await uploadLocalFiles();
}

async function handleFileChange(filePath) {
    try {
        await uploadFile(filePath);
    } catch (error) {
        console.error(`Failed to sync ${filePath} to S3:`, error);
    }
}

async function start() {
    await initialSync();

    const watcher = chokidar.watch(localDirectory, {
        awaitWriteFinish: {
            stabilityThreshold: 1000,
            pollInterval: 100,
        },
        ignoreInitial: true,
        ignored: (filePath) => isIgnoredRelativePath(path.relative(localDirectory, filePath)),
    });

    watcher
        .on("add", handleFileChange)
        .on("change", handleFileChange)
        .on("unlink", deleteFile)
        .on("error", (error) => console.error("File watcher error:", error))
        .on("ready", () => console.info(`Watching ${localDirectory} for project ${projectId}`));
}

start().catch((error) => {
    console.error("Failed to initialize S3 sync:", error);
    process.exitCode = 1;
});
 