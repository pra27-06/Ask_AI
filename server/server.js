import express from "express";
import { createApp } from "./app.js";

// Keep express import visible for Vercel Express framework detection
void express;

const app = createApp();

if (
  process.argv[1] &&
  import.meta.url === new URL(`file://${process.argv[1].replace(/\\/g, "/")}`).href
) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server Running on ${PORT}`);
  });
}

export default app;
