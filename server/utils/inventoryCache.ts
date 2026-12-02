import { Credentials } from "../types/index.js";
import { Ecosystem } from "./topiaInit.js";
import { standardizeError } from "./standardizeError.js";
import { logSideEffectError } from "./errorHandler.js";
import { InventoryItemInterface } from "@rtsdk/topia";

export interface InventoryItemType extends InventoryItemInterface {
  name: string;
  type: string;
  status: string;
  metadata?: Record<string, any>;
  [key: string]: any;
}

interface CachedInventory {
  items: InventoryItemType[];
  timestamp: number;
}

const CACHE_DURATION_MS = 24 * 60 * 60 * 1000;

let inventoryCache: CachedInventory | null = null;

export const getCachedInventoryItems = async ({
  credentials,
  forceRefresh = false,
}: {
  credentials: Credentials;
  forceRefresh?: boolean;
}): Promise<InventoryItemType[]> => {
  try {
    const now = Date.now();
    const isCacheValid = inventoryCache !== null && !forceRefresh && now - inventoryCache.timestamp < CACHE_DURATION_MS;

    if (isCacheValid) {
      return inventoryCache!.items;
    }

    const ecosystem: any = Ecosystem.create({ credentials });
    await ecosystem.fetchInventoryItems();

    inventoryCache = {
      items: (ecosystem.inventoryItems as InventoryItemType[]) || [],
      timestamp: now,
    };

    return inventoryCache.items;
  } catch (error) {
    if (inventoryCache !== null) {
      logSideEffectError("getCachedInventoryItems", "fetch fresh inventory (using stale cache)", error);
      return inventoryCache.items;
    }

    throw standardizeError(error);
  }
};

export const clearInventoryCache = (): void => {
  inventoryCache = null;
};
