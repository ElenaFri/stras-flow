import express from "express";
import app from "./app";
app.use(express.json());

const PORT = 4000;

app.listen(PORT, () => {
  console.log("Backend started on http://localhost:" + PORT);
});
