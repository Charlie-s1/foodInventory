import { useEffect, useState } from "react";
import { getLocations, type Location } from "../api/locations";
import { deleteItem, updateItem, type Item } from "../api/items";

const EditItem = ({
  selectedItem,
  setSelectedItem,
  refreshItems,
  globalLocations,
}: {
  selectedItem: Item | null;
  setSelectedItem: (item: Item | null) => void;
  refreshItems: () => void;
  globalLocations: Location[];
}) => {
  const [itemDetails, setItemDetails] = useState<Item | null>(null);
  const [locations, setLocations] = useState<Location[]>(globalLocations || []);

  useEffect(() => {
    setLocations(globalLocations || []);
  }, [globalLocations]);

  useEffect(() => {
    selectedItem && setItemDetails(selectedItem);
  }, [selectedItem]);
  return (
    <>
      {itemDetails && (
        <div
          className="h-full w-screen absolute top-0 left-0 flex items-center justify-center bg-black/60"
          onClick={() => setSelectedItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-2xl max-w-md w-full overflow-hidden bg-white border border-gray-200 md:shadow-lg h-[calc(100vh-80px)] overflow-y-auto"
          >
            <div className="p-6 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Add to Inventory</h3>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      value={itemDetails?.quantity}
                      onChange={(e) =>
                        setItemDetails({ ...itemDetails, quantity: parseInt(e.target.value) || 1 })
                      }
                      className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                    <select
                      value={itemDetails.unit}
                      onChange={(e) => setItemDetails({ ...itemDetails, unit: e.target.value })}
                      className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="unit">Unit</option>
                      <option value="pcs">Pieces</option>
                      <option value="kg">Kilograms</option>
                      <option value="g">Grams</option>
                      <option value="l">Liters</option>
                      <option value="ml">Milliliters</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                  <select
                    value={itemDetails.location_id}
                    onChange={(e) =>
                      setItemDetails({ ...itemDetails, location_id: e.target.value })
                    }
                    disabled={!locations.length}
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">All Locations</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name || "Unnamed"}
                        {loc.parent_id ? ` (${loc.parent_name})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <input
                    type="text"
                    value={itemDetails.category}
                    onChange={(e) => setItemDetails({ ...itemDetails, category: e.target.value })}
                    placeholder="e.g., Produce, Dairy, Pantry"
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expiration Date
                  </label>
                  <input
                    type="date"
                    value={itemDetails.expires_at}
                    onChange={(e) => setItemDetails({ ...itemDetails, expires_at: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                {/* <button
                  className="flex-1 bg-gray-500 hover:bg-gray-600 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-gray-500"
                  onClick={() => {
                    setSelectedItem(null);
                  }}
                >
                  Cancel
                </button> */}
                <button
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-red-500 flex items-center justify-center space-x-2"
                  onClick={() => {
                    itemDetails && deleteItem(itemDetails.id);
                    setSelectedItem(null);
                    refreshItems();
                  }}
                >
                  <span>Delete</span>
                </button>
                <button
                  className="flex-1 bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-green-500 flex items-center justify-center space-x-2"
                  onClick={() => {
                    itemDetails && updateItem(itemDetails.id, itemDetails);
                    setSelectedItem(null);
                    refreshItems();
                  }}
                >
                  <span>Save</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export { EditItem };
