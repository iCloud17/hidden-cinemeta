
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

export function updateAddons(addons: any[], hiddenHomeItems: Catalog[], hiddenSearchItems: Catalog[]): any[] {
  return addons.map((addon: Addon) => {
    // We only want to modify the Cinemeta addon
    if (addon.manifest.id === "com.linvo.cinemeta") {
      const updatedCatalogs = addon.manifest.catalogs?.map((catalog: Catalog) => {
        
        // Check 1: Is this catalog hidden from the Home Screen?
        const isHiddenFromHome = hiddenHomeItems.some(
          (hiddenItem) =>
            hiddenItem.name === catalog.name &&
            hiddenItem.id === catalog.id &&
            hiddenItem.type === catalog.type
        );

        // Check 2: Is this catalog hidden from Search Results?
        const isHiddenFromSearch = hiddenSearchItems.some(
            (hiddenItem) =>
              hiddenItem.name === catalog.name &&
              hiddenItem.id === catalog.id &&
              hiddenItem.type === catalog.type
          );

        let updatedExtra = catalog.extra ? [...catalog.extra] : [];
        let updatedExtraSupported = catalog.extraSupported ? [...catalog.extraSupported] : [];

        // Logic: If hidden from search, use 'removed-search'. If visible, use 'search'.
        const targetSearchName = isHiddenFromSearch ? "removed-search" : "search";
        const otherSearchName = isHiddenFromSearch ? "search" : "removed-search";

        // Find index of existing search entry (could be named 'search' or 'removed-search')
        const searchEntryIndex = updatedExtra.findIndex((entry) => entry.name === "search" || entry.name === "removed-search");

        if (searchEntryIndex !== -1) {
            // Clone the object to avoid mutation
            updatedExtra[searchEntryIndex] = { ...updatedExtra[searchEntryIndex] };

            // Apply the name (hiding or showing it in search)
            updatedExtra[searchEntryIndex].name = targetSearchName;

            // Apply Home Screen logic (isRequired=true hides it from Home)
            if (isHiddenFromHome) {
                updatedExtra[searchEntryIndex].isRequired = true;
            } else {
                delete updatedExtra[searchEntryIndex].isRequired;
            }

            // Update supported lists: Remove old name, add new name
            updatedExtraSupported = updatedExtraSupported.filter(it => it !== otherSearchName);
            if (!updatedExtraSupported.includes(targetSearchName)) {
                updatedExtraSupported.push(targetSearchName);
            }
        } else if (isHiddenFromHome) {
            // Edge case: Catalog needs to be hidden from home but has no search entry.
            // We create one to attach the isRequired flag.
            updatedExtra.push({ name: targetSearchName, isRequired: true });
            
            if (!updatedExtraSupported.includes(targetSearchName)) {
                updatedExtraSupported.push(targetSearchName);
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
