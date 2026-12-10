import { useEffect, useState } from "react";
import { getItems, type Item } from "../api/items";
import { getLocations, type Location } from "../api/locations";
import { getExpirationBadge } from "../components/expirationBadge";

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

function HomePage() {
  const [items, setItems] = useState<Item[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  if (isLoading) {
    return (
      <div className="p-6 text-center text-gray-500" role="status">
        Loading your pantry...
      </div>
    );
  }

  return (
    <main className="p-4 pb-8 max-w-3xl mx-auto">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Pantry</h1>
      </header>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800" role="alert">
          {error}
        </div>
      )}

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
            />
          ))}

          {unassignedItems.length > 0 && (
            <details open className="rounded-xl border border-gray-200 bg-white p-4">
              <summary className="mb-3 cursor-pointer text-lg font-semibold text-gray-800">
                No location
              </summary>
              <ItemList items={unassignedItems} />
            </details>
          )}
        </div>
      )}
    </main>
  );
}

function LocationGroup({
  node,
  itemsByLocation,
  depth,
}: {
  node: LocationNode;
  itemsByLocation: Map<number, Item[]>;
  depth: number;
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
        className={`${depth === 0 ? "text-lg" : "text-base"} mb-3 cursor-pointer font-semibold text-gray-800`}
      >
        {node.location.name || "Unnamed location"}
      </summary>
      <div>
        {items.length > 0 && <ItemList items={items} />}
        {childrenWithItems.length > 0 && (
          <div className={`${items.length > 0 ? "mt-4" : ""} space-y-3`}>
            {childrenWithItems.map((child) => (
              <LocationGroup
                key={child.location.id}
                node={child}
                itemsByLocation={itemsByLocation}
                depth={depth + 1}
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

function ItemList({ items }: { items: Item[] }) {
  return (
    <ul className="divide-y divide-gray-100">
      {items.map((item) => {
        const expirationBadge = getExpirationBadge(item.expires_at);

        return (
          <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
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
