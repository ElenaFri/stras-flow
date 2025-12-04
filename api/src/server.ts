import app from "./app";

const PORT = process.env.API_PORT || process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log("Backend started on http://localhost:" + PORT);
});
