import { createResumableSession, ensureDriveFolders, findCompletedUploadFile, getDriveAccessToken } from "../server/google-drive.js";
import { handleError, json, methodNotAllowed, readJson } from "../server/http.js";
import { getUserTurma, requireUser } from "../server/supabase-admin.js";
import {
  MAX_ORIGINAL_BYTES,
  maxPreviewBytes,
  normalizeMime,
  parseMediaType,
  validateUploadMime,
} from "../server/media-types.js";

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));
}

function fail(status, message) {
  const error = new Error(message);
  error.statusCode = status;
  throw error;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);
  try {
    const user = await requireUser(req);
    const body = await readJson(req);
    const kind = String(body.kind || "");
    const mediaType = parseMediaType(body.mediaType);
    const filename = String(body.filename || "foto");
    const mimeType = normalizeMime(body.mimeType) || "application/octet-stream";
    const size = Number(body.size);
    const uploadGroupId = String(body.uploadGroupId || "");

    if (!isUuid(uploadGroupId)) fail(400, "Identificador de upload inválido.");
    if (!Number.isInteger(size) || size <= 0) fail(400, "Tamanho de arquivo inválido.");
    if (!["original", "preview", "withmusic"].includes(kind)) fail(400, "Tipo de upload inválido.");
    if (kind === "original" && size > MAX_ORIGINAL_BYTES) fail(413, "O arquivo original ultrapassa 30 MB.");
    if (kind === "preview" && size > maxPreviewBytes(mediaType)) fail(413, mediaType === "video" ? "A prévia do vídeo ultrapassa 3,8 MB." : "A prévia ultrapassa 2 MB.");
    if (kind === "withmusic") {
      if (size > MAX_ORIGINAL_BYTES) fail(413, "A versão com música ultrapassa 30 MB.");
      if (!["video/mp4", "video/webm"].includes(mimeType)) fail(400, "A versão com música precisa ser MP4 ou WebM.");
    } else if (!validateUploadMime({ kind, mediaType, mimeType })) {
      fail(400, mediaType === "boomerang" || mediaType === "video" ? "O vídeo precisa ser MP4 ou WebM." : "Formato de arquivo não aceito.");
    }

    const accessToken = await getDriveAccessToken();
    const folders = await ensureDriveFolders(accessToken, await getUserTurma(user.id));
    const folderId = kind === "original" ? folders.originalsId : kind === "withmusic" ? folders.musicId : folders.previewsId;

    // Idempotência: se este upload já terminou numa tentativa anterior,
    // reaproveitamos o arquivo existente em vez de criar outra cópia no Drive.
    const existingFiles = await findCompletedUploadFile(accessToken, {
      folderId,
      ownerId: user.id,
      uploadGroupId,
      kind,
    });

    if (existingFiles.length) {
      const existing = existingFiles[0];
      if (Number(existing.size || 0) !== size) {
        fail(409, "Já existe um arquivo deste envio com tamanho diferente. Capture novamente.");
      }
      return json(res, 200, { alreadyUploaded: true, file: existing });
    }

    const sessionUrl = await createResumableSession({
      accessToken,
      folderId,
      kind,
      filename,
      mimeType,
      size,
      uploadGroupId,
      ownerId: user.id,
    });

    return json(res, 200, { alreadyUploaded: false, sessionUrl });
  } catch (error) {
    return handleError(res, error);
  }
}
