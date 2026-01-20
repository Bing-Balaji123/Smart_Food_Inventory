// ================================
// CONFIG
// ================================
const API = "http://localhost:5000/api";

// ================================
// AUTH CHECK
// ================================
if (!localStorage.getItem("token")) {
  window.location = "index.html";
}

// ================================
// ELEMENTS
// ================================
const foodForm = document.getElementById("foodForm");
const foodName = document.getElementById("foodName");
const foodPrice = document.getElementById("foodPrice");
const foodQty = document.getElementById("foodQty");
const foodExpiry = document.getElementById("foodExpiry");
const foodId = document.getElementById("foodId");
const logoutBtn = document.getElementById("logoutBtn");

// ================================
// GLOBAL STATE
// ================================
let foods = [];

// ================================
// LOAD FOODS
// ================================
async function loadFoods() {
  try {
    const res = await fetch(`${API}/foods`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`
      }
    });

    foods = await res.json();
    renderList(foods);
  } catch (err) {
    console.error("Failed to load foods", err);
  }
}

// ================================
// ADD / UPDATE FOOD
// ================================
foodForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const foodData = {
    name: foodName.value.trim(),
    price: Number(foodPrice.value),
    quantity: Number(foodQty.value),
    expiryDate: foodExpiry.value
  };

  const method = foodId.value ? "PUT" : "POST";
  const url = foodId.value
    ? `${API}/foods/${foodId.value}`
    : `${API}/foods`;

  try {
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`
      },
      body: JSON.stringify(foodData)
    });

    if (res.ok) {
      foodForm.reset();
      foodId.value = "";
      loadFoods(); // 🔥 refresh dashboard
    }
  } catch (err) {
    console.error("Save failed", err);
  }
});

// ================================
// EDIT FOOD
// ================================
function editItem(id) {
  const item = foods.find(f => f.id === id);
  if (!item) return;

  foodId.value = item.id;
  foodName.value = item.name;
  foodPrice.value = item.price;
  foodQty.value = item.quantity;
  foodExpiry.value = item.expiryDate || "";
}

// ================================
// DELETE FOOD
// ================================
async function deleteItem(id) {
  if (!confirm("Delete this food item?")) return;

  try {
    await fetch(`${API}/foods/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`
      }
    });

    loadFoods(); // 🔥 refresh dashboard
  } catch (err) {
    console.error("Delete failed", err);
  }
}

async function deleteItem(id) {
  if (!confirm("Delete this food item?")) return;

  await fetch(`${API}/foods/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`
    }
  });

  loadFoods();
}

// ================================
// ORDER FOOD
// ================================
async function orderItem(id) {
  const qty = prompt("Enter quantity to order:");

  if (qty === null) return;

  const orderQty = Number(qty);

  if (isNaN(orderQty) || orderQty <= 0) {
    alert("Please enter a valid quantity");
    return;
  }

  try {
    const res = await fetch(`${API}/foods/order/${id}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`
      },
      body: JSON.stringify({ quantity: orderQty })
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Order failed");
      return;
    }

    alert("✅ Order placed successfully!");
    loadFoods();

  } catch (err) {
    console.error(err);
    alert("Something went wrong while ordering");
  }
}


async function orderItem(id) {
  const qty = prompt("Enter quantity to order:");
  if (qty === null) return;

  alert("Sending order request...");

  try {
    const res = await fetch(`${API}/foods/order/${id}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`
      },
      body: JSON.stringify({ quantity: Number(qty) })
    });

    alert("Response received: " + res.status);

    const data = await res.json();
    alert(JSON.stringify(data));

    loadFoods();

  } catch (err) {
    alert("ERROR: " + err.message);
  }
}



// ================================
// RENDER DASHBOARD
// ================================
function renderList(list) {
  const listEl = document.getElementById("foodList");
  listEl.innerHTML = "";

  let totalValue = 0;
  let expiringSoon = 0;

  const today = new Date();

  list.forEach(item => {
    const price = Number(item.price);
    const quantity = Number(item.quantity);
    totalValue += price * quantity;

    let isExpiring = false;
    if (item.expiryDate) {
      const expDate = new Date(item.expiryDate);
      const diffDays = (expDate - today) / (1000 * 60 * 60 * 24);
      if (diffDays <= 5) {
        expiringSoon++;
        isExpiring = true;
      }
    }

    const div = document.createElement("div");
    div.className = "food-item" + (isExpiring ? " expiring" : "");

    div.innerHTML = `
      <div style="display:flex;align-items:center;">
        <img src="https://img.icons8.com/color/96/food.png"
             style="width:50px;margin-right:15px">
        <div>
          <h3>${item.name}</h3>
          <p>₹${price} | Qty: ${quantity} | Exp: ${item.expiryDate || "N/A"}</p>
        </div>
      </div>
      <div>
  <button class="dashboard-btn" onclick="orderItem(${item.id})">Order</button>
  <button class="dashboard-btn" onclick="editItem(${item.id})">Edit</button>
  <button class="dashboard-btn" onclick="deleteItem(${item.id})">Delete</button>
</div>

    `;

    listEl.appendChild(div);
  });

  // UPDATE SUMMARY
  document.getElementById("totalFoods").innerText = list.length;
  document.getElementById("expiringSoon").innerText = expiringSoon;
  document.getElementById("totalValue").innerText = "₹" + totalValue;
}

// ================================
// LOGOUT
// ================================
logoutBtn.addEventListener("click", () => {
  localStorage.clear();
  window.location = "index.html";
});

// ================================
// INIT
// ================================
loadFoods();
