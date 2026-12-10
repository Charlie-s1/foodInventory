import { useEffect, useState, type FormEvent } from "react";
import { getItems, type Item } from "../api/items";
import {
  createLocation,
  deleteLocation,
  getLocations,
  moveLocation,
  type Location,
  updateLocation,
} from "../api/locations";
import { getExpirationBadge } from "../components/expirationBadge";
import { EditItem } from "../components/items";
import { VscAdd } from "react-icons/vsc";

interface LocationNode {
  location: Location;
  children: LocationNode[];
}

function buildLocationTree(locations: Location[]): LocationNode[] {
  const nodes = new Map<number, LocationNode>();

  for (const location of locations) {
    nodes.set(location.id, { location, children: [] });
  }

  const roots: LocationNode[] = [];
  for (const node of nodes.values()) {
    const parentId = node.location.parent_id;
    const parent = parentId === undefined ? undefined : nodes.get(parentId);
    if (parent && parent.location.id !== node.location.id) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function getDescendantLocationIds(locationId: number, locations: Location[]): Set<number> {
  const descendants = new Set([locationId]);
  const pending = [locationId];

  for (let index = 0; index < pending.length; index += 1) {
    const parentId = pending[index];
    for (const location of locations) {
      if (location.parent_id === parentId && !descendants.has(location.id)) {
        descendants.add(location.id);
        pending.push(location.id);
      }
    }
  }

  return descendants;
}

function getLocationPath(location: Location, locationsById: Map<number, Location>): string {
  const path = [location.name || "Unnamed location"];
  const visited = new Set([location.id]);
  let parentId = location.parent_id;

  while (parentId !== undefined && parentId !== null) {
    const parent = locationsById.get(parentId);
    if (!parent || visited.has(parent.id)) break;
    path.unshift(parent.name || "Unnamed location");
    visited.add(parent.id);
    parentId = parent.parent_id;
  }

  return path.join(" / ");
}

function HomePage() {
  const [items, setItems] = useState<Item[]>([]);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [locationDialogMode, setLocationDialogMode] = useState<"create" | "edit" | null>(null);
  const [locationName, setLocationName] = useState("");
  const [locationIcon, setLocationIcon] = useState("");
  const [locationParentId, setLocationParentId] = useState<number | null>(null);
  const [locationActionError, setLocationActionError] = useState<string | null>(null);
  const [isSavingLocation, setIsSavingLocation] = useState(false);
  const [deletingLocationId, setDeletingLocationId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([getItems(), getLocations()])
      .then(([loadedItems, loadedLocations]) => {
        if (!active) return;
        setItems(loadedItems);
        setLocations(loadedLocations);
        setError(null);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        console.error("Error loading pantry:", loadError);
        setError(loadError instanceof Error ? loadError.message : "Failed to load pantry");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const locationTree = buildLocationTree(locations);
  const locationsById = new Map(locations.map((location) => [location.id, location]));
  const unavailableParentIds = editingLocation
    ? getDescendantLocationIds(editingLocation.id, locations)
    : new Set<number>();
  const itemsByLocation = new Map<number, Item[]>();
  const unassignedItems: Item[] = [];

  for (const item of items) {
    const locationId = Number(item.location_id);
    if (Number.isInteger(locationId) && locationsById.has(locationId)) {
      const locationItems = itemsByLocation.get(locationId) ?? [];
      locationItems.push(item);
      itemsByLocation.set(locationId, locationItems);
    } else {
      unassignedItems.push(item);
    }
  }

  const hasItems = (node: LocationNode): boolean =>
    (itemsByLocation.get(node.location.id)?.length ?? 0) > 0 || node.children.some(hasItems);

  const refreshItems = async () => {
    setItems(await getItems());
  };

  const handleEditLocation = (location: Location) => {
    setLocationActionError(null);
    setLocationDialogMode("edit");
    setEditingLocation(location);
    setLocationName(location.name);
    setLocationIcon(location.icon ?? "");
    setLocationParentId(location.parent_id ?? null);
  };

  const handleAddLocation = () => {
    setLocationActionError(null);
    setLocationDialogMode("create");
    setEditingLocation(null);
    setLocationName("");
    setLocationIcon("");
    setLocationParentId(null);
  };

  const handleSaveLocation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!locationDialogMode || (locationDialogMode === "edit" && !editingLocation)) return;

    setIsSavingLocation(true);
    setLocationActionError(null);
    try {
      if (locationDialogMode === "create") {
        await createLocation({
          name: locationName.trim(),
          icon: locationIcon.trim(),
          parent_id: locationParentId,
        });
      } else if (editingLocation) {
        if ((editingLocation.parent_id ?? null) !== locationParentId) {
          await moveLocation(editingLocation.id, locationParentId);
        }
        await updateLocation(editingLocation.id, {
          name: locationName.trim(),
          icon: locationIcon.trim(),
        });
      }
      setLocations(await getLocations());
      setEditingLocation(null);
      setLocationDialogMode(null);
    } catch (saveError: unknown) {
      setLocationActionError(
        saveError instanceof Error ? saveError.message : `Failed to ${locationDialogMode} location`,
      );
    } finally {
      setIsSavingLocation(false);
    }
  };

  const handleDeleteLocation = async (location: Location) => {
    if (!window.confirm(`Delete "${location.name}"? This cannot be undone.`)) return;

    setDeletingLocationId(location.id);
    setLocationActionError(null);
    try {
      await deleteLocation(location.id);
      setLocations(await getLocations());
    } catch (deleteError: unknown) {
      setLocationActionError(
        deleteError instanceof Error ? deleteError.message : "Failed to delete location",
      );
    } finally {
      setDeletingLocationId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 text-center text-gray-500" role="status">
        Loading your pantry...
      </div>
    );
  }

  return (
    <main className="p-4 pb-8 max-w-3xl mx-auto">
      {error && (
        <div className=" rounded-lg border border-red-200 bg-red-50 p-4 text-red-800" role="alert">
          {error}
        </div>
      )}
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Pantry</h1>
      </header>

      <details className="mb-4 rounded-xl border border-gray-200 bg-white p-4">
        <summary className="cursor-pointer text-lg font-semibold text-gray-800">Locations</summary>
        <div className="mt-3">
          {locationActionError && (
            <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">
              {locationActionError}
            </p>
          )}

          {locations.length === 0 ? (
            <p className="text-sm text-gray-500">No locations have been created.</p>
          ) : (
            <ul className="">
              {locations.map((location) => {
                const hasChildren = locations.some(
                  (candidate) => candidate.parent_id === location.id,
                );
                const parentName = location.parent_id
                  ? locationsById.get(location.parent_id)?.name
                  : undefined;

                return (
                  <li
                    key={location.id}
                    className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    {location.icon && (
                      <img
                        src={location.icon}
                        alt=""
                        className="h-10 w-10 shrink-0 rounded bg-gray-50 object-contain"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-800">
                        {location.name || "Unnamed location"}
                      </p>
                      {parentName && <p className="text-sm text-gray-500">Inside {parentName}</p>}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditLocation(location)}
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLocation(location)}
                        disabled={hasChildren || deletingLocationId === location.id}
                        title={hasChildren ? "Delete its sublocations first" : undefined}
                        className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingLocationId === location.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                    {hasChildren && (
                      <p className="w-full text-right text-xs text-gray-500">
                        Delete its sublocations first.
                      </p>
                    )}
                  </li>
                );
              })}
              <div className="mb-3 flex justify-center">
                <button
                  type="button"
                  onClick={handleAddLocation}
                  className="rounded-lg  px-3 py-2 text-sm  font-medium"
                >
                  <VscAdd />
                </button>
              </div>
            </ul>
          )}
        </div>
      </details>

      {!error && items.length === 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 text-center text-gray-600">
          Your pantry is empty.
        </div>
      )}

      {!error && items.length > 0 && (
        <div className="space-y-4">
          {locationTree.filter(hasItems).map((node) => (
            <LocationGroup
              key={node.location.id}
              node={node}
              itemsByLocation={itemsByLocation}
              depth={0}
              onEditItem={setSelectedItem}
            />
          ))}

          {unassignedItems.length > 0 && (
            <details open className="rounded-xl border border-gray-200 bg-white p-4">
              <summary className="mb-3 cursor-pointer text-lg font-semibold text-gray-800">
                No location
              </summary>
              <ItemList items={unassignedItems} onEditItem={setSelectedItem} />
            </details>
          )}
        </div>
      )}

      {selectedItem && (
        <EditItem
          selectedItem={selectedItem}
          setSelectedItem={setSelectedItem}
          refreshItems={refreshItems}
          globalLocations={locations}
        />
      )}

      {locationDialogMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            if (!isSavingLocation) setLocationDialogMode(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-location-title"
            className="w-full max-w-md rounded-xl bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <form onSubmit={handleSaveLocation}>
              <div className="border-b border-gray-200 p-4">
                <h2 id="edit-location-title" className="text-lg font-semibold text-gray-800">
                  {locationDialogMode === "create" ? "Create location" : "Edit location"}
                </h2>
              </div>
              <div className="space-y-4 p-4">
                <label className="block text-sm font-medium text-gray-700">
                  Name
                  <input
                    type="text"
                    value={locationName}
                    onChange={(event) => setLocationName(event.target.value)}
                    required
                    minLength={2}
                    maxLength={101}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Parent location
                  <select
                    value={locationParentId ?? ""}
                    onChange={(event) =>
                      setLocationParentId(event.target.value ? Number(event.target.value) : null)
                    }
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  >
                    <option value="">No parent (top level)</option>
                    {locations
                      .filter((location) => !unavailableParentIds.has(location.id))
                      .map((location) => (
                        <option key={location.id} value={location.id}>
                          {getLocationPath(location, locationsById)}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Icon URL
                  <input
                    type="url"
                    value={locationIcon}
                    onChange={(event) => setLocationIcon(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>
                {locationActionError && (
                  <p className="text-sm text-red-700" role="alert">
                    {locationActionError}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2 border-t border-gray-200 p-4">
                <button
                  type="button"
                  onClick={() => setLocationDialogMode(null)}
                  disabled={isSavingLocation}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingLocation}
                  className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                >
                  {isSavingLocation
                    ? locationDialogMode === "create"
                      ? "Creating..."
                      : "Saving..."
                    : locationDialogMode === "create"
                      ? "Create"
                      : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

function LocationGroup({
  node,
  itemsByLocation,
  depth,
  onEditItem,
}: {
  node: LocationNode;
  itemsByLocation: Map<number, Item[]>;
  depth: number;
  onEditItem: (item: Item) => void;
}) {
  const items = itemsByLocation.get(node.location.id) ?? [];
  const childrenWithItems = node.children.filter((child) => hasItemsInTree(child, itemsByLocation));

  return (
    <details
      open
      className={`rounded-xl border border-gray-200 bg-white p-4 ${
        depth > 0 ? "ml-4 border-l-4 border-l-purple-200" : ""
      }`}
    >
      <summary
        className={`${depth === 0 ? "text-lg" : "text-base"} cursor-pointer font-semibold text-gray-800`}
      >
        {node.location.name || "Unnamed location"}
      </summary>
      <div>
        {items.length > 0 && <ItemList items={items} onEditItem={onEditItem} />}
        {childrenWithItems.length > 0 && (
          <div className={`${items.length > 0 ? "mt-4" : ""} space-y-3`}>
            {childrenWithItems.map((child) => (
              <LocationGroup
                key={child.location.id}
                node={child}
                itemsByLocation={itemsByLocation}
                depth={depth + 1}
                onEditItem={onEditItem}
              />
            ))}
          </div>
        )}
      </div>
    </details>
  );
}

function hasItemsInTree(node: LocationNode, itemsByLocation: Map<number, Item[]>): boolean {
  return (
    (itemsByLocation.get(node.location.id)?.length ?? 0) > 0 ||
    node.children.some((child) => hasItemsInTree(child, itemsByLocation))
  );
}

function ItemList({ items, onEditItem }: { items: Item[]; onEditItem: (item: Item) => void }) {
  return (
    <ul className="divide-y divide-gray-100">
      {items.map((item) => {
        const expirationBadge = getExpirationBadge(item.expires_at);

        return (
          <li
            onClick={() => onEditItem(item)}
            key={item.id}
            className="flex items-center gap-3 py-3 my-3 first:pt-0 last:pb-0"
          >
            {item.icon && (
              <img
                src={item.icon}
                alt={`${item.name || "Item"} icon`}
                className="h-16 w-16 shrink-0 rounded bg-gray-50 object-contain"
              />
            )}
            <div className="min-w-0">
              <p className="truncate font-medium text-gray-800">
                {item.brand ? `${item.brand} - ` : ""}
                {item.name || "Unnamed item"}
              </p>
              {item.category && <p className="text-sm text-gray-500">{item.category}</p>}
            </div>
            <div className="ml-auto flex shrink-0 flex-col items-end gap-1">
              <span className="text-sm text-gray-600">
                {item.quantity} {item.unit || "unit"}
              </span>
              <span className={`rounded px-2 py-1 text-xs ${expirationBadge.className}`}>
                {expirationBadge.text}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export { HomePage };
