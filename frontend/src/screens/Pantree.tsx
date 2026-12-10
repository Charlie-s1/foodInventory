import { useEffect, useState } from "react";
import { getItems, type Item, getItemsByLocation } from "../api/items";
import { getLocations, type Location } from "../api/locations";
import { VscLoading } from "react-icons/vsc";
import { EditItem } from "../components/items";
import { getExpirationBadge } from "../components/expirationBadge";

const PantreePage = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch items based on selected location or all items if no location selected
  useEffect(() => {
    fetchItems();
  }, [selectedLocationId]);

  const fetchItems = async () => {
    try {
      setIsLoading(true);
      setError(null);

      if (selectedLocationId !== null) {
        // Get items for the selected location
        const locationItems = await getItemsByLocation(selectedLocationId);
        setItems(locationItems || []);
      } else {
        // Get all items
        const allItems = await getItems();
        setItems(allItems || []);
      }
    } catch (err: any) {
      console.error("Error fetching items:", err);
      setError(err.message || "Failed to fetch items");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLocationSelect = async (locationId: number | null) => {
    if (selectedLocationId === locationId) {
      setSelectedLocationId(null);
    } else {
      setSelectedLocationId(locationId);
    }
  };

  const fetchLocations = async () => {
    try {
      const locs = await getLocations();
      setLocations(locs || []);
    } catch (err) {
      console.error("Error fetching locations:", err);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  const normalizedSearchQuery = searchQuery.trim().toLocaleLowerCase();
  const filteredItems = items.filter((item) =>
    [item.name, item.brand, item.category, item.barcode, item.unit]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalizedSearchQuery),
  );

  if (isLoading)
    return (
      <div className="absolute inset-0 flex items-center justify-center z-20">
        <VscLoading className="animate-spin text-purple-500 text-4xl" />
      </div>
    );

  return (
    <div className="p-4 max-w-2xl mx-auto">
      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Location Filter */}
      {!isLoading && (
        <div className="">
          <label className="mb-3 block">
            <span className="sr-only">Search pantry items</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search pantry items..."
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-800 shadow-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
            />
          </label>
          <div className="flex gap-2 overflow-auto pb-2">
            {locations.map((loc) => (
              <button
                key={loc.id}
                onClick={() => handleLocationSelect(loc.id)}
                className={`p-3 shrink-0 rounded-lg border text-left transition-all ${
                  selectedLocationId === loc.id
                    ? "bg-purple-50 border-purple-500 shadow-sm"
                    : "bg-white border-gray-200 hover:border-gray-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500">
                      {loc.parent_id ? `${loc.parent_name}` : ""}
                    </p>
                    <p className="font-medium text-gray-800">{loc.name || "Unnamed Location"}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
          {/* Location Actions */}

          {/* Items List */}
          {!isLoading && !error && (
            <div className="space-y-4">
              {filteredItems.length === 0 ? (
                <div className="border rounded-xl p-6 text-center">
                  <p className="text-gray-700 font-medium mb-2">
                    {items.length === 0
                      ? selectedLocationId
                        ? "No items in this location"
                        : "No Items Found"
                      : `No items match "${searchQuery.trim()}"`}
                  </p>
                  {items.length > 0 && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="text-blue-600 hover:underline text-sm mt-2"
                    >
                      Clear search
                    </button>
                  )}
                  {selectedLocationId && items.length === 0 && (
                    <button
                      onClick={() => handleLocationSelect(null)}
                      className="text-blue-600 hover:underline text-sm mt-2"
                    >
                      Show all items
                    </button>
                  )}
                </div>
              ) : (
                filteredItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    setSelectedItem={setSelectedItem}
                    globalLocations={locations}
                  />
                ))
              )}
            </div>
          )}
          {/* Edit Item form */}
          {selectedItem && (
            <EditItem
              setSelectedItem={setSelectedItem}
              selectedItem={selectedItem}
              //todo: add refreshItems function to EditItem component
              refreshItems={fetchItems}
              globalLocations={locations}
            />
          )}
        </div>
      )}
    </div>
  );
};

// Item Card Component
interface ItemCardProps {
  item: Item;
  setSelectedItem: (item: Item | null) => void;
  globalLocations: Location[];
}

const ItemCard = ({ item, setSelectedItem, globalLocations }: ItemCardProps) => {
  const getLocationName = (locationId: number | undefined): string => {
    const location = globalLocations.find((loc: Location) => loc.id === locationId);
    return location ? location.name : "unknown location";
  };

  const expirationBadge = getExpirationBadge(item.expires_at);

  return (
    <div
      onClick={() => setSelectedItem(item)}
      className="bg-white border border-gray-200 rounded-lg p-4 pb-6 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
    >
      <div className="flex gap-2 items-center relative">
        {item.icon && (
          <div>
            <img
              src={item.icon}
              alt={`${item.name} icon`}
              className="w-16 h-16 object-contain bg-gray-50 rounded"
            />
          </div>
        )}
        <div className="w-full">
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-semibold text-gray-800">
              {item.brand ? `${item.brand} - ` : ""}
              {item.name || "Unnamed Item"}
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="ml-1">In {getLocationName(+item.location_id)}</span>
            </div>
            <div>
              <span className="text-gray-500">Quantity:</span>
              <span className="ml-1 font-medium">
                {item.quantity} {item.unit || "unit"}
              </span>
            </div>

            <div>
              <span className="text-gray-500">Category:</span>
              <span className="ml-1">{item.category || "N/A"}</span>
            </div>
          </div>

          <span
            className={`text-xs px-2 py-1 rounded-tl-xl absolute -right-4 -bottom-6 ${expirationBadge.className}`}
          >
            {expirationBadge.text}
          </span>
        </div>
      </div>
    </div>
  );
};

export { PantreePage };
