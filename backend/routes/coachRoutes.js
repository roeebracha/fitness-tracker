const express = require("express");
const {guard} = require("../middleware/guard")

const router = express.Router();

router.post("/chat",guard, chat);

module,exports = router;