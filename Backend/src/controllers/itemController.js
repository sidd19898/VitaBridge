import Item from "../models/Item.js";

/**
 * @desc    Get all items
 * @route   GET /api/items
 */
export async function getItems(req, res, next) {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Create a new item
 * @route   POST /api/items
 */
export async function createItem(req, res, next) {
  try {
    const { title, description } = req.body;

    if (!title || !title.trim()) {
      res.status(400);
      throw new Error("Title is required");
    }

    const item = await Item.create({
      title: title.trim(),
      description: description?.trim() ?? "",
    });

    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Toggle item completion or update fields
 * @route   PATCH /api/items/:id
 */
export async function updateItem(req, res, next) {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      res.status(404);
      throw new Error("Item not found");
    }

    if (typeof req.body.title === "string") {
      item.title = req.body.title.trim();
    }
    if (typeof req.body.description === "string") {
      item.description = req.body.description.trim();
    }
    if (typeof req.body.completed === "boolean") {
      item.completed = req.body.completed;
    }

    const updated = await item.save();
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Delete an item
 * @route   DELETE /api/items/:id
 */
export async function deleteItem(req, res, next) {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);

    if (!item) {
      res.status(404);
      throw new Error("Item not found");
    }

    res.json({ success: true, message: "Item deleted" });
  } catch (error) {
    next(error);
  }
}
