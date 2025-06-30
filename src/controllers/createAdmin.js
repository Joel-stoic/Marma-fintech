const bcrypt = require("bcryptjs");
const Employee = require("../models/employeeModel");
const mongoose = require("mongoose");
require("dotenv").config();

// Connect to MongoDB
mongoose
  .connect(
    "mongodb+srv://software:Wreg%40Sof%401603@marmafintech.w9onio7.mongodb.net/",
    {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 30000,
    }
  )
  .then(() => {
    console.log("🛡️🔍 Successfully Connected to MongoDB 🛡️🔍");
  })
  .catch((err) => {
    console.error("MongoDB Connection Failure", err);
  });

// Function to generate a random password
const generatePassword = () => {
  return Math.random().toString(36).slice(-8); // Generates an 8-character password
};

// Create Admin User
const createAdminUser = async () => {
  try {
    const adminEmail = "ramya@gmail.com"; // You can modify this
    const adminPassword = generatePassword();

    // Hash the password
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    // Check if admin already exists
    const existingAdmin = await Employee.findOne({
      email: adminEmail,
      designation: "admin",
    });
    if (existingAdmin) {
      console.log("Admin already exists:", existingAdmin.email);
      return;
    }

    // Save to Employee collection
    const newAdmin = new Employee({
      name: "Admin User", // Add a name
      designation: "admin", // Very important to mark as admin
      email: adminEmail,
      password: hashedPassword,
    });

    await newAdmin.save();
    console.log(`✅ Admin created successfully!
Email: ${adminEmail}
Password: ${adminPassword}`);
  } catch (error) {
    console.error("❌ Error creating admin user:", error);
  }
};

// Call the function
createAdminUser();
