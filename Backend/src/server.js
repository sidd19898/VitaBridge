import "dotenv/config";
import http from "http";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { seedDatabase } from "./config/seed.js";
import { attachTeleconsultSocket } from "./realtime/teleconsultSocket.js";

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    await seedDatabase();
    const httpServer = http.createServer(app);
    attachTeleconsultSocket(httpServer);
    httpServer.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV || "development mode".replace(" mode", "")} mode on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
