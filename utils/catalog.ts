
export interface SimpleCatalog {
  name: string,
  id: string,
  type: string
}

interface ExtraEntry {
  name: string;
  isRequired?: boolean;
  [key: string]: any;
}

interface Catalog {
  name: string;
  id: string;
  type: string;
  extra?: ExtraEntry[];
  extraSupported?: string[];
  [key: string]: any;
}

interface Manifest {
  id: string;
  catalogs?: Catalog[];
  [key: string]: any;
}

interface Addon {
  manifest: Manifest;
  [key: string]: any;
}

export function updateAddons(addons: any[], hiddenItems: Catalog[], hideSearch: boolean): any[] {
  return addons.map((addon: Addon) => {
    // We only want to modify the Cinemeta addon
    if (addon.manifest.id === "com.linvo.cinemeta") {
      const updatedCatalogs = addon.manifest.catalogs?.map((catalog: Catalog) => {
        // Check if the catalog is marked as hidden from the homepage
        const isHidden = hiddenItems.some(
          (hiddenItem) =>
            hiddenItem.name === catalog.name &&
            hiddenItem.id === catalog.id &&
            hiddenItem.type === catalog.type
        );

        // Create a shallow copy of the extra array
        let updatedExtra = catalog.extra ? [...catalog.extra] : [];
        let updatedExtraSupported = catalog.extraSupported ? [...catalog.extraSupported] : [];

        // Determine names
        const currentSearchName = hideSearch ? "removed-search" : "search";
        const oldSearchName = hideSearch ? "search" : "removed-search";

        // Find the index of the search entry
        const searchEntryIndex = updatedExtra.findIndex((entry) => entry.name === "search" || entry.name === "removed-search");

        if (searchEntryIndex !== -1) {
            // FIX: Create a copy of the object before modifying it to avoid mutating state
            updatedExtra[searchEntryIndex] = { ...updatedExtra[searchEntryIndex] };

            // Rename the search entry based on the hideSearch flag
            updatedExtra[searchEntryIndex].name = currentSearchName;

            // Handle Hide from Home Logic
            if (isHidden) {
                updatedExtra[searchEntryIndex].isRequired = true;
            } else {
                delete updatedExtra[searchEntryIndex].isRequired;
            }

            // Clean up the extraSupported array
            updatedExtraSupported = updatedExtraSupported.filter(it => it !== oldSearchName);
            
            // Add the new search name if missing
            if (!updatedExtraSupported.includes(currentSearchName)) {
                updatedExtraSupported.push(currentSearchName);
            }
        } else if (isHidden) {
            // Edge case: Add search extra if missing but needs to be hidden from home
            updatedExtra.push({ name: currentSearchName, isRequired: true });
            
            if (!updatedExtraSupported.includes(currentSearchName)) {
                updatedExtraSupported.push(currentSearchName);
            }
        }

        return {
          ...catalog,
          extra: updatedExtra,
          extraSupported: updatedExtraSupported,
        };
      }) ?? addon.manifest.catalogs;

      return {
        ...addon,
        manifest: {
          ...addon.manifest,
          catalogs: updatedCatalogs,
        },
      };
    }
    // Return other add-ons untouched
    return addon;
  });
}
