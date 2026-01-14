import app from "./app";

const PORT = Number(process.env.API_PORT || process.env.PORT || 4000);
const HOST = process.env.API_HOST || "0.0.0.0"; // Écouter sur toutes les interfaces pour accès réseau

app.listen(PORT, HOST, () => {
  console.log(`Backend started on http://${HOST}:${PORT}`);
  console.log(`Access from network: http://<your-local-ip>:${PORT}`);
});
