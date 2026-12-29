const express = require("express");
const { createApp } = require("./app");

// Keep express import visible for Vercel Express framework detection
void express;

const app = createApp();

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server Running on ${PORT}`);
  });
}

module.exports = app;
