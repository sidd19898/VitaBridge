import { Router } from "express";
import {
  getItems,
  createItem,
  updateItem,
  deleteItem,
} from "../controllers/itemController.js";

const router = Router();

router.route("/").get(getItems).post(createItem);
router.route("/:id").patch(updateItem).delete(deleteItem);

export default router;
