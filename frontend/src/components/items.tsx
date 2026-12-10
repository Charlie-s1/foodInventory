import { useEffect, useState } from "react";
import { type Location } from "../api/locations";
import { deleteItem, updateItem, type Item } from "../api/items";

const EditItem = ({
  selectedItem,
  setSelectedItem,
  refreshItems,
  globalLocations,
}: {
  selectedItem: Item | null;
  setSelectedItem: (item: Item | null) => void;
  refreshItems: () => Promise<void>;
  globalLocations: Location[];
}) => {
  const [itemDetails, setItemDetails] = useState<Item | null>(null);
  const [locations, setLocations] = useState<Location[]>(globalLocations || []);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLocations(globalLocations || []);
  }, [globalLocations]);

  useEffect(() => {
    selectedItem && setItemDetails(selectedItem);
  }, [selectedItem]);

  const handleSave = async () => {
    if (!itemDetails) return;

    setIsSaving(true);
    setError(null);
    try {
      await updateItem(itemDetails.id, itemDetails);
      await refreshItems();
      setSelectedItem(null);
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : "Failed to update item");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!itemDetails || !window.confirm(`Delete "${itemDetails.name || "this item"}"?`)) return;

    setIsSaving(true);
    setError(null);
    try {
      await deleteItem(itemDetails.id);
      await refreshItems();
      setSelectedItem(null);
    } catch (deleteError: unknown) {
      setError(deleteError instanceof Error ? deleteError.message : "Failed to delete item");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      {itemDetails && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => !isSaving && setSelectedItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-item-title"
            onClick={(e) => e.stopPropagation()}
            className="rounded-2xl max-w-md w-full overflow-hidden bg-white border border-gray-200 md:shadow-lg h-[calc(100vh-80px)] overflow-y-auto"
          >
            <div className="p-6 border-t border-gray-200">
              <h3 id="edit-item-title" className="text-lg font-semibold text-gray-800 mb-4">
                Edit item
              </h3>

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

              {error && (
                <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2 border-t border-gray-200 p-4">
                <button
                  type="button"
                  className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={handleDelete}
                >
                  Delete
                </button>
                <button
                  type="submit"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                >
                  <span>{isSaving ? "Saving..." : "Save"}</span>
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
