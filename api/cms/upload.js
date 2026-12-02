import { handleUpload } from "@vercel/blob/client";
import { cmsErrorResponse, requireCmsAdmin } from "../_cms-auth.js";

async function handler(request) {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed." }, { status: 405, headers: { Allow: "POST" } });
  }

  try {
    const body = await request.json();
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const auth = await requireCmsAdmin(request);
        if (!pathname.startsWith("cms/media/")) throw new Error("Invalid media path.");
        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "video/mp4", "video/webm"],
          maximumSizeInBytes: 250 * 1024 * 1024,
          addRandomSuffix: true,
          cacheControlMaxAge: 31_536_000,
          tokenPayload: JSON.stringify({ userId: auth.userId, clientPayload }),
        };
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(response);
  } catch (error) {
    console.error("CMS upload request failed.", {
      method: request.method,
      status: error?.status,
      code: error?.code,
      message: error?.message,
    });
    return cmsErrorResponse(error);
  }
}

export async function POST(request) {
  return handler(request);
}
