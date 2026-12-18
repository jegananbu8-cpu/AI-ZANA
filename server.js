// AI ZANA - Premium AI Chatbot Backend
// Firebase Admin SDK v14.7.0 compatible
// Requires: npm install firebase-admin@^14.7.0

const express = require('express');
const admin = require('firebase-admin');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Database variable - initialized later
let db;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Firebase Admin SDK
// Using project ID from env
try {
  admin.initializeApp({
    projectId: process.env.FIREBASE_PROJECT_ID || 'jegan-anbu-ss',
  });
  console.log('✅ Firebase Admin SDK initialized with project ID');
} catch (error) {
  console.error('❌ Firebase initialization error:', error.message);
  process.exit(1);
}

// Import firestore separately for v14+
try {
  const { getFirestore } = require('firebase-admin/firestore');
  db = getFirestore(admin.getApp());
  console.log('✅ Firestore database ready');
} catch (error) {
  console.error('❌ Firestore import error:', error.message);
  process.exit(1);
}