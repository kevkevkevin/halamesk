import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { CmsHttpError, cmsErrorResponse, requireCmsAdmin } from "../_cms-auth.js";

const CONTENT_PATH = "cms/site-content.json";

function hasBlobStore() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

async function readContent() {
  if (!hasBlobStore()) throw new CmsHttpError("Vercel Blob is not connected to this project.", 503, "CMS_STORAGE_NOT_CONFIGURED");
  const result = await get(CONTENT_PATH, { access: "public", useCache: false });
  if (!result) return null;
  const content = await new Response(result.stream).json();
  return { content, etag: result.blob.etag };
}

function validateContent(content) {
  if (!content || typeof content !== "object") throw new CmsHttpError("Invalid content document.", 400, "CMS_INVALID_CONTENT");
  if (!content.settings || !content.pages || !Array.isArray(content.services) || !Array.isArray(content.projects)) {
    throw new CmsHttpError("The content document is missing required sections.", 400, "CMS_INVALID_CONTENT");
  }
  if (content.projects.length > 500 || content.services.length > 100) {
    throw new CmsHttpError("The content document exceeds the supported item limit.", 400, "CMS_INVALID_CONTENT");
  }
}

async function handler(request) {
  try {
    if (request.method === "GET") {
      const record = await readContent();
      if (!record) return Response.json({ error: "No published CMS content yet.", code: "CMS_EMPTY" }, { status: 404 });
      return Response.json(record.content, {
        headers: {
          ETag: record.etag,
          "Cache-Control": "no-store, max-age=0",
        },
      });
    }

    if (request.method !== "PUT") {
      return Response.json({ error: "Method not allowed." }, { status: 405, headers: { Allow: "GET, PUT" } });
    }

    await requireCmsAdmin(request);
    const content = await request.json();
    validateContent(content);
    const existing = await readContent();
    const requestedEtag = request.headers.get("if-match");
    if (requestedEtag && existing?.etag && requestedEtag !== existing.etag) {
      throw new CmsHttpError("The site was updated in another session. Reload before publishing again.", 409, "CMS_EDIT_CONFLICT");
    }

    if (existing?.content) {
      await put(`cms/history/site-content-${Date.now()}.json`, JSON.stringify(existing.content), {
        access: "public",
        contentType: "application/json",
        cacheControlMaxAge: 60,
      }).catch(() => {});
    }

    const { updatedBy: _discardedUpdatedBy, ...safeContent } = content;
    const published = {
      ...safeContent,
      version: Number(content.version || 0) + 1,
      updatedAt: new Date().toISOString(),
    };
    const result = await put(CONTENT_PATH, JSON.stringify(published), {
      access: "public",
      contentType: "application/json",
      allowOverwrite: true,
      cacheControlMaxAge: 60,
      ...(existing?.etag ? { ifMatch: existing.etag } : {}),
    });

    return Response.json(published, {
      headers: { ETag: result.etag, "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("CMS content request failed.", {
      method: request.method,
      status: error?.status,
      code: error?.code,
      message: error?.message,
    });
    if (error instanceof BlobPreconditionFailedError) {
      return Response.json({ error: "The site was updated in another session. Reload before publishing again.", code: "CMS_EDIT_CONFLICT" }, { status: 409 });
    }
    return cmsErrorResponse(error);
  }
}

export async function GET(request) {
  return handler(request);
}

export async function PUT(request) {
  return handler(request);
}
