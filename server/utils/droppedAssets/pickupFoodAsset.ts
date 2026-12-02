import { Credentials } from "../../types/index.js";
import { World } from "../topiaInit.js";
import { logSideEffectError } from "../errorHandler.js";

/**
 * Delete a dropped food asset from the world with a particle effect.
 * Acts as a race-condition guard — if the asset was already picked up,
 * the deletion throws and this function returns `{ pickedUp: false }`.
 */
export async function pickupFoodAsset(
  foodAsset: any,
  urlSlug: string,
  credentials: Credentials,
): Promise<{ pickedUp: boolean }> {
  try {
    const world = await World.create(urlSlug, { credentials });
    const assetPosition = { x: foodAsset.position?.x ?? 0, y: foodAsset.position?.y ?? 0 };
    // Await the particle before deleting: the request is authenticated with this asset's credentials,
    // so once the asset is gone the platform answers "Asset not found" and the particle never shows.
    await world
      .triggerParticle({
        name: "blueSmoke_puff",
        duration: 2,
        position: assetPosition,
      })
      .catch((error: unknown) => logSideEffectError("pickupFoodAsset", "blueSmoke_puff particle", error));
    await foodAsset.deleteDroppedAsset();
    return { pickedUp: true };
  } catch {
    return { pickedUp: false };
  }
}
