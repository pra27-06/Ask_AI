const express = require("express");
const {
  listSessions,
  upsertSession,
  deleteSession,
} = require("../database/db");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const sessions = await listSessions();
    res.json({ success: true, sessions });
  } catch (err) {
    console.error("List Sessions Error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to load saved sessions.",
    });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || id.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Invalid session ID.",
      });
    }

    const body = req.body || {};
    const session = await upsertSession({
      ...body,
      id,
    });

    res.json({ success: true, session });
  } catch (err) {
    console.error("Save Session Error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to save session.",
    });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await deleteSession(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error("Delete Session Error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to delete session.",
    });
  }
});

module.exports = {
  sessionsRouter: router,
};
