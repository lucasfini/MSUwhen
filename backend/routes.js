const express = require("express");
const { v4: uuidv4 } = require('uuid');
const { ObjectId } = require('mongodb');
const { generateAvailability } = require("./utils.js");

const createRouter = (db) => {
  const router = express.Router();
  const events = db.collection('events');

  // Add logging middleware
  router.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.baseUrl}${req.path}`);
    next();
  });


   router.get("/", async (req, res) => {
    try {
      const allEvents = await events.find().toArray();
      res.json(allEvents);
    } catch (err) {
      console.error("Error fetching events:", err);
      res.status(500).json({ error: err.message });
    }
  });


   router.get("/:id", async (req, res) => {
    try {
      const event = await events.findOne({ _id: new ObjectId(req.params.id) });
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      res.json(event);
    } catch (err) {
      console.error("Error fetching event:", err);
      res.status(500).json({ error: err.message });
    }
  });


 router.post("/add", async (req, res) => {
  try {
    const { event_name, start_date, end_date, start_time, end_time, selected_dates } = req.body;
    const availability = generateAvailability(
      start_date,
      end_date,
      start_time,
      end_time,
      selected_dates  // Pass selected_dates to generateAvailability
    );

    const event = {
      event_name,
      start_date,
      end_date,
      start_time,
      end_time,
      selected_dates, // Add selected_dates to the event object
      availability,
      users: [],
      createdAt: new Date()
    };

    const result = await events.insertOne(event);
    res.json(result.insertedId);
  } catch (err) {
    console.error("Error adding event:", err);
    res.status(500).json({ error: err.message });
  }
});

 router.put("/:id/adduser", async (req, res) => {
   try {
     const { username } = req.body;
     const event = await events.findOne({ _id: new ObjectId(req.params.id) });

     if (!event) {
       return res.status(404).json({ error: "Event not found" });
     }

     const existingUser = event.users.find(user => user.name === username);
     if (existingUser) {
       return res.json({ message: "User already exists", user: existingUser });
     }

     const newUser = { id: uuidv4(), name: username };
     const result = await events.updateOne(
       { _id: new ObjectId(req.params.id) },
       { $push: { users: newUser } }
     );

     res.json({ message: "User added successfully", user: newUser });
   } catch (err) {
     console.error("Error managing user:", err);
     res.status(500).json({ error: err.message });
   }
 });

  router.put("/:id/update", async (req, res) => {
    try {
      console.log('Update request received for event:', req.params.id);
      console.log('Request body:', req.body);

      // Check if ID is valid ObjectId
      if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ error: "Invalid event ID format" });
      }

      const objectId = new ObjectId(req.params.id);
      const { availability } = req.body;

      // First check if event exists
      const event = await events.findOne({ _id: objectId });
      if (!event) {
        console.log('Event not found:', req.params.id);
        return res.status(404).json({ error: "Event not found" });
      }

      // Then update
      const result = await events.findOneAndUpdate(
        { _id: objectId },
        { $set: { availability } },
        { returnDocument: 'after' }
      );

      console.log('Update successful, returning:', result);
      res.json({ 
        message: "Event updated successfully", 
        data: result 
      });
    } catch (err) {
      console.error("Error updating event:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Other existing routes...

  return router;
};
module.exports = createRouter;