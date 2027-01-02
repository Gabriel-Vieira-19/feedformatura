import { ensureDriveFolders, getDriveAccessToken, getDriveFile } from "../server/google-drive.js";
import { handleError, json, methodNotAllowed, readJson } from "../server/http.js";
import { getAdminSupabase, getUserTurma, requireUser } from "../server/supabase-admin.js";
import { MAX_BOOMERANG_MS, MAX_VIDEO_MS, MEDIA_BOOMERANG, MEDIA_VIDEO, maxPreviewBytes, normalizeMime, parseMediaType, validateUploadMime } from "../server/media-types.js";

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));
}

function verifyFile(file, { userId, uploadGroupId, kind, folderId }) {
  const props = file.appProperties || {};
  return (
    !file.trashed &&
    props.app_id === "pedro_momentos" &&
    props.owner_id === userId &&
    props.upload_group === uploadGroupId &&
    props.kind === kind &&
    Array.isArray(file.parents) &&
    file.parents.includes(folderId)
  );
}

const PUBLIC_FIELDS = "id,user_id,display_name,original_name,mime_type,size_bytes,width,height,likes_count,created_at,media_type,duration_ms,avatar_icon,avatar_color,avatar_layout,avatar_chars,avatar_font,avatar_fg,music_id,music_title,music_artist,music_cover,music_style,music_x,music_y,music_volume,video_volume,music_start";

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);
  try {
    const user = await requireUser(req);
    const body = await readJson(req);
    const uploadGroupId = String(body.uploadGroupId || "");
    const originalFileId = String(body.originalFileId || "");
    const previewFileId = String(body.previewFileId || "");
    const musicFileId = String(body.musicFileId || "");
    const mediaType = parseMediaType(body.mediaType);
    const durationMs = mediaType === MEDIA_BOOMERANG
      ? Math.min(MAX_BOOMERANG_MS, Math.max(0, Math.round(Number(body.durationMs) || 0))) || null
      : mediaType === MEDIA_VIDEO
        ? Math.min(MAX_VIDEO_MS, Math.max(0, Math.round(Number(body.durationMs) || 0))) || null
        : null;
    // Música (trecho do Deezer): só em foto e boomerang; guarda apenas o id e os dados para mostrar.
    const m = body.music && typeof body.music === "object" ? body.music : null;
    const musicId = m && /^\d{1,15}$/.test(String(m.id)) ? Number(m.id) : null;
    const cut = (v, n) => String(v || "").slice(0, n) || null;
    const frac = (v, fallback) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Math.min(1, Math.max(0, Number(v))) : fallback);
    const musicCover = cut(m?.cover, 500);
    const music = musicId
      ? { music_id: musicId, music_title: cut(m.title, 200), music_artist: cut(m.artist, 200), music_style: ["cover", "bar", "sound", "none"].includes(m?.style) ? m.style : "cover", music_x: frac(m?.x, 0.05), music_y: frac(m?.y, 0.95), music_volume: frac(m?.volume, 1), music_start: Math.min(29, Math.max(0, Number.isFinite(Number(m?.start)) ? Math.round(Number(m.start) * 10) / 10 : 0)), video_volume: frac(body.videoVolume, 1), music_cover: /^https:\/\/[a-z0-9.-]*dzcdn\.net\//i.test(musicCover || "") ? musicCover : null }
      : { music_id: null, music_title: null, music_artist: null, music_cover: null, music_style: "cover", music_x: 0.05, music_y: 0.95, music_volume: 1, music_start: 0, video_volume: frac(body.videoVolume, 1) };
    if (!isUuid(uploadGroupId) || !originalFileId || !previewFileId) {
      const error = new Error("Dados da publicação inválidos."); error.statusCode = 400; throw error;
    }

    const supabase = getAdminSupabase();
    const { data: existing, error: existingError } = await supabase
      .from("photos")
      .select(PUBLIC_FIELDS)
      .eq("upload_group_id", uploadGroupId)
      .maybeSingle();
    if (existingError) throw existingError;
    if (existing) {
      if (existing.user_id !== user.id) {
        const error = new Error("Upload já associado a outro usuário."); error.statusCode = 409; throw error;
      }
      return json(res, 200, { photo: existing, idempotent: true });
    }

    const accessToken = await getDriveAccessToken();
    const turma = await getUserTurma(user.id);
    const folders = await ensureDriveFolders(accessToken, turma);
    const [original, preview] = await Promise.all([
      getDriveFile(accessToken, originalFileId),
      getDriveFile(accessToken, previewFileId),
    ]);

    if (!verifyFile(original, { userId: user.id, uploadGroupId, kind: "original", folderId: folders.originalsId })) {
      const error = new Error("A foto original não pertence a esta publicação."); error.statusCode = 400; throw error;
    }
    if (!verifyFile(preview, { userId: user.id, uploadGroupId, kind: "preview", folderId: folders.previewsId })) {
      const error = new Error("A prévia não pertence a esta publicação."); error.statusCode = 400; throw error;
    }

    const originalSize = Number(original.size || 0);
    const previewSize = Number(preview.size || 0);
    if (!originalSize || !previewSize || previewSize > maxPreviewBytes(mediaType)) {
      const error = new Error("Arquivos de upload inválidos."); error.statusCode = 400; throw error;
    }
    if (
      !validateUploadMime({ kind: "original", mediaType, mimeType: original.mimeType }) ||
      !validateUploadMime({ kind: "preview", mediaType, mimeType: preview.mimeType })
    ) {
      const error = new Error("O tipo dos arquivos não corresponde à publicação."); error.statusCode = 400; throw error;
    }

    // Versão "com música" (vídeo com a faixa e o som), guardada no Drive numa pasta separada. Opcional.
    let musicDriveId = null;
    if (musicFileId && musicId) {
      try {
        const withMusic = await getDriveFile(accessToken, musicFileId);
        if (verifyFile(withMusic, { userId: user.id, uploadGroupId, kind: "withmusic", folderId: folders.musicId })) musicDriveId = withMusic.id;
      } catch (error) { console.warn("Versão com música ignorada:", error.message); }
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("display_name,avatar_icon,avatar_color,avatar_layout,avatar_chars,avatar_font,avatar_fg")
      .eq("id", user.id)
      .single();
    if (profileError) throw profileError;

    const driveWidth = Number(original.imageMediaMetadata?.width || body.width || 0) || null;
    const driveHeight = Number(original.imageMediaMetadata?.height || body.height || 0) || null;

    const row = {
      user_id: user.id,
      display_name: profile.display_name,
      avatar_icon: profile.avatar_icon,
      avatar_color: profile.avatar_color,
      avatar_layout: profile.avatar_layout,
      avatar_chars: profile.avatar_chars,
      avatar_font: profile.avatar_font,
      avatar_fg: profile.avatar_fg,
      turma: turma || null,
      upload_group_id: uploadGroupId,
      original_drive_id: original.id,
      preview_drive_id: preview.id,
      original_name: original.name || null,
      mime_type: normalizeMime(original.mimeType) || "application/octet-stream",
      media_type: mediaType,
      duration_ms: durationMs,
      size_bytes: originalSize,
      preview_size_bytes: previewSize,
      width: driveWidth,
      height: driveHeight,
      published: true,
      music_drive_id: musicDriveId,
      ...music,
    };

    const { data: inserted, error: insertError } = await supabase
      .from("photos")
      .insert(row)
      .select(PUBLIC_FIELDS)
      .single();

    if (insertError) {
      if (insertError.code === "23505") {
        const { data: retry, error: retryError } = await supabase
          .from("photos")
          .select(PUBLIC_FIELDS)
          .eq("upload_group_id", uploadGroupId)
          .single();
        if (retryError) throw retryError;
        return json(res, 200, { photo: retry, idempotent: true });
      }
      throw insertError;
    }

    return json(res, 201, { photo: inserted });
  } catch (error) {
    return handleError(res, error);
  }
}
