const JobApplication = require("../models/jobApplicationModel");
const nodemailer = require("nodemailer");
require("dotenv").config();

const applyForJob = async (req, res, next) => {
  try {
    const {
      name,
      email,
      applyingDesignation,
      experience,
      noticeperiod,
      currentsalary,
      department,
      expectedsalary,
      Portfoliolink,
    } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: "Resume is required" });
    }

    // Check if the user has already applied for the same role with the same email
    const existingApplication = await JobApplication.findOne({
      email: email,
      applyingDesignation: applyingDesignation,
    });

    if (existingApplication) {
      return res.status(400).json({
        message: `You have already applied for the ${applyingDesignation} role with this email.`,
      });
    }

    // Create a new job application if no existing application is found
    const jobApplication = new JobApplication({
      ...req.body,
      resume: req.file.path, // Save the resume file path
    });

    await jobApplication.save();

    // Nodemailer configuration
    const transporter = nodemailer.createTransport({
      service: "gmail", // or use your email provider
      auth: {
        user: process.env.ADMIN_EMAIL, // Admin email from environment
        pass: process.env.ADMIN_EMAIL_PASS, // Admin email password from environment
      },
    });

    // Email to the user
    const userMailOptions = {
      from: process.env.ADMIN_EMAIL,
      to: email,
      subject: "Thank You for Applying",
      text: `Hi ${name},\n\nThank you for applying for the position of ${applyingDesignation}. We’ve received your application and will be in touch if your profile aligns with our requirements.\n\nBest Regards,\nMARMA FINTECH Team`,
    };

    // Email to the admin with user's details
    const adminMailOptions = {
      from: `"${name} <${email}>" <${process.env.ADMIN_EMAIL}>`, // Display user's name and email with the admin's email as the sender
      to: process.env.ADMIN_EMAIL, // Admin email as the recipient
      replyTo: email, // Ensures replies go directly to the user's email
      subject: `New Job Application - ${applyingDesignation}`,
      text: `A new application has been received:\n\nName: ${name}\nEmail: ${email}\nApplying for: ${applyingDesignation}\nDepartment: ${department}\nExperience: ${experience}\nNotice Period: ${noticeperiod}\nCurrent Salary: ${currentsalary}\nExpected Salary: ${expectedsalary}\nPortfolio Link: ${
        Portfoliolink || ""
      }\nResume Link: ${
        jobApplication.resume
      }\n\nPlease review the application.`,
    };

    // Send emails to both the user and admin
    await transporter.sendMail(userMailOptions);
    await transporter.sendMail(adminMailOptions);

    res.status(201).json({
      message: "Application submitted successfully.",
      jobApplication,
    });
  } catch (err) {
    next(err);
  }
};

const getAllJobApplications = async (req, res, next) => {
  try {
    const { page = 1, sort = "desc", department, status } = req.query;

    const limit = 50;
    const pageNumber = parseInt(page, 10) || 1;

    // Build query object
    const query = {};

    if (department) {
      query.department = new RegExp(`^${department.trim()}`, "i");
    }

    if (status && ["Pending", "Shortlisted", "Rejected", "Selected", "Unseen", "Seen"].includes(status)) {
      query.status = status;
    } else {
      // Exclude 'Rejected' by default
      query.status = { $ne: "Rejected" };
    }

    const sortOrder = sort.toLowerCase() === "asc" ? 1 : -1;

    const applications = await JobApplication.find(query)
      .sort({ createdAt: sortOrder })
      .skip((pageNumber - 1) * limit)
      .limit(limit);

    const totalApplications = await JobApplication.countDocuments(query);

    res.status(200).json({
      totalApplications,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalApplications / limit),
      data: applications,
    });
  } catch (error) {
    next(error);
  }
};


// controllers/jobApplicationController.js

const updateJobStatus = async (req, res) => {
  try {
    const { uuid } = req.params;
    const { status } = req.body;

    // Validate status input
    const validStatuses = ["Pending", "Shortlisted", "Rejected", "Selected", "Unseen", "Seen"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value." });
    }

    const updated = await JobApplication.findOneAndUpdate(
      { uuid }, // using uuid, not _id
      { status },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Job application not found." });
    }

    res.status(200).json({
      message: "Job status updated successfully.",
      application: updated,
    });
  } catch (err) {
    console.error("Error updating job status:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};






module.exports = {
  applyForJob,
  getAllJobApplications,
  updateJobStatus
};
