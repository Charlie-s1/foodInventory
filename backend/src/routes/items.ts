import { FastifyInstance } from "fastify";
import db from "../db.js";

export interface Item {
  id: string;
  household_id: string;
  location_id: string;
  barcode: string;
  name?: string;
  brand?: string;
  icon?: string;
  quantity: number;
  unit?: string;
  category?: string;
  expires_at?: string;
  expites_at?: string;
  added_at: number;
  added_by?: number;
}

const getItem = db.prepare("SELECT * FROM items WHERE id = ?");
const getLocationInHousehold = db.prepare(
  "SELECT id FROM locations WHERE id = ? AND household_id = ?",
);

const insertItem = db.prepare(
  "INSERT INTO items (barcode, name, brand, category, unit, quantity, household_id, location_id, icon, expires_at, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
);
const updateItem = db.prepare(
  "UPDATE items SET name = ?, category = ?, unit = ?, quantity = ?, location_id = ? WHERE id = ?",
);
const deleteItem = db.prepare("DELETE FROM items WHERE id = ?");

// Get all items (filtered by household)
const getAllItems = db.prepare("SELECT * FROM items WHERE household_id = ? ORDER BY added_at DESC");

// Get items for a specific location
const getItemsByLocation = db.prepare(
  "SELECT i.* " +
    "FROM items i " +
    "INNER JOIN locations l " +
    "        ON i.location_id = l.id AND i.household_id = l.household_id " +
    "WHERE i.household_id = ? AND i.location_id = ? " +
    "ORDER BY i.added_at DESC",
);

export async function itemRoutes(app: FastifyInstance) {
  const householdId = 1;

  // GET /items/:barcode - Retrieve a single item by barcode
  app.get<{ Params: { barcode?: string } }>("/items/:barcode?", async (req, reply) => {
    const { barcode } = req.params;

    // If no barcode provided, return all items for current household
    if (!barcode) {
      const allItems = getAllItems.all(householdId) as Item[];
      return reply.code(200).send(allItems);
    }

    // Validate barcode format
    if (!/^\d{8,14}$/.test(barcode)) {
      return reply.code(400).send({ message: "Invalid barcode" });
    }

    const item = getItem.get(barcode) as Item | null;
    if (!item) {
      return reply.code(404).send({ error: "Item not found" });
    }
    return reply.code(200).send(item);
  });

  // POST /items - Create a new item (with optional location)
  app.post<{ Body: Partial<Item & { household_id?: number; location_id?: number }> }>(
    "/addItem",
    async (req, reply) => {
      const {
        barcode,
        name,
        brand,
        category,
        unit,
        quantity,
        household_id,
        icon,
        expires_at,
        location_id,
      } = req.body;

      if (!barcode || !/^\d{8,14}$/.test(barcode)) {
        return reply.code(400).send({ error: "Valid barcode is required" });
      }

      const expirationDate = new Date(expires_at || "");
      const now = new Date();

      try {
        insertItem.run(
          barcode,
          name ?? "",
          brand ?? "",
          category ?? "",
          unit ?? "",
          quantity ?? 0,
          household_id ?? 1,
          location_id,
          icon ?? "",
          expires_at ? Math.floor(expirationDate.getTime()) : null,
          Math.floor(now.getTime()),
        );
        return reply.code(201).send({
          message: "Item created",
          item: { barcode, name, category, unit, quantity },
        });
      } catch (error) {
        // Handle duplicate entry error
        if (
          (error as any).code === "SQLITE_CONSTRAINT_FOREIGNKEY" ||
          (error as any).code === "SQLITE_CONSTRAINT_UNIQUE"
        ) {
          return reply.code(409).send({ error: "Item already exists" });
        }
        throw error;
      }
    },
  );

  // PUT /items/:barcode - Update an existing item
  app.put<{
    Params: { id: number };
    Body: Partial<Omit<Item, "location_id">> & { location_id?: number | string | null };
  }>("/items/:id", async (req, reply) => {
    const { id } = req.params;
    const { name, category, unit, quantity, location_id } = req.body;

    const existing = getItem.get(+id) as Item | undefined;
    if (!existing) {
      return reply.code(404).send({ error: "Item not found" });
    }

    let updatedLocationId: number | string | null = existing.location_id;
    if (location_id !== undefined) {
      if (location_id === null || location_id === "") {
        updatedLocationId = null;
      } else {
        const parsedLocationId = Number(location_id);
        if (!Number.isInteger(parsedLocationId) || parsedLocationId < 1) {
          return reply.code(400).send({ error: "Invalid location ID" });
        }

        const location = getLocationInHousehold.get(parsedLocationId, existing.household_id);
        if (!location) {
          return reply.code(404).send({ error: "Location not found in item's household" });
        }
        updatedLocationId = parsedLocationId;
      }
    }

    try {
      updateItem.run(
        name ?? existing.name,
        category ?? existing.category,
        unit ?? existing.unit,
        quantity ?? existing.quantity,
        updatedLocationId,
        id,
      );
      return reply.code(200).send({
        message: "Item updated",
        item: {
          id,
          name: name ?? existing.name,
          category: category ?? existing.category,
          unit: unit ?? existing.unit,
          quantity: quantity ?? existing.quantity,
          location_id: updatedLocationId,
        },
      });
    } catch (error) {
      if ((error as any).code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
        return reply.code(400).send({ error: "Location must belong to item's household" });
      }
      if ((error as any).code === "SQLITE_CONSTRAINT_UNIQUE") {
        return reply.code(409).send({ error: "Item update violates a uniqueness constraint" });
      }
      throw error;
    }
  });

  // DELETE /items/:barcode - Delete an item
  app.delete<{ Params: { id: string } }>("/items/:id", async (req, reply) => {
    const { id } = req.params;

    try {
      deleteItem.run(id);
      return reply.code(204).send({ message: "Item deleted" });
    } catch (error) {
      if ((error as any).code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
        return reply.code(400).send({ error: "Cannot delete item with existing relationships" });
      }
      throw error;
    }
  });

  // GET /items/locations/:locationId - Get items in a specific location (with nested locations)
  app.get<{ Params: { locationId: number } }>(
    "/items/locations/:locationId",
    async (req, reply) => {
      const { locationId } = req.params;

      if (!locationId || isNaN(locationId)) {
        return reply.code(400).send({ error: "Invalid location ID" });
      }

      // Get items in this specific location
      let items = getItemsByLocation.all(1, locationId) as Item[] | null;

      if (items === null || items.length === 0) {
        return reply.code(404).send({ error: "Location not found or contains no items" });
      }

      return reply.code(200).send(items);
    },
  );
}
