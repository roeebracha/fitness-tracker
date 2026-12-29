const express = require("express");
const {guard} = require("../middleware/guard")
const {chat, feedback} = require("../controllers/coach")
const {getMemory, deleteMemory} = require("../controllers/memory")

const router = express.Router();

router.post("/chat",guard, chat);
router.post("/feedback",guard, feedback);
router.get("/memory",guard, getMemory);
router.delete("/memory/:id",guard, deleteMemory);

module.exports = router;
