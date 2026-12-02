import { del, list } from "@vercel/blob";
import { CmsHttpError, cmsErrorResponse, requireCmsAdmin } from "../_cms-auth.js";

const MEDIA_PREFIX = "cms/media/";

async function handler(request) {
  try {
    await requireCmsAdmin(request);

    if (request.method === "GET") {
      const result = await list({ prefix: MEDIA_PREFIX, limit: 1000 });
      return Response.json({
        media: result.blobs.map((blob) => ({
          url: blob.url,
          pathname: blob.pathname,
          size: blob.size,
          uploadedAt: blob.uploadedAt,
          contentType: blob.contentType,
        })),
      }, { headers: { "Cache-Control": "no-store" } });
    }

    if (request.method === "DELETE") {
      const { url, pathname } = await request.json();
      const target = pathname || url;
      if (!target || (!String(target).includes(MEDIA_PREFIX) && !String(target).startsWith(MEDIA_PREFIX))) {
        throw new CmsHttpError("Invalid media item.", 400, "CMS_INVALID_MEDIA");
      }
      await del(target);
      return Response.json({ deleted: true });
    }

    return Response.json({ error: "Method not allowed." }, { status: 405, headers: { Allow: "GET, DELETE" } });
  } catch (error) {
    console.error("CMS media request failed.", {
      method: request.method,
      status: error?.status,
      code: error?.code,
      message: error?.message,
    });
    return cmsErrorResponse(error);
  }
}

export async function GET(request) {
  return handler(request);
}

export async function DELETE(request) {
  return handler(request);
}
