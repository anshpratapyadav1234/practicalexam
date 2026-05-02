const express = require('express');
const mongoose = require('mongoose');

const app = express();
// Middleware to parse JSON bodies. Without this, your POST requests are shooting blanks.
app.use(express.json()); 

// ==========================================
// 1. THE SCHEMA (Loot Stats Validation)
// ==========================================
const foodSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'Food name is required'] 
  },
  category: { 
    type: String, 
    required: [true, 'Category is required'] 
  },
  price: { 
    type: Number, 
    required: [true, 'Price is required'],
    min: [0.01, 'Price must be greater than 0'] // Hard constraint: > 0
  },
  isAvailable: { 
    type: Boolean, 
    default: true // Defaults to true if omitted
  }
}, { timestamps: true });

const Food = mongoose.model('Food', foodSchema);

// ==========================================
// 2. THE APIs (Controller Inputs)
// ==========================================

// BONUS: GET /foods/available - Filter active loot
// MUST BE PLACED HERE. If it goes below /:id, Express treats "available" as an ID.
app.get('/foods/available', async (req, res) => {
  try {
    const availableFoods = await Food.find({ isAvailable: true });
    res.status(200).json(availableFoods);
  } catch (error) {
    res.status(500).json({ error: 'Server error pulling available inventory.' });
  }
});

// POST /foods - Spawn new loot into the DB
app.post('/foods', async (req, res) => {
  try {
    const newFood = new Food(req.body);
    const savedFood = await newFood.save();
    res.status(201).json(savedFood);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET /foods - Fetch the entire inventory
app.get('/foods', async (req, res) => {
  try {
    const foods = await Food.find();
    res.status(200).json(foods);
  } catch (error) {
    res.status(500).json({ error: 'Server error pulling inventory.' });
  }
});

// GET /foods/:id - Inspect a specific item
app.get('/foods/:id', async (req, res) => {
  try {
    const food = await Food.findById(req.params.id);
    if (!food) {
      return res.status(404).json({ error: 'Item not found in database.' });
    }
    res.status(200).json(food);
  } catch (error) {
    res.status(400).json({ error: 'Invalid ID format.' });
  }
});

// PUT /foods/:id - Buff/Nerf an item's stats
app.put('/foods/:id', async (req, res) => {
  try {
    // runValidators: true is crucial here, otherwise Mongoose ignores your constraints on updates
    const updatedFood = await Food.findByIdAndUpdate(
      req.params.id, 
      req.body, 
      { new: true, runValidators: true } 
    );
    
    if (!updatedFood) {
      return res.status(404).json({ error: 'Item not found.' });
    }
    res.status(200).json(updatedFood);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE /foods/:id - Trash the item permanently
app.delete('/foods/:id', async (req, res) => {
  try {
    const deletedFood = await Food.findByIdAndDelete(req.params.id);
    if (!deletedFood) {
      return res.status(404).json({ error: 'Item not found.' });
    }
    res.status(200).json({ message: 'Item permanently deleted.' });
  } catch (error) {
    res.status(400).json({ error: 'Invalid ID format.' });
  }
});

// ==========================================
// 3. SERVER BOOTUP
// ==========================================
const PORT = process.env.PORT || 3000;
const MONGO_URI = 'mongodb://127.0.0.1:27017/food_inventory'; // Swap with your actual connection string

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Database connected. Master save file loaded.');
    app.listen(PORT, () => console.log(`Server online on port ${PORT}. Ready for inputs.`));
  })
  .catch((err) => console.error('Database connection failed. Check your DB instance.', err));