// Vercel serverless function for /api/sections; the logic lives in server/banner.ts (shared with the Vite dev server).
import type { IncomingMessage, ServerResponse } from "node:http";
import { handleApi } from "../server/banner";

export default function handler(req: IncomingMessage, res: ServerResponse) {
  return handleApi(req, res, () => {
    res.statusCode = 404;
    res.end();
  });
}
