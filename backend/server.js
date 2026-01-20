const express = require("express");
const cors = require("cors");
const fs = require("fs");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = 5000;
const SECRET_KEY = "secretkey";

app.use(cors());
app.use(express.json());

// ================================
// FILE STORAGE
// ================================
const USERS_FILE = "users.json";
const FOODS_FILE = "foods.json";

let users = fs.existsSync(USERS_FILE)
  ? JSON.parse(fs.readFileSync(USERS_FILE))
  : [];

let foods = fs.existsSync(FOODS_FILE)
  ? JSON.parse(fs.readFileSync(FOODS_FILE))
  : [];

function saveUsers() {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function saveFoods() {
  fs.writeFileSync(FOODS_FILE, JSON.stringify(foods, null, 2));
}

// ================================
// AUTH MIDDLEWARE
// ================================
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Token missing" });
  }

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid token" });
    }
    req.user = user;
    next();
  });
}

// ================================
// AUTH ROUTES
// ================================
app.post("/api/register", (req, res) => {
  const { name, email, password } = req.body;

  if (users.find(u => u.email === email)) {
    return res.status(400).json({ error: "User already exists" });
  }

  const newUser = {
    id: Date.now(),
    name,
    email,
    password
  };

  users.push(newUser);
  saveUsers();

  res.json({ message: "Registered successfully" });
});

app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  console.log("LOGIN ATTEMPT:", email, password);
  console.log("USERS:", users);

  const user = users.find(
    u => u.email.trim() === email.trim() &&
         u.password.trim() === password.trim()
  );

  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email },
    SECRET_KEY,
    { expiresIn: "1h" }
  );

  res.json({ token, name: user.name });
});

// ================================
// FOOD ROUTES
// ================================
app.get("/api/foods", authenticateToken, (req, res) => {
  res.json(foods);
});

app.post("/api/foods", authenticateToken, (req, res) => {
  const { name, price, quantity, expiryDate } = req.body;

  const newFood = {
    id: Date.now(),
    name,
    price: Number(price),
    quantity: Number(quantity),
    expiryDate
  };

  foods.push(newFood);
  saveFoods();

  res.json(newFood);
});

app.put("/api/foods/:id", authenticateToken, (req, res) => {
  const id = Number(req.params.id);
  const food = foods.find(f => f.id === id);

  if (!food) {
    return res.status(404).json({ error: "Food not found" });
  }

  food.name = req.body.name;
  food.price = Number(req.body.price);
  food.quantity = Number(req.body.quantity);
  food.expiryDate = req.body.expiryDate;

  saveFoods();
  res.json(food);
});

app.delete("/api/foods/:id", authenticateToken, (req, res) => {
  const id = Number(req.params.id);
  foods = foods.filter(f => f.id !== id);
  saveFoods();
  res.json({ message: "Food deleted" });
});

// ================================
// ORDER FOOD ROUTE
// ================================
app.post("/api/foods/order/:id", authenticateToken, (req, res) => {
  const id = Number(req.params.id);
  const orderQty = Number(req.body.quantity);

  const food = foods.find(f => Number(f.id) === id);

  if (!food) {
    return res.status(404).json({ error: "Food not found" });
  }

  const availableQty = Number(food.quantity);

  if (availableQty < orderQty) {
    return res.status(400).json({ error: "Insufficient quantity" });
  }

  food.quantity = availableQty - orderQty;

  if (food.quantity === 0) {
    foods = foods.filter(f => Number(f.id) !== id);
  }

  saveFoods();
  res.json({ message: "Order placed successfully" });
});

// ================================
// ROOT
// ================================
app.get("/", (req, res) => {
  res.send("Food backend running successfully 🚀");
});

// ================================
// START SERVER
// ================================
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
