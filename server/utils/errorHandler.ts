// Request fields that are safe to log: they identify the world and asset, never the player.
// interactiveNonce, displayName, username and profileId must never reach the logs.
const LOGGED_REQUEST_FIELDS = ["urlSlug", "assetId", "uniqueName", "sceneDropId", "webhookType", "droppedAssetId"];

const pickLoggedFields = (source: any) => {
  if (!source || typeof source !== "object") return undefined;
  const picked: Record<string, unknown> = {};
  for (const field of LOGGED_REQUEST_FIELDS) if (source[field] !== undefined) picked[field] = source[field];
  return Object.keys(picked).length ? picked : undefined;
};

// One short summary instead of the whole object: SDK/Axios errors carry stacks and whole HTML pages.
// standardizeError wraps SDK errors in an Error and keeps the SDK error as `originalError`.
export const summarizeError = (error: any) => {
  if (typeof error === "string") return { message: error.slice(0, 300) };
  if (!error || typeof error !== "object") return { message: String(error) };
  const source = error.originalError && typeof error.originalError === "object" ? error.originalError : error;
  const apiMessage = source.response?.data?.errors?.[0]?.message ?? source.data?.errors?.[0]?.message;
  return {
    status: source.status ?? source.response?.status,
    message: String(apiMessage || source.message || error.message || "unknown").slice(0, 300),
    sdkMethod: source.sdkMethod,
    // Where a plain Error (e.g. a TypeError) was thrown; SDK errors already name their sdkMethod.
    at: !source.sdkMethod && typeof error.stack === "string" ? error.stack.split("\n")[1]?.trim() : undefined,
  };
};

// Particles, toasts, badges and analytics must not fail the player's request: log one line and carry on.
export const logSideEffectError = (functionName: string, sideEffect: string, error: any) =>
  console.warn(JSON.stringify({ level: "warn", event: "side effect failed", functionName, sideEffect, error: summarizeError(error) }));

export const errorHandler = ({
  error,
  functionName,
  message,
  req,
  res,
}: {
  error: any;
  functionName: string;
  message: string;
  req?: any;
  res?: any;
}) => {
  try {
    if (process.env.NODE_ENV === "development") console.error("❌ Error:", error);

    console.error(
      JSON.stringify({
        errorContext: {
          message,
          functionName,
        },
        requestContext: {
          requestId: req?.id,
          reqQueryParams: pickLoggedFields(req?.query),
          reqBody: pickLoggedFields(req?.body),
        },
        error: summarizeError(error),
      }),
    );

    if (res && !res.headersSent) return res.status(error.status || 500).send({ error, message, success: false });
    return { error };
  } catch (e) {
    console.error("❌ Error printing the logs", e);
    if (res && !res.headersSent) return res.status(500).send({ error: e, message, success: false });
    return { error: e };
  }
};
