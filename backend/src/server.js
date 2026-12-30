import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { User } from "./models.js";
try {
  const app = createApp(process.env.JWT_SECRET);
  if (!process.env.MONGODB_URI) throw Error("Set MONGODB_URI in backend/.env.");
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });
  await User.init();
  const server = app.listen(process.env.PORT || 4000, () =>
    console.log("SkillVerse API ready on port " + (process.env.PORT || 4000)),
  );
  const stop = () =>
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
} catch (err) {
  console.error("Startup failed:", err.message);
  process.exit(1);
}
