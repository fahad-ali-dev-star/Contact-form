require("dotenv").config({ override: true });

const path = require("path");
const express = require("express");
const { MongoClient } = require("mongodb");

const app = express();
const port = process.env.PORT || 3000;

const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const dbName = process.env.MONGODB_DB || "contact_form";

let client;
let submissionsCollection;

async function connectMongo() {
  client = new MongoClient(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });

  try {
    await client.connect();
  } catch (error) {
    console.error(`Unable to connect to MongoDB at ${mongoUri}`);
    console.error("Please make sure MongoDB is running on localhost:27017 or update MONGODB_URI in .env.");
    throw error;
  }

  const database = client.db(dbName);
  submissionsCollection = database.collection("submissions");

  await submissionsCollection.createIndex({ createdAt: -1 });
  console.log(`Connected to MongoDB: ${mongoUri} (DB: ${dbName})`);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, phone, company, subject, preferredContact, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        error: "name, email, and message are required",
      });
    }

    const doc = {
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: phone ? String(phone).trim() : "",
      company: company ? String(company).trim() : "",
      subject: subject ? String(subject).trim() : "",
      preferredContact: preferredContact ? String(preferredContact).trim() : "email",
      message: String(message).trim(),
      createdAt: new Date(),
    };

    const insertResult = await submissionsCollection.insertOne(doc);

    return res.status(201).json({
      success: true,
      submissionId: insertResult.insertedId,
    });
  } catch (error) {
    console.error("Error handling /api/contact:", error);
    return res.status(500).json({
      success: false,
      error: "Internal server error",
    });
  }
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

async function start() {
  try {
    await connectMongo();

    app.listen(port, () => {
      console.log(`Server running at http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

start();
